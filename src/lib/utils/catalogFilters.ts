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

export interface CatalogHistSummary {
	/** Whether the floor is calibrated (first observed >= 48h ago). */
	c?: boolean;
	/** Clean (NM/SP) historical floor in integer USD cents. */
	nm?: number;
	nm_v?: string;
	nm_c?: string;
	/** Played (MP/HP/PO) historical floor in integer USD cents. */
	pl?: number;
	pl_v?: string;
	pl_c?: string;
}

export interface CatalogHistoricalBadge {
	type: 'breakthrough' | 'at-floor' | 'floor';
	isAtLow: boolean;
	label: string;
	title: string;
	ratio: number;
	floorCents: number;
}

export interface CatalogHistoricalVendorLow {
	low_cents?: number | null;
	low_cond?: string | null;
	low_at?: string | null;
	last_cents?: number | null;
	last_at?: string | null;
	condition?: string | null;
}

export interface CatalogHistoricalPricing {
	is_calibrated: boolean;
	observation_count: number;
	distinct_days_count: number;
	first_observed_at: string | null;
	last_observed_at: string | null;
	nm_low_cents: number | null;
	nm_low_vendor: string | null;
	nm_low_condition: string | null;
	nm_low_at: string | null;
	nm_all_time_low_cents: number | null;
	nm_all_time_low_vendor: string | null;
	nm_all_time_low_condition: string | null;
	nm_all_time_low_at: string | null;
	nm_last_seen_cents: number | null;
	nm_last_seen_vendor: string | null;
	nm_last_seen_condition: string | null;
	nm_last_seen_at: string | null;
	played_low_cents: number | null;
	played_low_vendor: string | null;
	played_low_condition: string | null;
	played_low_at: string | null;
	played_all_time_low_cents: number | null;
	played_all_time_low_vendor: string | null;
	played_all_time_low_condition: string | null;
	played_all_time_low_at: string | null;
	played_last_seen_cents: number | null;
	played_last_seen_vendor: string | null;
	played_last_seen_condition: string | null;
	played_last_seen_at: string | null;
	last_seen_cents: number | null;
	last_seen_vendor: string | null;
	last_seen_condition: string | null;
	last_seen_at: string | null;
	vendor_lows: Record<string, CatalogHistoricalVendorLow | undefined>;
	nm_vendor_lows?: Record<string, CatalogHistoricalVendorLow | undefined>;
	played_vendor_lows?: Record<string, CatalogHistoricalVendorLow | undefined>;
	history: Array<{ date: string; nm_cents: number | null; played_cents: number | null }>;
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
	offers: Record<string, CatalogOffer | undefined>;
	hist?: CatalogHistSummary;
}

export interface CatalogLanguageSummary {
	code: string;
	total_items: number;
	new_items: number;
	history_items?: number;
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
	total_history_items?: number;
	languages: CatalogLanguageSummary[];
}

export interface CatalogLanguageResponse {
	version: number;
	language: string;
	generated_at: string;
	total_items: number;
	new_items: number;
	history_items?: number;
	by_marketplace: Record<string, number>;
	items: CatalogItem[];
}

export type CatalogSortKey =
	| 'new_first'
	| 'vs_floor_asc'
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
	atLowOnly?: boolean;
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

function formatVendorLabel(vendor: string | undefined): string {
	switch (String(vendor || '').toLowerCase()) {
		case 'cardtrader':
			return 'CardTrader';
		case 'tcgplayer':
			return 'TCGplayer';
		case 'manapool':
			return 'Mana Pool';
		case 'cardkingdom':
			return 'Card Kingdom';
		case 'cardmarket':
			return 'Cardmarket';
		case 'himarket':
			return 'HiMarket';
		case 'hareruya':
			return 'Hareruya';
		default:
			return vendor || 'Unknown';
	}
}

