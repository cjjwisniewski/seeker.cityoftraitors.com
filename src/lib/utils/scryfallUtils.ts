export interface ExtractedCardMetadata {
	card_faces: any[] | null;
	mana_cost: string;
	type_line: string;
	oracle_text: string;
	flavor_text: string;
	power: string | null;
	toughness: string | null;
	loyalty: string | null;
}

/** Prefer Scryfall's WebP 'grid' format, with fallback to 'normal'/'large'/'jpeg' and double-faced card_faces. */
export function getCardImageUri(cardData: any): string | undefined {
	const uris = cardData?.image_uris || cardData?.card_faces?.[0]?.image_uris;
	return uris?.grid || uris?.normal || uris?.large || uris?.jpeg;
}

export interface PrintVariantsResult {
	prints: any[];
	languages: string[];
	variantsByLang: Record<string, any>;
	finishes: string[];
}

const MAX_PRINT_VARIANTS_CACHE = 200;
const printVariantsCache = new Map<string, PrintVariantsResult>();

/**
 * Fetches all multilingual print variants for a specific (setCode, collectorNumber)
 * from Scryfall with a bounded in-memory LRU cache.
 */
export async function fetchPrintVariants(
	setCode: string,
	collectorNumber: string,
	signal?: RequestInit['signal']
): Promise<PrintVariantsResult | null> {
	const normSet = String(setCode || '')
		.trim()
		.toLowerCase();
	const normCn = String(collectorNumber || '').trim();
	if (!normSet || !normCn || normCn === 'N/A') return null;

	const cacheKey = `${normSet}:${normCn}`;
	const cached = printVariantsCache.get(cacheKey);
	if (cached) {
		printVariantsCache.delete(cacheKey);
		printVariantsCache.set(cacheKey, cached);
		return cached;
	}

	const url = `https://api.scryfall.com/cards/search?q=cn%3A${encodeURIComponent(normCn)}+set%3A${encodeURIComponent(normSet)}&include_multilingual=true&unique=prints`;
	const res = await fetch(url, signal ? { signal } : undefined);
	if (!res.ok) return null;
	const data = await res.json();
	const prints: any[] = data?.data || [];
	if (prints.length === 0) return null;

	const languages: string[] = [];
	const variantsByLang: Record<string, any> = {};
	const finishesSet = new Set<string>();

	for (const p of prints) {
		if (p?.lang) {
			const code = String(p.lang).toLowerCase();
			if (!languages.includes(code)) languages.push(code);
			if (!variantsByLang[code]) variantsByLang[code] = p;
		}
		if (Array.isArray(p?.finishes)) {
			for (const f of ['nonfoil', 'foil', 'etched']) {
				if (p.finishes.includes(f)) finishesSet.add(f);
			}
		}
	}

	const result: PrintVariantsResult = {
		prints,
		languages,
		variantsByLang,
		finishes: Array.from(finishesSet)
	};
	if (printVariantsCache.size >= MAX_PRINT_VARIANTS_CACHE) {
		const oldestKey = printVariantsCache.keys().next().value;
		if (oldestKey !== undefined) printVariantsCache.delete(oldestKey);
	}
	printVariantsCache.set(cacheKey, result);
	return result;
}

/** Fetches Scryfall card name autocomplete suggestions with optional AbortSignal. */
export async function fetchAutocomplete(
	query: string,
	signal?: RequestInit['signal'],
	limit = 8
): Promise<string[]> {
	const trimmed = String(query || '').trim();
	if (trimmed.length < 2) return [];
	const res = await fetch(
		`https://api.scryfall.com/cards/autocomplete?q=${encodeURIComponent(trimmed)}`,
		signal ? { signal } : undefined
	);
	if (!res.ok) return [];
	const data = await res.json();
	return (data?.data || []).slice(0, limit);
}

/** Resolves the best available language code given a user's preferred language. */
export function resolvePreferredLanguage(
	available: string[],
	preferred?: string | null,
	fallback = 'en'
): string {
	if (!Array.isArray(available) || available.length === 0) return fallback;
	const normPref = String(preferred || '')
		.trim()
		.toLowerCase();
	if (normPref && available.includes(normPref)) return normPref;
	if (available.includes('en')) return 'en';
	return available[0];
}

