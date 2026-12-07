import { MARKETPLACE_ICONS } from '$lib/utils/marketplaces';

export const MARKETPLACE_METRICS = [
	{
		key: 'cardtrader',
		label: 'CardTrader',
		badgeClass: 'ct',
		iconClass: MARKETPLACE_ICONS.cardtrader,
		secPerCard: 2
	},
	{
		key: 'tcgplayer',
		label: 'TCGPlayer',
		badgeClass: 'tcg',
		iconClass: MARKETPLACE_ICONS.tcgplayer,
		secPerCard: 2
	},
	{
		key: 'manapool',
		label: 'Mana Pool',
		badgeClass: 'manapool',
		iconClass: MARKETPLACE_ICONS.manapool,
		secPerCard: 1
	},
	{
		key: 'cardkingdom',
		label: 'Card Kingdom',
		badgeClass: 'cardkingdom',
		iconClass: MARKETPLACE_ICONS.cardkingdom,
		secPerCard: 1
	},
	{
		key: 'ebay',
		label: 'eBay',
		badgeClass: 'ebay',
		iconClass: MARKETPLACE_ICONS.ebay,
		secPerCard: 1
	},
	{
		key: 'himarket',
		label: 'HiMarket',
		badgeClass: 'himarket',
		iconClass: MARKETPLACE_ICONS.himarket,
		secPerCard: 1
	},
	{
		key: 'hareruya',
		label: 'Hareruya',
		badgeClass: 'hareruya',
		iconClass: MARKETPLACE_ICONS.hareruya,
		secPerCard: 2
	},
	{
		key: 'ruten',
		label: 'Ruten',
		badgeClass: 'ruten',
		iconClass: MARKETPLACE_ICONS.ruten,
		secPerCard: 2
	},
	{
		key: 'cardmarket',
		label: 'CardMarket',
		badgeClass: 'cardmarket',
		iconClass: MARKETPLACE_ICONS.cardmarket,
		secPerCard: 12
	}
];

const ADMIN_STORE_LABELS = [
	['cardtrader', 'CardTrader'],
	['tcgplayer', 'TCGplayer'],
	['manapool', 'Mana Pool'],
	['cardkingdom', 'Card Kingdom'],
	['ebay', 'eBay'],
	['himarket', 'HiMarket'],
	['hareruya', 'Hareruya'],
	['ruten', 'Ruten'],
	['cardmarket', 'Cardmarket']
];

export function formatLocalDate(utcTimestamp) {
	if (!utcTimestamp) return 'Never';
	const date = new Date(utcTimestamp);
	return date.toLocaleString(undefined, {
		dateStyle: 'medium',
		timeStyle: 'short'
	});
}

export function formatDuration(seconds) {
	if (!seconds) return '0s';
	const h = Math.floor(seconds / 3600);
	const m = Math.floor((seconds % 3600) / 60);
	const s = Math.floor(seconds % 60);

	const parts = [];
	if (h > 0) parts.push(`${h}h`);
	if (m > 0) parts.push(`${m}m`);
	if (s > 0 || parts.length === 0) parts.push(`${s}s`);

	return parts.join(' ');
}

export function formatCents(cents) {
	if (cents === null || cents === undefined || cents <= 0) return '—';
	return `$${(cents / 100).toFixed(2)}`;
}

export function isMarketplaceEnabled(tableObj, mk) {
	if (!tableObj || !tableObj.marketplaces) {
		return mk === 'cardtrader' || mk === 'tcgplayer' || mk === 'manapool';
	}
	return Boolean(tableObj.marketplaces[mk]);
}

export function getEnabledStoresSummary(tableObj) {
	const names = ADMIN_STORE_LABELS.filter(([key]) => isMarketplaceEnabled(tableObj, key)).map(
		([, label]) => label
	);
	return { count: names.length, total: ADMIN_STORE_LABELS.length, names };
}

export function getAdminInStockOffers(card, tableObj) {
	const offers = [];
	const pushOffer = (key, label, stock, priceCents, condition, nativeTitle) => {
		if (!isMarketplaceEnabled(tableObj, key) || !stock) return;
		const priceFormatted = formatCents(priceCents);
		offers.push({
			key,
			label,
			cents: priceCents > 0 ? priceCents : Number.MAX_SAFE_INTEGER,
			priceFormatted,
			condition: condition || '',
			title: nativeTitle || `${label}: ${priceFormatted}${condition ? ` (${condition})` : ''}`
		});
	};

	pushOffer(
		'cardtrader',
		'CardTrader',
		card.cardtrader_stock,
		card.cardtrader_low_price,
		card.cardtrader_condition
	);
	pushOffer(
		'tcgplayer',
		'TCGPlayer',
		card.tcgplayer_stock,
		card.tcgplayer_low_price,
		card.tcgplayer_condition
	);
	pushOffer(
		'manapool',
		'Mana Pool',
		card.manapool_stock,
		card.manapool_low_price,
		card.manapool_condition
	);
	pushOffer(
		'cardkingdom',
		'Card Kingdom',
		card.cardkingdom_stock,
		card.cardkingdom_low_price,
		card.cardkingdom_condition
	);
	pushOffer('ebay', 'eBay', card.ebay_stock, card.ebay_low_price, card.ebay_condition);
	pushOffer(
		'himarket',
		'HiMarket',
		card.himarket_stock,
		card.himarket_low_price,
		card.himarket_condition,
		card.himarket_price_hkd
			? `HiMarket: HK$ ${Number(card.himarket_price_hkd).toFixed(2)}${card.himarket_condition ? ` (${card.himarket_condition})` : ''}`
			: ''
	);
	pushOffer(
		'hareruya',
		'Hareruya',
		card.hareruya_stock,
		card.hareruya_low_price,
		card.hareruya_condition,
		card.hareruya_price_jpy
			? `Hareruya: ¥${Number(card.hareruya_price_jpy).toLocaleString()}${card.hareruya_condition ? ` (${card.hareruya_condition})` : ''}`
			: ''
	);
	if (['zht', 'en'].includes((card.language || '').toLowerCase())) {
		pushOffer(
			'ruten',
			'Ruten',
			card.ruten_stock,
			card.ruten_low_price,
			card.ruten_condition,
			card.ruten_price_twd
				? `Ruten: NT$ ${Number(card.ruten_price_twd).toLocaleString()}${card.ruten_condition ? ` (${card.ruten_condition})` : ''}`
				: ''
		);
	}
	pushOffer(
		'cardmarket',
		'Cardmarket',
		card.cardmarket_stock,
		card.cardmarket_low_price,
		card.cardmarket_condition,
		card.cardmarket_price_eur
			? `Cardmarket: €${Number(card.cardmarket_price_eur).toFixed(2)}${card.cardmarket_condition ? ` (${card.cardmarket_condition})` : ''}`
			: ''
	);

	offers.sort((a, b) => a.cents - b.cents);
	return offers;
}
