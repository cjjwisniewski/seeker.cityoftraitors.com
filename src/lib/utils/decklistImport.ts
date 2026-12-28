import { languageNames } from '$lib/utils/languageUtils';
import type { ScryfallCard } from '$lib/utils/scryfallUtils';
import { extractScryfallImage, getCardKey, isBasicLandCard } from '$lib/utils/seekingUtils';

export interface RawDecklistImportItem {
	name: string;
	set_code?: string;
	set_name?: string;
	collector_number?: string;
	language?: string;
	preset_language?: string;
	finish?: string;
	scryfall_id?: string;
	oracle_id?: string;
	type_line?: string;
	tcgplayer_id?: number | null;
	cardmarket_id?: number | null;
}

export interface DecklistPreviewCard {
	previewKey: string;
	id: string;
	scryfall_id: string | null;
	name: string;
	set_code: string;
	set_name: string;
	collector_number: string;
	language: string;
	availableLanguages: string[];
	finish: 'nonfoil' | 'foil' | 'etched';
	availableFinishes: string[];
	oracle_id: string;
	image_uri: string;
	base_tcgplayer_id: number | null;
	etched_tcgplayer_id: number | null;
	demo_base_tcgplayer_id: number | null;
	demo_etched_tcgplayer_id: number | null;
	tcgplayer_id: number | null;
	cardmarket_id: number | null;
	demo_scryfall_prices: Record<string, string | null> | null;
	demo_tcgplayer_id: number | null;
	isBasicLand: boolean;
	alreadyExists: boolean;
	selected: boolean;
	languageUnverified?: boolean;
}

type ScryfallIdentifier =
	| { id: string }
	| { set: string; collector_number: string }
	| { name: string; set: string }
	| { name: string };

interface LookupMeta {
	idx: number;
	item: RawDecklistImportItem;
	identifier: ScryfallIdentifier;
	mode: 'id' | 'set_cn' | 'name_set' | 'name';
}

export function buildCollectionLookupMeta(rawItems: RawDecklistImportItem[]): LookupMeta[] {
	return rawItems.map((item, idx) => {
		if (item.scryfall_id) {
			return { idx, item, identifier: { id: item.scryfall_id }, mode: 'id' };
		}
		if (item.set_code && item.collector_number) {
			return {
				idx,
				item,
				identifier: {
					set: item.set_code.toLowerCase(),
					collector_number: String(item.collector_number)
				},
				mode: 'set_cn'
			};
		}
		if (item.name && item.set_code) {
			return {
				idx,
				item,
				identifier: { name: item.name, set: item.set_code.toLowerCase() },
				mode: 'name_set'
			};
		}
		return { idx, item, identifier: { name: item.name }, mode: 'name' };
	});
}

export function matchCollectionCard(
	meta: LookupMeta,
	foundCards: ScryfallCard[]
): ScryfallCard | undefined {
	const it = meta.item;
	let matched: ScryfallCard | undefined;
	if (meta.mode === 'id') {
		matched = foundCards.find((c) => c.id === it.scryfall_id);
	} else if (meta.mode === 'set_cn') {
		matched = foundCards.find(
			(c) =>
				c.set?.toLowerCase() === it.set_code?.toLowerCase() &&
				String(c.collector_number).toLowerCase() === String(it.collector_number).toLowerCase()
		);
	} else if (meta.mode === 'name_set') {
		const targetLower = it.name.toLowerCase();
		matched = foundCards.find(
			(c) =>
				c.set?.toLowerCase() === it.set_code?.toLowerCase() &&
				(c.name?.toLowerCase() === targetLower ||
					c.name?.toLowerCase().startsWith(`${targetLower} //`))
		);
	}
	if (!matched && it.name) {
		const targetLower = it.name.toLowerCase();
		matched = foundCards.find(
			(c) =>
				c.name?.toLowerCase() === targetLower ||
				c.name?.toLowerCase().startsWith(`${targetLower} //`)
		);
	}
	return matched;
}

export interface ResolveDecklistOptions {
	existingCards: Record<string, unknown>[];
	setCodeToNameMap: Record<string, string>;
	importMode: string;
	importDefaultLanguage: string;
	excludeBasicLands: boolean;
	onStatus?: (status: string) => void;
	onWarning?: (warning: string) => void;
	fetchImpl?: typeof fetch;
	delayFn?: (ms: number) => Promise<void>;
}