export function getCatalogHistoricalBadge(
	item: CatalogItem,
	effLow: { price_cents: number; condition: string },
	minCondition: CatalogConditionFilter = 'ANY'
): CatalogHistoricalBadge | null {
	const h = item.hist;
	if (!h) return null;

	const nmCents = h.nm && h.nm > 0 ? h.nm : null;
	const plCents = h.pl && h.pl > 0 ? h.pl : null;
	if (nmCents === null && plCents === null) return null;

	const preferCleanOnly = minCondition === 'NM' || minCondition === 'SP';
	let floorCents: number | null = null;
	let floorVendor: string | undefined;
	let floorCond: string | undefined;
	let tierShort = 'NM/LP';

	if (preferCleanOnly) {
		if (nmCents !== null) {
			floorCents = nmCents;
			floorVendor = h.nm_v;
			floorCond = h.nm_c || 'NM';
			tierShort = 'NM/LP';
		} else if (plCents !== null) {
			floorCents = plCents;
			floorVendor = h.pl_v;
			floorCond = h.pl_c || 'MP';
			tierShort = 'Played';
		}
	} else if (nmCents !== null && plCents !== null) {
		if (plCents <= nmCents) {
			floorCents = plCents;
			floorVendor = h.pl_v;
			floorCond = h.pl_c || 'MP';
			tierShort = 'Played';
		} else {
			floorCents = nmCents;
			floorVendor = h.nm_v;
			floorCond = h.nm_c || 'NM';
			tierShort = 'NM/LP';
		}
	} else if (nmCents !== null) {
		floorCents = nmCents;
		floorVendor = h.nm_v;
		floorCond = h.nm_c || 'NM';
		tierShort = 'NM/LP';
	} else {
		floorCents = plCents;
		floorVendor = h.pl_v;
		floorCond = h.pl_c || 'MP';
		tierShort = 'Played';
	}

	if (!floorCents || floorCents <= 0 || !effLow.price_cents || effLow.price_cents <= 0) {
		return null;
	}

	const ratio = effLow.price_cents / floorCents;
	const calibrated = Boolean(h.c);
	const isAtOrBelow = effLow.price_cents <= Math.round(floorCents * 1.02);
	const vendorLabel = formatVendorLabel(floorVendor);
	const condLabel = floorCond || (tierShort === 'NM/LP' ? 'NM' : 'MP');

	if (isAtOrBelow && calibrated) {
		const isBreakthrough = effLow.price_cents < floorCents;
		const isExact = effLow.price_cents === floorCents;
		const title = isBreakthrough
			? `New all-time low. Active offer (${formatCatalogUsd(effLow.price_cents)}) is below previous ${tierShort} floor (${formatCatalogUsd(floorCents)} [${condLabel}] on ${vendorLabel}). Click for price history.`
			: isExact
				? `Active offer (${formatCatalogUsd(effLow.price_cents)}) matches ${tierShort} historical floor (${formatCatalogUsd(floorCents)} [${condLabel}] on ${vendorLabel}). Click for price history.`
				: `Active offer (${formatCatalogUsd(effLow.price_cents)}) is within 2% of ${tierShort} historical floor (${formatCatalogUsd(floorCents)} [${condLabel}] on ${vendorLabel}). Click for price history.`;
		return {
			type: isBreakthrough ? 'breakthrough' : 'at-floor',
			isAtLow: true,
			label: `Low ${formatCatalogUsd(effLow.price_cents)}`,
			title,
			ratio,
			floorCents
		};
	}

	return {
		type: 'floor',
		isAtLow: false,
		label: `Floor ${formatCatalogUsd(floorCents)}`,
		title: `Historical ${tierShort} floor: ${formatCatalogUsd(floorCents)} [${condLabel}] on ${vendorLabel}${calibrated ? '' : ' (calibrating)'}. Click for price history.`,
		ratio,
		floorCents
	};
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
	const atLowOnly = Boolean(opts.atLowOnly);
	const sort = opts.sort || 'new_first';

	// Single-pass Schwartzian transform: compute filtered offers once per item in O(N)
	// instead of redundantly recomputing across filter, price, offerCount, and comparator.
	const decorated: Array<{
		item: CatalogItem;
		price: number;
		offerCount: number;
		histBadge: CatalogHistoricalBadge | null;
	}> = [];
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

		const effLow =
			entries.length > 0
				? { price_cents: entries[0][1].price_cents, condition: entries[0][1].condition }
				: { price_cents: item.lowest_price_cents, condition: item.best_condition };
		const histBadge =
			atLowOnly || sort === 'vs_floor_asc'
				? getCatalogHistoricalBadge(item, effLow, minCondition)
				: null;
		if (atLowOnly && !histBadge?.isAtLow) continue;

		decorated.push({
			item,
			price: effLow.price_cents,
			offerCount: entries.length,
			histBadge
		});
	}

	decorated.sort((a, b) => {
		if (sort === 'vs_floor_asc') {
			const aLow = a.histBadge?.isAtLow ? 0 : a.histBadge ? 1 : 2;
			const bLow = b.histBadge?.isAtLow ? 0 : b.histBadge ? 1 : 2;
			if (aLow !== bLow) return aLow - bLow;
			if (a.histBadge && b.histBadge && a.histBadge.ratio !== b.histBadge.ratio) {
				return a.histBadge.ratio - b.histBadge.ratio;
			}
			return a.price - b.price || TEXT_COLLATOR.compare(a.item.name, b.item.name);
		}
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