/** Extracts normalized mana, type, oracle/flavor text, and P/T/loyalty across single- and multi-face cards. */
export function extractCardFacesMetadata(
	source: any,
	preferPrinted = false
): ExtractedCardMetadata {
	const cardFaces = source?.card_faces && source.card_faces.length > 0 ? source.card_faces : null;

	const mana_cost =
		source?.mana_cost ||
		(cardFaces
			? cardFaces
					.map((f: any) => f.mana_cost || '')
					.filter(Boolean)
					.join(' // ')
			: '') ||
		'';

	const type_line =
		(preferPrinted ? source?.printed_type_line : null) ||
		source?.type_line ||
		(cardFaces
			? cardFaces
					.map((f: any) =>
						preferPrinted ? f.printed_type_line || f.type_line || '' : f.type_line || ''
					)
					.filter(Boolean)
					.join(' // ')
			: '') ||
		'';

	const oracle_text =
		source?.oracle_text ||
		(cardFaces
			? cardFaces
					.map((f: any) => {
						const text = preferPrinted
							? f.printed_text || f.oracle_text || ''
							: f.oracle_text || '';
						const faceName = preferPrinted ? f.printed_name || f.name : f.name;
						return cardFaces.length > 1 && faceName ? `[${faceName}]\n${text}` : text;
					})
					.filter(Boolean)
					.join('\n\n')
			: '') ||
		'';

	const flavor_text =
		source?.flavor_text ||
		(cardFaces
			? cardFaces
					.map((f: any) => f.flavor_text)
					.filter(Boolean)
					.join('\n\n')
			: '') ||
		'';

	const joinStat = (field: string) =>
		source?.[field] !== undefined
			? source[field]
			: cardFaces
				? cardFaces
						.map((f: any) => f[field])
						.filter((v: any) => v !== undefined)
						.join(' // ')
				: null;

	return {
		card_faces: cardFaces,
		mana_cost,
		type_line,
		oracle_text,
		flavor_text,
		power: joinStat('power'),
		toughness: joinStat('toughness'),
		loyalty: joinStat('loyalty')
	};
}

/** Normalizes a Scryfall printing object with multi-face, stats, and marketplace IDs. */
export function normalizePrint(print: any, fallbackCard?: any) {
	const meta = extractCardFacesMetadata(print, false);
	return {
		id: print.id || fallbackCard?.id,
		set: print.set_name || print.set,
		set_code: print.set || print.set_code,
		lang: print.lang || 'en',
		collector_number: print.collector_number,
		image_uri: getCardImageUri(print),
		flavor_text: meta.flavor_text,
		oracle_text: meta.oracle_text,
		type_line: meta.type_line,
		mana_cost: meta.mana_cost,
		power: meta.power,
		toughness: meta.toughness,
		loyalty: meta.loyalty,
		rarity: print.rarity || fallbackCard?.rarity || 'common',
		artist: print.artist || fallbackCard?.artist || '',
		prices: print.prices || fallbackCard?.prices || null,
		finishes: print.finishes || [],
		tcgplayer_id: print.tcgplayer_id || null,
		tcgplayer_etched_id: print.tcgplayer_etched_id || null,
		cardmarket_id: print.cardmarket_id || null,
		card_faces: meta.card_faces,
		languages: undefined as string[] | undefined,
		languages_loaded: false
	};
}

/** Normalizes a root Scryfall card object. */
export function normalizeCard(card: any) {
	const meta = extractCardFacesMetadata(card, false);
	return {
		...card,
		...meta,
		rarity: card.rarity || 'common',
		artist: card.artist || '',
		prices: card.prices || null
	};
}

/** Extracts localized Scryfall card fields for non-English printings. */
export function extractLocalizedCardData(data: any) {
	const imageUri = getCardImageUri(data);
	if (!imageUri) return null;
	const meta = extractCardFacesMetadata(data, true);
	const printed_name =
		data.printed_name ||
		(meta.card_faces
			? meta.card_faces.map((f: any) => f.printed_name || f.name).join(' // ')
			: '') ||
		data.name;

	return {
		image_uris: { grid: imageUri, normal: imageUri },
		card_faces: meta.card_faces,
		flavor_text: meta.flavor_text,
		oracle_text: meta.oracle_text,
		type_line: meta.type_line,
		printed_name,
		localized_id: data.id || null,
		localized_tcgplayer_id: data.tcgplayer_id ?? null,
		localized_tcgplayer_etched_id: data.tcgplayer_etched_id ?? null,
		localized_cardmarket_id: data.cardmarket_id ?? null
	};
}
