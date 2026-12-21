export interface CatalogOfferCardKingdom {
	price_cents: number;
	condition: string;
	qty: number;
	url: string;
}

export interface CatalogOfferHiMarket {
	price_cents: number;
	condition: string;
	price_hkd: number | null;
	url: string;
	preorder: boolean;
}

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
	offers: {
		cardkingdom?: CatalogOfferCardKingdom;
		himarket?: CatalogOfferHiMarket;
	};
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

export type CatalogSortKey = 'new_first' | 'price_asc' | 'price_desc' | 'name_asc' | 'set_asc';
export type CatalogMarketplaceFilter = 'all' | 'cardkingdom' | 'himarket';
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

function meetsMinCondition(
	offerCond: string | undefined,
	minCond: CatalogConditionFilter
): boolean {
	if (minCond === 'ANY') return true;
	const maxRank = COND_ORDER[minCond] ?? 4;
	const actualRank = COND_ORDER[String(offerCond || '').toUpperCase()] ?? 4;
	return actualRank <= maxRank;
}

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

	const filtered = items.filter((item) => {
		if (newOnly && !item.is_new) return false;
		if (finish !== 'all' && item.finish !== finish) return false;

		if (marketplace === 'cardkingdom') {
			const offer = item.offers?.cardkingdom;
			if (!offer || !meetsMinCondition(offer.condition, minCondition)) return false;
		} else if (marketplace === 'himarket') {
			const offer = item.offers?.himarket;
			if (!offer || !meetsMinCondition(offer.condition, minCondition)) return false;
		} else if (minCondition !== 'ANY') {
			const ckOk =
				item.offers?.cardkingdom &&
				meetsMinCondition(item.offers.cardkingdom.condition, minCondition);
			const hmOk =
				item.offers?.himarket && meetsMinCondition(item.offers.himarket.condition, minCondition);
			if (!ckOk && !hmOk) return false;
		}

		if (query) {
			const haystack =
				`${item.name} ${item.set_code} ${item.edition} ${item.collector_number}`.toLowerCase();
			if (!haystack.includes(query)) return false;
		}

		return true;
	});

	filtered.sort((a, b) => {
		if (sort === 'price_asc') {
			return a.lowest_price_cents - b.lowest_price_cents || a.name.localeCompare(b.name);
		}
		if (sort === 'price_desc') {
			return b.lowest_price_cents - a.lowest_price_cents || a.name.localeCompare(b.name);
		}
		if (sort === 'name_asc') {
			return a.name.localeCompare(b.name) || a.lowest_price_cents - b.lowest_price_cents;
		}
		if (sort === 'set_asc') {
			return (
				a.set_code.localeCompare(b.set_code) ||
				a.collector_number.localeCompare(b.collector_number, undefined, { numeric: true })
			);
		}
		// new_first
		if (a.is_new !== b.is_new) return a.is_new ? -1 : 1;
		return a.lowest_price_cents - b.lowest_price_cents || a.name.localeCompare(b.name);
	});

	return filtered;
}