const COLLECTION_DELAY_MS = 120;
const SEARCH_DELAY_MS = 150;
const LANG_BATCH_SIZE = 15;
const TARGETED_LANG_BATCH_SIZE = 25;
const SET_BULK_THRESHOLD = 16;
const FULL_MULTILINGUAL_MAX_PRINTS = 90;
const MAX_CHUNK_SEARCH_PAGES = 5;
const MAX_SET_SEARCH_PAGES = 15;
const MAX_RETRY_AFTER_MS = 5000;

interface ScryfallSearchResponse {
	data?: ScryfallCard[];
	has_more?: boolean;
	next_page?: string;
}

interface ScryfallFetchResult<T = Record<string, unknown>> {
	ok: boolean;
	status: number;
	data: T | null;
	rateLimited: boolean;
}

function defaultDelay(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(res: Response): number | null {
	const raw = res.headers?.get?.('retry-after');
	if (!raw) return null;
	const seconds = Number(raw);
	if (Number.isFinite(seconds) && seconds >= 0) {
		return Math.round(seconds * 1000);
	}
	return null;
}

async function fetchScryfallJson<T = Record<string, unknown>>(
	url: string,
	init: RequestInit | undefined,
	fetchImpl: typeof fetch,
	delayFn: (ms: number) => Promise<void>,
	options: { treat404AsEmpty?: boolean } = {}
): Promise<ScryfallFetchResult<T>> {
	const { treat404AsEmpty = false } = options;

	for (let attempt = 0; attempt < 2; attempt += 1) {
		try {
			const res = await fetchImpl(url, init);
			if (res.ok) {
				const data = (await res.json()) as T;
				return { ok: true, status: res.status, data, rateLimited: false };
			}
			if (treat404AsEmpty && res.status === 404) {
				return { ok: true, status: 404, data: null, rateLimited: false };
			}
			if (res.status === 429) {
				const retryAfterMs = parseRetryAfterMs(res);
				if (attempt === 0 && retryAfterMs !== null && retryAfterMs <= MAX_RETRY_AFTER_MS) {
					await delayFn(Math.max(retryAfterMs, 250));
					continue;
				}
				return { ok: false, status: 429, data: null, rateLimited: true };
			}
			if (res.status >= 500 && attempt === 0) {
				await delayFn(400);
				continue;
			}
			return { ok: false, status: res.status, data: null, rateLimited: false };
		} catch (e) {
			if (attempt === 0) {
				await delayFn(400);
				continue;
			}
			console.warn('Scryfall request failed:', e);
			return { ok: false, status: 0, data: null, rateLimited: false };
		}
	}

	return { ok: false, status: 0, data: null, rateLimited: false };
}

function getRequestedLanguage(
	item: RawDecklistImportItem,
	importMode: string,
	importDefaultLanguage: string
): string {
	return (
		item.preset_language
			? item.preset_language
			: importMode === 'moxfield'
				? importDefaultLanguage || 'en'
				: item.language || importDefaultLanguage || 'en'
	).toLowerCase();
}

export async function resolveDecklistWithScryfall(
	rawItems: RawDecklistImportItem[],
	options: ResolveDecklistOptions
): Promise<DecklistPreviewCard[]> {
	const {
		existingCards,
		setCodeToNameMap,
		importMode,
		importDefaultLanguage,
		excludeBasicLands,
		onStatus,
		onWarning,
		fetchImpl = fetch,
		delayFn = defaultDelay
	} = options;

	const existingKeySet = new Set(existingCards.map((c) => getCardKey(c)));
	const resolvedByIndex = new Map<number, ScryfallCard>();
	const chunkSize = 75;
	const requestsMeta = buildCollectionLookupMeta(rawItems);
	const fallbackQueue: LookupMeta[] = [];

	for (let i = 0; i < requestsMeta.length; i += chunkSize) {
		const batch = requestsMeta.slice(i, i + chunkSize);
		onStatus?.(
			`Resolving card data with Scryfall (${Math.min(i + batch.length, requestsMeta.length)} / ${requestsMeta.length})...`
		);

		const res = await fetchScryfallJson<{ data?: ScryfallCard[] }>(
			'https://api.scryfall.com/cards/collection',
			{
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ identifiers: batch.map((b) => b.identifier) })
			},
			fetchImpl,
			delayFn
		);

		if (!res.ok) {
			throw new Error(
				res.rateLimited
					? 'Scryfall rate-limited the card lookup. Please wait a minute and try again.'
					: `Scryfall collection lookup failed (Status ${res.status})`
			);
		}

		const foundCards: ScryfallCard[] = res.data?.data || [];

		for (const b of batch) {
			const matched = matchCollectionCard(b, foundCards);
			if (matched) {
				resolvedByIndex.set(b.idx, matched);
			} else if (b.mode !== 'name' && b.item.name) {
				fallbackQueue.push(b);
			}
		}

		if (i + chunkSize < requestsMeta.length) {
			await delayFn(COLLECTION_DELAY_MS);
		}
	}

	if (fallbackQueue.length > 0) {
		for (let i = 0; i < fallbackQueue.length; i += chunkSize) {
			const batch = fallbackQueue.slice(i, i + chunkSize);
			const res = await fetchScryfallJson<{ data?: ScryfallCard[] }>(
				'https://api.scryfall.com/cards/collection',
				{
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ identifiers: batch.map((b) => ({ name: b.item.name })) })
				},
				fetchImpl,
				delayFn
			);
			if (res.ok) {
				const foundCards: ScryfallCard[] = res.data?.data || [];
				for (const b of batch) {
					const targetLower = b.item.name.toLowerCase();
					const matched = foundCards.find(
						(c) =>
							c.name?.toLowerCase() === targetLower ||
							c.name?.toLowerCase().startsWith(`${targetLower} //`)
					);
					if (matched) {
						resolvedByIndex.set(b.idx, matched);
					}
				}
			} else if (res.rateLimited) {
				break;
			}
			if (i + chunkSize < fallbackQueue.length) {
				await delayFn(COLLECTION_DELAY_MS);
			}
		}
	}

	interface ResolvedCandidate {
		item: RawDecklistImportItem;
		scry: ScryfallCard;
		set_code: string;
		collector_number: string;
		finish: 'nonfoil' | 'foil' | 'etched';
		name: string;
		type_line: string;
		oracle_id: string;
		image_uri: string;
		requestedLang: string;
	}

	const candidates: ResolvedCandidate[] = [];
	rawItems.forEach((item, idx) => {
		const scry = resolvedByIndex.get(idx);
		if (!scry) return;

		const set_code = String(scry.set || item.set_code || '').toLowerCase();
		const collector_number = String(scry.collector_number || item.collector_number || 'N/A');
		const finish: 'nonfoil' | 'foil' | 'etched' =
			item.finish === 'etched' ? 'etched' : item.finish === 'foil' ? 'foil' : 'nonfoil';
		const name = scry.name || item.name;
		const type_line = scry.type_line || item.type_line || '';
		const oracle_id = String(
			scry.oracle_id || scry.card_faces?.[0]?.oracle_id || item.oracle_id || ''
		);
		const image_uri = extractScryfallImage(scry);
		if (!image_uri || !set_code) return;

		candidates.push({
			item,
			scry,
			set_code,
			collector_number,
			finish,
			name,
			type_line,
			oracle_id,
			image_uri,
			requestedLang: getRequestedLanguage(item, importMode, importDefaultLanguage)
		});
	});

	onStatus?.('Validating available card languages...');
	const printingsMap = new Map<string, Set<string>>();
	const localizedCardMap = new Map<string, ScryfallCard>();
	const unverifiedKeys = new Set<string>();
	const langTable = languageNames as Record<string, string>;

	interface UniquePrintMeta {
		pKey: string;
		set_code: string;
		collector_number: string;
		requestedLangs: Set<string>;
		knownLangs: Set<string>;
	}

	const uniquePrintsByKey = new Map<string, UniquePrintMeta>();
	for (const cand of candidates) {
		const pKey = `${cand.set_code}-${cand.collector_number.toLowerCase()}`;
		const scryLang = String(cand.scry.lang || 'en').toLowerCase();
		if (!printingsMap.has(pKey)) {
			printingsMap.set(pKey, new Set());
		}
		printingsMap.get(pKey)?.add(scryLang);
		if (!localizedCardMap.has(`${pKey}-${scryLang}`)) {
			localizedCardMap.set(`${pKey}-${scryLang}`, cand.scry);
		}
		if (cand.collector_number === 'N/A') continue;

		let entry = uniquePrintsByKey.get(pKey);
		if (!entry) {
			entry = {
				pKey,
				set_code: cand.set_code,
				collector_number: cand.collector_number,
				requestedLangs: new Set(),
				knownLangs: new Set()
			};
			uniquePrintsByKey.set(pKey, entry);
		}
		entry.requestedLangs.add(cand.requestedLang);
		entry.knownLangs.add(scryLang);
	}

	const printsBySet = new Map<string, UniquePrintMeta[]>();
	for (const meta of uniquePrintsByKey.values()) {
		const list = printsBySet.get(meta.set_code) || [];
		list.push(meta);
		printsBySet.set(meta.set_code, list);
	}

	let hitRateLimit = false;
	let madeSearchRequest = false;

	const runPaginatedSearch = async (
		initialUrl: string,
		maxPages: number,
		targetKeys: string[],
		checkLang?: string
	): Promise<void> => {
		if (hitRateLimit) {
			for (const k of targetKeys) unverifiedKeys.add(k);
			return;
		}
		let nextUrl: string | null = initialUrl;
		let pages = 0;

		while (nextUrl && pages < maxPages) {
			if (madeSearchRequest) {
				await delayFn(SEARCH_DELAY_MS);
			}
			madeSearchRequest = true;
			pages += 1;

			const res: ScryfallFetchResult<ScryfallSearchResponse> =
				await fetchScryfallJson<ScryfallSearchResponse>(nextUrl, undefined, fetchImpl, delayFn, {
					treat404AsEmpty: true
				});

			if (!res.ok) {
				if (res.rateLimited) {
					hitRateLimit = true;
				}
				for (const k of targetKeys) {
					if (!checkLang || !printingsMap.get(k)?.has(checkLang)) {
						unverifiedKeys.add(k);
					}
				}
				return;
			}

			if (res.status === 404 || !res.data) {
				return;
			}

			if (Array.isArray(res.data.data)) {
				for (const card of res.data.data) {
					const key = `${String(card.set || '').toLowerCase()}-${String(card.collector_number || '').toLowerCase()}`;
					const cardLang = card.lang ? String(card.lang).toLowerCase() : '';
					if (!cardLang) continue;
					if (!printingsMap.has(key)) {
						printingsMap.set(key, new Set());
					}
					printingsMap.get(key)?.add(cardLang);
					if (!localizedCardMap.has(`${key}-${cardLang}`)) {
						localizedCardMap.set(`${key}-${cardLang}`, card);
					}
				}
			}

			nextUrl =
				res.data.has_more &&
				typeof res.data.next_page === 'string' &&
				res.data.next_page.startsWith('https://api.scryfall.com/')
					? res.data.next_page
					: null;
		}

		// If Scryfall had more pages than maxPages, any target card still missing checkLang wasn't confirmed absent
		if (nextUrl) {
			for (const k of targetKeys) {
				if (!checkLang || !printingsMap.get(k)?.has(checkLang)) {
					unverifiedKeys.add(k);
				}
			}
		}
	};

	const smallSetPrints: UniquePrintMeta[] = [];

	// Strategy A: For large single-set batches (>= SET_BULK_THRESHOLD cards from one set),
	// query Scryfall once per requested non-base language (e.g. `set:8ed lang:zht` = 2 pages total
	// for the entire 350-card set instead of 23+ multilingual OR queries).
	for (const [setCode, setPrints] of printsBySet.entries()) {
		if (setPrints.length < SET_BULK_THRESHOLD) {
			smallSetPrints.push(...setPrints);
			continue;
		}

		const langsToVerify = new Set<string>();
		for (const p of setPrints) {
			for (const lang of p.requestedLangs) {
				if (!p.knownLangs.has(lang) && langTable[lang]) {
					langsToVerify.add(lang);
				}
			}
		}

		for (const lang of langsToVerify) {
			const targetKeys = setPrints
				.filter((p) => p.requestedLangs.has(lang) && !p.knownLangs.has(lang))
				.map((p) => p.pKey);
			if (targetKeys.length === 0) continue;

			onStatus?.(`Validating ${lang.toUpperCase()} printings for ${setCode.toUpperCase()}...`);
			const url = `https://api.scryfall.com/cards/search?q=set:${encodeURIComponent(setCode)}+lang:${encodeURIComponent(lang)}&include_multilingual=true&unique=prints`;
			await runPaginatedSearch(url, MAX_SET_SEARCH_PAGES, targetKeys, lang);
		}
	}

	// Strategy B: For remaining printings from smaller sets:
	// - Normal decklists (<= FULL_MULTILINGUAL_MAX_PRINTS): fetch full multilingual availability for rich dropdowns.
	// - Large multi-set bulk lists (> FULL_MULTILINGUAL_MAX_PRINTS): query only the requested non-base languages
	//   in larger chunks to stay well inside Scryfall's rate limit.
	if (smallSetPrints.length > 0 && smallSetPrints.length <= FULL_MULTILINGUAL_MAX_PRINTS) {
		for (let i = 0; i < smallSetPrints.length; i += LANG_BATCH_SIZE) {
			const chunk = smallSetPrints.slice(i, i + LANG_BATCH_SIZE);
			const query = chunk
				.map(
					(p) =>
						`(cn:${encodeURIComponent(p.collector_number)}+set:${encodeURIComponent(p.set_code)})`
				)
				.join('+OR+');
			const url = `https://api.scryfall.com/cards/search?q=${query}&include_multilingual=true&unique=prints`;
			await runPaginatedSearch(
				url,
				MAX_CHUNK_SEARCH_PAGES,
				chunk.map((p) => p.pKey)
			);
		}
	} else if (smallSetPrints.length > FULL_MULTILINGUAL_MAX_PRINTS) {
		const printsByRequestedLang = new Map<string, UniquePrintMeta[]>();
		for (const p of smallSetPrints) {
			for (const lang of p.requestedLangs) {
				if (!p.knownLangs.has(lang) && langTable[lang]) {
					const list = printsByRequestedLang.get(lang) || [];
					list.push(p);
					printsByRequestedLang.set(lang, list);
				}
			}
		}

		for (const [lang, langPrints] of printsByRequestedLang.entries()) {
			for (let i = 0; i < langPrints.length; i += TARGETED_LANG_BATCH_SIZE) {
				const chunk = langPrints.slice(i, i + TARGETED_LANG_BATCH_SIZE);
				onStatus?.(
					`Validating ${lang.toUpperCase()} printings (${Math.min(i + chunk.length, langPrints.length)} / ${langPrints.length})...`
				);
				const orClause = chunk
					.map(
						(p) =>
							`(cn:${encodeURIComponent(p.collector_number)}+set:${encodeURIComponent(p.set_code)})`
					)
					.join('+OR+');
				const url = `https://api.scryfall.com/cards/search?q=(${orClause})+lang:${encodeURIComponent(lang)}&include_multilingual=true&unique=prints`;
				await runPaginatedSearch(
					url,
					MAX_CHUNK_SEARCH_PAGES,
					chunk.map((p) => p.pKey),
					lang
				);
			}
		}
	}

	const finalPreview: DecklistPreviewCard[] = [];
	const previewDedup = new Set<string>();
	let unverifiedCardCount = 0;

	for (const {
		item,
		scry,
		set_code,
		collector_number,
		finish,
		name,
		type_line,
		oracle_id,
		image_uri,
		requestedLang
	} of candidates) {
		const set_name =
			scry.set_name || item.set_name || setCodeToNameMap[set_code] || set_code.toUpperCase();
		const pKey = `${set_code}-${collector_number.toLowerCase()}`;
		const langsSet = printingsMap.get(pKey);
		const scryLang = String(scry.lang || 'en').toLowerCase();
		const isUnverified = unverifiedKeys.has(pKey) && !langsSet?.has(requestedLang);

		let availableLanguages: string[] = [];
		if (langsSet && langsSet.size > 0) {
			availableLanguages = Array.from(langsSet).filter((l) => Boolean(langTable[l]));
		}
		if (isUnverified && langTable[requestedLang] && !availableLanguages.includes(requestedLang)) {
			availableLanguages.push(requestedLang);
		}
		if (availableLanguages.length === 0) {
			availableLanguages = ['en'];
		}
		if (
			!availableLanguages.includes('en') &&
			(langsSet?.has('en') || isUnverified || availableLanguages.length === 0)
		) {
			availableLanguages.unshift('en');
		}

		let language: string;
		let languageUnverified = false;
		if (isUnverified && langTable[requestedLang]) {
			// Never silently coerce the user's requested language to English when Scryfall validation failed
			language = requestedLang;
			languageUnverified = true;
			unverifiedCardCount += 1;
		} else {
			language = availableLanguages.includes(requestedLang)
				? requestedLang
				: availableLanguages.includes('en')
					? 'en'
					: availableLanguages[0] || 'en';
		}

		const cardKey = `${set_code}-${collector_number}-${language}-${finish}`;
		if (previewDedup.has(cardKey)) continue;
		previewDedup.add(cardKey);

		const alreadyExists = existingKeySet.has(cardKey);
		const isBasicLand = isBasicLandCard(name, type_line);

		const sameLang = language === scryLang;
		const matchedLangCard = localizedCardMap.get(`${pKey}-${language}`) || (sameLang ? scry : null);
		const resolvedFinishes =
			Array.isArray(matchedLangCard?.finishes) && matchedLangCard.finishes.length > 0
				? matchedLangCard.finishes
				: Array.isArray(scry.finishes) && scry.finishes.length > 0
					? scry.finishes
					: ['nonfoil', 'foil'];
		// Cardmarket product IDs are printing-level (language is passed as a query param),
		// so reusing the English printing's cardmarket_id avoids per-card backend Scryfall fan-out.
		const resolvedCardmarketId =
			matchedLangCard?.cardmarket_id ??
			(scryLang === 'en' ? (scry.cardmarket_id ?? null) : null) ??
			(sameLang ? (item.cardmarket_id ?? null) : null);

		finalPreview.push({
			previewKey: cardKey,
			id: crypto.randomUUID(),
			scryfall_id: matchedLangCard?.id || (sameLang ? item.scryfall_id || null : null),
			name,
			set_code,
			set_name,
			collector_number,
			language,
			availableLanguages,
			finish,
			availableFinishes: resolvedFinishes,
			oracle_id,
			image_uri,
			base_tcgplayer_id:
				matchedLangCard?.tcgplayer_id ?? (sameLang ? (item.tcgplayer_id ?? null) : null),
			etched_tcgplayer_id: matchedLangCard?.tcgplayer_etched_id ?? null,
			demo_base_tcgplayer_id: scry.tcgplayer_id || item.tcgplayer_id || null,
			demo_etched_tcgplayer_id:
				scry.tcgplayer_etched_id || scry.tcgplayer_id || item.tcgplayer_id || null,
			tcgplayer_id:
				finish === 'etched'
					? (matchedLangCard?.tcgplayer_etched_id ?? null)
					: (matchedLangCard?.tcgplayer_id ?? (sameLang ? (item.tcgplayer_id ?? null) : null)),
			cardmarket_id: resolvedCardmarketId,
			demo_scryfall_prices: scry.prices || null,
			demo_tcgplayer_id:
				(finish === 'etched' ? scry.tcgplayer_etched_id || scry.tcgplayer_id : scry.tcgplayer_id) ||
				item.tcgplayer_id ||
				null,
			isBasicLand,
			alreadyExists,
			selected: !alreadyExists && !(excludeBasicLands && isBasicLand),
			languageUnverified
		});
	}

	if (unverifiedCardCount > 0) {
		onWarning?.(
			hitRateLimit
				? `Scryfall rate-limited language validation for ${unverifiedCardCount} card${unverifiedCardCount === 1 ? '' : 's'}. Your requested language was kept — please verify before importing.`
				: `Could not verify available languages with Scryfall for ${unverifiedCardCount} card${unverifiedCardCount === 1 ? '' : 's'}. Your requested language was kept — please verify before importing.`
		);
	}

	return finalPreview;
}
