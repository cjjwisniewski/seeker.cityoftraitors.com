import type { EnabledMarketplacesMap } from '$lib/utils/marketplaces';
import {
	getCardKey,
	getLowestOffer,
	getStockStatus,
	hasEnabledStock
} from '$lib/utils/seekingUtils.js';

export interface SeekingCardRecord {
	name: string;
	set_code: string;
	collector_number: string;
	language: string;
	finish: string;
	max_price_cap?: number | null;
	[key: string]: unknown;
}

export interface SeekingFilterOptions {
	searchQuery: string;
	filterSetCode: string;
	filterInStockOnly: boolean;
	filterFoilOnly: boolean;
}

export interface SeekingInStockSummary {
	inStockCount: number;
	totalLowestCents: number;
	underCapCount: number;
}

export interface SeekingCostSummary {
	inStockCount: number;
	totalLowestCents: number;
}

function getCardLowestOffer(card: SeekingCardRecord, mp: EnabledMarketplacesMap) {
	return getLowestOffer(
		card,
		mp.cardtrader,
		mp.tcgplayer,
		mp.ebay,
		mp.manapool,
		mp.himarket,
		mp.hareruya,
		mp.ruten,
		mp.cardmarket,
		mp.cardkingdom
	);
}

export function filterSeekingCards<T extends SeekingCardRecord>(
	cards: T[],
	filters: SeekingFilterOptions,
	mp: EnabledMarketplacesMap
): T[] {
	const query = filters.searchQuery.trim().toLowerCase();
	const targetSet = filters.filterSetCode.trim().toUpperCase();

	return cards.filter((card) => {
		if (query) {
			const matchesQuery =
				card.name.toLowerCase().includes(query) ||
				card.set_code.toLowerCase().includes(query) ||
				card.language.toLowerCase().includes(query) ||
				card.finish.toLowerCase().includes(query);
			if (!matchesQuery) return false;
		}

		if (targetSet && card.set_code.toUpperCase() !== targetSet) {
			return false;
		}

		if (filters.filterInStockOnly) {
			const hasStock = hasEnabledStock(
				card,
				mp.cardtrader,
				mp.tcgplayer,
				mp.ebay,
				mp.manapool,
				mp.himarket,
				mp.hareruya,
				mp.ruten,
				mp.cardmarket,
				mp.cardkingdom
			);
			if (!hasStock) return false;
		}

		if (filters.filterFoilOnly) {
			const fin = String(card.finish || '').toLowerCase();
			if (fin !== 'foil' && fin !== 'etched') return false;
		}

		return true;
	});
}

export function sortSeekingCards<T extends SeekingCardRecord>(
	cards: T[],
	sortKey: string,
	sortDirection: 'asc' | 'desc',
	mp: EnabledMarketplacesMap
): T[] {
	const stockOrder: Record<string, number> = { available: 1, unknown: 0, unavailable: -1 };

	return [...cards].sort((a, b) => {
		let aValue: unknown = a[sortKey];
		let bValue: unknown = b[sortKey];

		if (sortKey === 'best_price') {
			const getBest = (card: T) => getCardLowestOffer(card, mp)?.minPriceCents ?? null;
			aValue = getBest(a) ?? (sortDirection === 'asc' ? Infinity : -Infinity);
			bValue = getBest(b) ?? (sortDirection === 'asc' ? Infinity : -Infinity);
		} else if (sortKey.includes('_price')) {
			const stockKey = sortKey.replace('_low_price', '_stock');
			const normalizePrice = (card: T, val: unknown): number | null => {
				if (typeof val !== 'number' || val <= 0) return null;
				if (stockKey !== sortKey && getStockStatus(card[stockKey]) !== 'available') {
					return null;
				}
				return val;
			};
			aValue = normalizePrice(a, aValue) ?? (sortDirection === 'asc' ? Infinity : -Infinity);
			bValue = normalizePrice(b, bValue) ?? (sortDirection === 'asc' ? Infinity : -Infinity);
		} else if (sortKey.includes('_stock')) {
			aValue = stockOrder[getStockStatus(aValue)] ?? 0;
			bValue = stockOrder[getStockStatus(bValue)] ?? 0;
		} else if (typeof aValue === 'string' && typeof bValue === 'string') {
			aValue = aValue.toLowerCase();
			bValue = bValue.toLowerCase();
		}

		let comparison = 0;
		const aComp = aValue as string | number;
		const bComp = bValue as string | number;
		if (aComp > bComp) {
			comparison = 1;
		} else if (aComp < bComp) {
			comparison = -1;
		}

		return sortDirection === 'asc' ? comparison : comparison * -1;
	});
}

export function computeSeekingInStockSummary<T extends SeekingCardRecord>(
	filteredCards: T[],
	mp: EnabledMarketplacesMap
): SeekingInStockSummary {
	return filteredCards.reduce<SeekingInStockSummary>(
		(acc, card) => {
			const offer = getCardLowestOffer(card, mp);
			if (offer.minPriceCents !== null) {
				acc.inStockCount += 1;
				acc.totalLowestCents += offer.minPriceCents;
				if (
					typeof card.max_price_cap === 'number' &&
					card.max_price_cap > 0 &&
					offer.minPriceCents <= card.max_price_cap
				) {
					acc.underCapCount += 1;
				}
			}
			return acc;
		},
		{ inStockCount: 0, totalLowestCents: 0, underCapCount: 0 }
	);
}

export function computeSelectedCostSummary<T extends SeekingCardRecord>(
	cards: T[],
	selectedKeys: Set<string>,
	mp: EnabledMarketplacesMap
): SeekingCostSummary {
	return cards
		.filter((c) => selectedKeys.has(getCardKey(c)))
		.reduce<SeekingCostSummary>(
			(acc, card) => {
				const offer = getCardLowestOffer(card, mp);
				if (offer.minPriceCents !== null) {
					acc.inStockCount += 1;
					acc.totalLowestCents += offer.minPriceCents;
				}
				return acc;
			},
			{ inStockCount: 0, totalLowestCents: 0 }
		);
}
