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
		onStatus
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

		const res = await fetch('https://api.scryfall.com/cards/collection', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ identifiers: batch.map((b) => b.identifier) })
		});

		if (!res.ok) {
			throw new Error(`Scryfall collection lookup failed (Status ${res.status})`);
		}

		const data = await res.json();
		const foundCards: ScryfallCard[] = data.data || [];

		for (const b of batch) {
			const matched = matchCollectionCard(b, foundCards);
			if (matched) {
				resolvedByIndex.set(b.idx, matched);
			} else if (b.mode !== 'name' && b.item.name) {
				fallbackQueue.push(b);
			}
		}

		if (i + chunkSize < requestsMeta.length) {
			await new Promise((r) => setTimeout(r, 100));
		}
	}

	if (fallbackQueue.length > 0) {
		for (let i = 0; i < fallbackQueue.length; i += chunkSize) {
			const batch = fallbackQueue.slice(i, i + chunkSize);
			const res = await fetch('https://api.scryfall.com/cards/collection', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ identifiers: batch.map((b) => ({ name: b.item.name })) })
			});
			if (res.ok) {
				const data = await res.json();
				const foundCards: ScryfallCard[] = data.data || [];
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
			image_uri
		});
	});

	onStatus?.('Validating available card languages...');
	const printingsMap = new Map<string, Set<string>>();
	const uniquePrints: Array<{ set_code: string; collector_number: string }> = [];
	const seenPrints = new Set<string>();

	for (const cand of candidates) {
		const pKey = `${cand.set_code}-${cand.collector_number.toLowerCase()}`;
		if (!seenPrints.has(pKey) && cand.collector_number !== 'N/A') {
			seenPrints.add(pKey);
			uniquePrints.push({ set_code: cand.set_code, collector_number: cand.collector_number });
		}
	}

	const LANG_BATCH_SIZE = 15;
	for (let i = 0; i < uniquePrints.length; i += LANG_BATCH_SIZE) {
		const chunk = uniquePrints.slice(i, i + LANG_BATCH_SIZE);
		const query = chunk
			.map(
				(p) =>
					`(cn:${encodeURIComponent(p.collector_number)}+set:${encodeURIComponent(p.set_code)})`
			)
			.join('+OR+');
		try {
			let nextUrl: string | null =
				`https://api.scryfall.com/cards/search?q=${query}&include_multilingual=true&unique=prints`;
			let pages = 0;
			while (nextUrl && pages < 5) {
				pages += 1;
				const res = await fetch(nextUrl);
				if (!res.ok) break;
				const data = await res.json();
				if (Array.isArray(data?.data)) {
					for (const card of data.data as ScryfallCard[]) {
						const key = `${String(card.set || '').toLowerCase()}-${String(card.collector_number || '').toLowerCase()}`;
						if (!printingsMap.has(key)) {
							printingsMap.set(key, new Set());
						}
						if (card.lang) {
							printingsMap.get(key)?.add(String(card.lang).toLowerCase());
						}
					}
				}
				nextUrl =
					data?.has_more &&
					typeof data?.next_page === 'string' &&
					data.next_page.startsWith('https://api.scryfall.com/')
						? data.next_page
						: null;
				if (nextUrl) {
					await new Promise((r) => setTimeout(r, 80));
				}
			}
		} catch (e) {
			console.warn('Failed to batch resolve languages for printings:', e);
		}
		if (i + LANG_BATCH_SIZE < uniquePrints.length) {
			await new Promise((r) => setTimeout(r, 80));
		}
	}

	const finalPreview: DecklistPreviewCard[] = [];
	const previewDedup = new Set<string>();
	const langTable = languageNames as Record<string, string>;

	for (const {
		item,
		scry,
		set_code,
		collector_number,
		finish,
		name,
		type_line,
		oracle_id,
		image_uri
	} of candidates) {
		const set_name =
			scry.set_name || item.set_name || setCodeToNameMap[set_code] || set_code.toUpperCase();
		const pKey = `${set_code}-${collector_number.toLowerCase()}`;
		const langsSet = printingsMap.get(pKey);

		let availableLanguages: string[] = [];
		if (langsSet && langsSet.size > 0) {
			availableLanguages = Array.from(langsSet).filter((l) => Boolean(langTable[l]));
		}
		if (availableLanguages.length === 0) {
			availableLanguages = ['en'];
		}
		if (
			!availableLanguages.includes('en') &&
			(langsSet?.has('en') || availableLanguages.length === 0)
		) {
			availableLanguages.unshift('en');
		}

		const requestedLang = (
			item.preset_language
				? item.preset_language
				: importMode === 'moxfield'
					? importDefaultLanguage || 'en'
					: item.language || importDefaultLanguage || 'en'
		).toLowerCase();

		const language = availableLanguages.includes(requestedLang)
			? requestedLang
			: availableLanguages.includes('en')
				? 'en'
				: availableLanguages[0] || 'en';

		const cardKey = `${set_code}-${collector_number}-${language}-${finish}`;
		if (previewDedup.has(cardKey)) continue;
		previewDedup.add(cardKey);

		const alreadyExists = existingKeySet.has(cardKey);
		const isBasicLand = isBasicLandCard(name, type_line);

		const scryLang = String(scry.lang || 'en').toLowerCase();
		const sameLang = language === scryLang;

		finalPreview.push({
			previewKey: cardKey,
			id: crypto.randomUUID(),
			scryfall_id: sameLang ? scry.id || item.scryfall_id || null : null,
			name,
			set_code,
			set_name,
			collector_number,
			language,
			availableLanguages,
			finish,
			availableFinishes:
				Array.isArray(scry.finishes) && scry.finishes.length > 0
					? scry.finishes
					: ['nonfoil', 'foil'],
			oracle_id,
			image_uri,
			base_tcgplayer_id: sameLang ? scry.tcgplayer_id || item.tcgplayer_id || null : null,
			etched_tcgplayer_id: sameLang ? scry.tcgplayer_etched_id || null : null,
			demo_base_tcgplayer_id: scry.tcgplayer_id || item.tcgplayer_id || null,
			demo_etched_tcgplayer_id:
				scry.tcgplayer_etched_id || scry.tcgplayer_id || item.tcgplayer_id || null,
			tcgplayer_id: sameLang
				? finish === 'etched'
					? scry.tcgplayer_etched_id || null
					: scry.tcgplayer_id || item.tcgplayer_id || null
				: null,
			cardmarket_id: sameLang ? scry.cardmarket_id || item.cardmarket_id || null : null,
			demo_scryfall_prices: scry.prices || null,
			demo_tcgplayer_id:
				(finish === 'etched' ? scry.tcgplayer_etched_id || scry.tcgplayer_id : scry.tcgplayer_id) ||
				item.tcgplayer_id ||
				null,
			isBasicLand,
			alreadyExists,
			selected: !alreadyExists && !(excludeBasicLands && isBasicLand)
		});
	}

	return finalPreview;
}
