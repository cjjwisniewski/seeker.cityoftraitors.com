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

/** Prefer Scryfall's WebP 'grid' format, with fallback to 'normal'/'jpeg' and double-faced card_faces. */
export function getCardImageUri(cardData: any): string | undefined {
	const uris = cardData?.image_uris || cardData?.card_faces?.[0]?.image_uris;
	return uris?.grid || uris?.normal || uris?.jpeg;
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
