import type { CatalogItem } from '$lib/utils/catalogFilters';
import { getCardImageUri, type ScryfallCard } from '$lib/utils/scryfallUtils';

export interface CatalogSeekPayload {
	id: string;
	name: string;
	set_code: string;
	set_name: string;
	collector_number: string;
	language: string;
	finish: string;
	oracle_id: string;
	tcgplayer_id: number | null;
	tcgplayer_etched_id: number | null;
	cardmarket_id: number | null;
	image_uri: string;
	min_condition: string | null;
	max_price_cap: number | null;
	timestamp: string;
}

export async function resolveCatalogScryfallCard(item: CatalogItem): Promise<ScryfallCard> {
	const qSet = encodeURIComponent(item.set_code.toLowerCase());
	const qCn = encodeURIComponent(item.collector_number);
	const qLang = encodeURIComponent(item.language.toLowerCase());

	let res = await fetch(`https://api.scryfall.com/cards/${qSet}/${qCn}/${qLang}`);
	if (!res.ok) {
		res = await fetch(`https://api.scryfall.com/cards/${qSet}/${qCn}`);
	}
	if (!res.ok && item.scryfall_id) {
		res = await fetch(`https://api.scryfall.com/cards/${encodeURIComponent(item.scryfall_id)}`);
	}
	if (!res.ok) {
		throw new Error(`Could not resolve ${item.name} from Scryfall.`);
	}
	return (await res.json()) as ScryfallCard;
}

export function buildCatalogSeekPayload(
	item: CatalogItem,
	sf: ScryfallCard,
	timestampIso = new Date().toISOString()
): CatalogSeekPayload {
	const imageUri = getCardImageUri(sf) || item.image_uri || '';
	if (!imageUri.startsWith('https://cards.scryfall.io/')) {
		throw new Error('Could not find a valid Scryfall card image for this printing.');
	}

	const isEtched = item.finish === 'etched';
	const tcgplayerId = isEtched ? null : (sf.tcgplayer_id ?? null);
	const tcgplayerEtchedId = isEtched ? (sf.tcgplayer_etched_id ?? null) : null;

	return {
		id: String(sf.id || item.scryfall_id || '').toLowerCase(),
		name: String(sf.name || item.name),
		set_code: String(sf.set || item.set_code).toLowerCase(),
		set_name: String(sf.set_name || item.edition || item.set_code.toUpperCase()),
		collector_number: String(sf.collector_number || item.collector_number),
		language: item.language.toLowerCase(),
		finish: item.finish.toLowerCase(),
		oracle_id: String(
			sf.oracle_id || sf.card_faces?.[0]?.oracle_id || item.oracle_id || ''
		).toLowerCase(),
		tcgplayer_id: tcgplayerId,
		tcgplayer_etched_id: tcgplayerEtchedId,
		cardmarket_id: sf.cardmarket_id ?? null,
		image_uri: imageUri,
		min_condition: null,
		max_price_cap: null,
		timestamp: timestampIso
	};
}
