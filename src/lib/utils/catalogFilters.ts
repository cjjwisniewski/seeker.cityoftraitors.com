export interface CatalogConditionTier {
	price_cents: number;
	qty?: number;
	price_hkd?: number | null;
	price_eur?: number | null;
	price_jpy?: number | null;
	shipping_cents?: number;
	url?: string;
}

export interface CatalogOffer {
	price_cents: number;
	condition: string;
	url: string;
	qty?: number;
	price_hkd?: number | null;
	price_eur?: number | null;
	price_jpy?: number | null;
	preorder?: boolean;
	shipping_cents?: number;
	by_condition?: Record<string, CatalogConditionTier | undefined>;
}

export type CatalogOfferCardKingdom = CatalogOffer;
export type CatalogOfferHiMarket = CatalogOffer;

export interface CatalogItem {
	set_code: string;
	collector_number: string;
	language: string;
	finish: 'nonfoil' | 'foil' | 'etched' | string;
	name: string;
	edition: string;
	scryfall_id: string | null;
	oracle_id: string | null;
	image_uri: string | null;
	lowest_price_cents: number;
	best_condition: string;
	is_new: boolean;
	offers: Record<string, CatalogOffer | undefined>;
}

export interface CatalogLanguageSummary {
	code: string;
	total_items: number;
	new_items: number;
	by_marketplace: Record<string, number>;
	min_price_cents: number | null;
	max_price_cents: number | null;
	bytes_gz: number;
}

export interface CatalogManifest {
	version: number;
	generated_at: string;
	sources: string[];
	total_items: number;
	total_new_items: number;
	languages: CatalogLanguageSummary[];
}

export interface CatalogLanguageResponse {
	version: number;
	language: string;
	generated_at: string;
	total_items: number;
	new_items: number;
	by_marketplace: Record<string, number>;
	items: CatalogItem[];
}

export type CatalogSortKey =
	| 'new_first'
	| 'price_asc'
	| 'price_desc'
	| 'name_asc'
	| 'name_desc'
	| 'set_asc'
	| 'set_desc'
	| 'offers_desc'
	| 'offers_asc';
export type CatalogMarketplaceFilter = string;
export type CatalogFinishFilter = 'all' | 'nonfoil' | 'foil' | 'etched';
export type CatalogConditionFilter = 'ANY' | 'NM' | 'SP' | 'MP' | 'HP';

export interface CatalogFilterOptions {
	search?: string;
	marketplace?: CatalogMarketplaceFilter;
	finish?: CatalogFinishFilter;
	minCondition?: CatalogConditionFilter;
	newOnly?: boolean;
	sort?: CatalogSortKey;
}

const COND_ORDER: Record<string, number> = {
	NM: 0,
	M: 0,
	SP: 1,
	LP: 1,
	EX: 1,
	MP: 2,
	VG: 2,
	HP: 3,
	G: 3,
	PO: 4,
	DMG: 4
};

const SCRYFALL_UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function getCatalogThumbUri(item: {
	image_uri?: string | null;
	scryfall_id?: string | null;
}): string | null {
	const raw = String(item.image_uri || '').trim();
	if (raw.startsWith('https://cards.scryfall.io/')) return raw;
	const sid = String(item.scryfall_id || '')
		.trim()
		.toLowerCase();
	if (SCRYFALL_UUID_RE.test(sid)) {
		return `https://cards.scryfall.io/small/front/${sid[0]}/${sid[1]}/${sid}.jpg`;
	}
	return null;
}

export function getCatalogLightboxUri(item: {
	image_uri?: string | null;
	scryfall_id?: string | null;
}): string | null {
	const thumb = getCatalogThumbUri(item);
	if (!thumb) return null;
	return thumb.replace('https://cards.scryfall.io/small/', 'https://cards.scryfall.io/normal/');
}

export function getCatalogItemKey(item: {
	set_code: string;
	collector_number: string;
	language: string;
	finish: string;
}): string {
	return [
		String(item.set_code).toLowerCase(),
		item.collector_number,
		String(item.language).toLowerCase(),
		String(item.finish).toLowerCase()
	].join('-');
}

export function formatCatalogUsd(cents: number | null | undefined): string {
	if (cents === null || cents === undefined || !Number.isFinite(cents)) return '—';
	return `$${(cents / 100).toFixed(2)}`;
}

export function normalizeCatalogConditionFilter(
	raw: string | null | undefined
): CatalogConditionFilter {
	const cleaned = String(raw || '')
		.trim()
		.toUpperCase();
	if (cleaned === 'LP') return 'SP';
	if (cleaned === 'NM' || cleaned === 'SP' || cleaned === 'MP' || cleaned === 'HP') {
		return cleaned;
	}
	return 'ANY';
}

function meetsMinCondition(
	offerCond: string | undefined,
	minCond: CatalogConditionFilter
): boolean {
	if (minCond === 'ANY') return true;
	const maxRank = COND_ORDER[minCond] ?? 4;
	const actualRank = COND_ORDER[String(offerCond || '').toUpperCase()] ?? 4;
	return actualRank <= maxRank;
}

export function pickOfferForMinCondition(
	offer: CatalogOffer | undefined,
	minCond: CatalogConditionFilter
): CatalogOffer | null {
	if (!offer) return null;
	const maxRank = minCond === 'ANY' ? 4 : (COND_ORDER[minCond] ?? 4);
	const byCond = offer.by_condition;
	if (byCond && typeof byCond === 'object' && Object.keys(byCond).length > 0) {
		let bestCond: string | null = null;
		let bestTier: CatalogConditionTier | null = null;
		let bestRank = 99;
		for (const [condKey, tier] of Object.entries(byCond)) {
			if (!tier || !Number.isFinite(tier.price_cents) || tier.price_cents <= 0) continue;
			const cUp = condKey.toUpperCase();
			const cRank = COND_ORDER[cUp] ?? 4;
			if (cRank > maxRank) continue;
			if (
				bestTier === null ||
				tier.price_cents < bestTier.price_cents ||
				(tier.price_cents === bestTier.price_cents && cRank < bestRank)
			) {
				bestTier = tier;
				bestCond = cUp;
				bestRank = cRank;
			}
		}
		if (!bestTier || !bestCond) return null;
		const {
			qty: _dropQty,
			price_hkd: _dropHkd,
			price_jpy: _dropJpy,
			price_eur: _dropEur,
			shipping_cents: _dropShip,
			...baseOffer
		} = offer;
		return {
			...baseOffer,
			price_cents: bestTier.price_cents,
			condition: bestCond,
			...(bestTier.qty !== undefined ? { qty: bestTier.qty } : {}),
			...(bestTier.price_hkd !== undefined ? { price_hkd: bestTier.price_hkd } : {}),
			...(bestTier.price_jpy !== undefined ? { price_jpy: bestTier.price_jpy } : {}),
			...(bestTier.price_eur !== undefined ? { price_eur: bestTier.price_eur } : {}),
			...(bestTier.shipping_cents !== undefined ? { shipping_cents: bestTier.shipping_cents } : {}),
			...(bestTier.url ? { url: bestTier.url } : {})
		};
	}
	return meetsMinCondition(offer.condition, minCond) ? offer : null;
}

export function getFilteredOfferEntries(
	item: CatalogItem,
	opts: Pick<CatalogFilterOptions, 'marketplace' | 'minCondition'> = {}
): Array<[string, CatalogOffer]> {
	const marketplace = opts.marketplace || 'all';
	const minCondition = opts.minCondition || 'ANY';
	const entries: Array<[string, CatalogOffer]> = [];
	for (const [mp, offer] of Object.entries(item.offers || {})) {
		if (!offer) continue;
		if (marketplace !== 'all' && mp !== marketplace) continue;
		const resolved = pickOfferForMinCondition(offer, minCondition);
		if (!resolved) continue;
		entries.push([mp, resolved]);
	}
	entries.sort((a, b) => a[1].price_cents - b[1].price_cents || a[0].localeCompare(b[0]));
	return entries;
}

export function getEffectiveLowestOffer(
	item: CatalogItem,
	opts: Pick<CatalogFilterOptions, 'marketplace' | 'minCondition'> = {}
): { price_cents: number; condition: string } {
	const entries = getFilteredOfferEntries(item, opts);
	if (entries.length > 0) {
		return { price_cents: entries[0][1].price_cents, condition: entries[0][1].condition };
	}
	return { price_cents: item.lowest_price_cents, condition: item.best_condition };
}

const TEXT_COLLATOR = new Intl.Collator(undefined, { sensitivity: 'base' });
const NUMERIC_COLLATOR = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

export function filterAndSortCatalogItems(
	items: CatalogItem[],
	opts: CatalogFilterOptions = {}
): CatalogItem[] {
	const query = String(opts.search || '')
		.trim()
		.toLowerCase();
	const marketplace = opts.marketplace || 'all';
	const finish = opts.finish || 'all';
	const minCondition = opts.minCondition || 'ANY';
	const newOnly = Boolean(opts.newOnly);
	const sort = opts.sort || 'new_first';

	// Single-pass Schwartzian transform: compute filtered offers once per item in O(N)
	// instead of redundantly recomputing across filter, price, offerCount, and comparator.
	const decorated: Array<{ item: CatalogItem; price: number; offerCount: number }> = [];
	const filterOpts = { marketplace, minCondition };
	for (let i = 0; i < items.length; i++) {
		const item = items[i];
		if (newOnly && !item.is_new) continue;
		if (finish !== 'all' && item.finish !== finish) continue;

		if (query) {
			const haystack =
				`${item.name} ${item.set_code} ${item.edition} ${item.collector_number}`.toLowerCase();
			if (!haystack.includes(query)) continue;
		}

		const entries = getFilteredOfferEntries(item, filterOpts);
		if (entries.length === 0 && (marketplace !== 'all' || minCondition !== 'ANY')) {
			continue;
		}

		const price = entries.length > 0 ? entries[0][1].price_cents : item.lowest_price_cents;
		decorated.push({
			item,
			price,
			offerCount: entries.length
		});
	}

	decorated.sort((a, b) => {
		if (sort === 'price_asc') {
			return a.price - b.price || TEXT_COLLATOR.compare(a.item.name, b.item.name);
		}
		if (sort === 'price_desc') {
			return b.price - a.price || TEXT_COLLATOR.compare(a.item.name, b.item.name);
		}
		if (sort === 'name_asc') {
			return TEXT_COLLATOR.compare(a.item.name, b.item.name) || a.price - b.price;
		}
		if (sort === 'name_desc') {
			return TEXT_COLLATOR.compare(b.item.name, a.item.name) || a.price - b.price;
		}
		if (sort === 'set_asc') {
			return (
				TEXT_COLLATOR.compare(a.item.set_code, b.item.set_code) ||
				NUMERIC_COLLATOR.compare(a.item.collector_number, b.item.collector_number)
			);
		}
		if (sort === 'set_desc') {
			return (
				TEXT_COLLATOR.compare(b.item.set_code, a.item.set_code) ||
				NUMERIC_COLLATOR.compare(b.item.collector_number, a.item.collector_number)
			);
		}
		if (sort === 'offers_desc') {
			return (
				b.offerCount - a.offerCount ||
				a.price - b.price ||
				TEXT_COLLATOR.compare(a.item.name, b.item.name)
			);
		}
		if (sort === 'offers_asc') {
			return (
				a.offerCount - b.offerCount ||
				a.price - b.price ||
				TEXT_COLLATOR.compare(a.item.name, b.item.name)
			);
		}
		// new_first
		if (a.item.is_new !== b.item.is_new) return a.item.is_new ? -1 : 1;
		return a.price - b.price || TEXT_COLLATOR.compare(a.item.name, b.item.name);
	});

	return decorated.map((entry) => entry.item);
}
