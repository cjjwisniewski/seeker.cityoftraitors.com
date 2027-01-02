import type { IconName } from '$lib/components/Icon.svelte';
import {
	formatEurPrice,
	formatHkdPrice,
	formatJpyPrice,
	formatTwdPrice
} from '$lib/stores/exchangeRate';

export type MarketplaceKey =
	| 'cardtrader'
	| 'tcgplayer'
	| 'manapool'
	| 'cardkingdom'
	| 'cardmarket'
	| 'ebay'
	| 'himarket'
	| 'hareruya'
	| 'ruten';

export type MarketplaceSettingKey =
	| 'marketplaceCardtraderEnabled'
	| 'marketplaceTcgplayerEnabled'
	| 'marketplaceManapoolEnabled'
	| 'marketplaceCardkingdomEnabled'
	| 'marketplaceCardmarketEnabled'
	| 'marketplaceEbayEnabled'
	| 'marketplaceHimarketEnabled'
	| 'marketplaceHareruyaEnabled'
	| 'marketplaceRutenEnabled';

export type NativeCurrencyCode = 'EUR' | 'HKD' | 'JPY' | 'TWD';

export interface MarketplaceMeta {
	key: MarketplaceKey;
	label: string;
	settingKey: MarketplaceSettingKey;
	icon: IconName;
	badgeClass: string;
	stockField: string;
	priceField: string;
	conditionField: string;
	urlField: string | null;
	fallbackBaseUrl: string;
	nativePriceField?: string;
	nativeCurrency?: NativeCurrencyCode;
	formatNativePrice?: (val: number | null | undefined) => string;
	supportedLanguages: readonly string[] | null;
	unsupportedLangTitle?: string;
	secPerCard: number;
	defaultEnabled: boolean;
	premiumOnly: boolean;
	catalogStore: boolean;
	headerFallbackTitle: string;
	warnBadge?: string;
	langScopeBadge?: string;
	missingIconOnly?: boolean;
	fallbackUseStatus?: boolean;
	fallbackContainerUseStockColor?: boolean;
}

export const MARKETPLACES: readonly MarketplaceMeta[] = [
	{
		key: 'cardtrader',
		label: 'CardTrader',
		settingKey: 'marketplaceCardtraderEnabled',
		icon: 'cube',
		badgeClass: 'ct',
		stockField: 'cardtrader_stock',
		priceField: 'cardtrader_low_price',
		conditionField: 'cardtrader_condition',
		urlField: null,
		fallbackBaseUrl: 'https://www.cardtrader.com',
		nativePriceField: 'cardtrader_price_eur',
		nativeCurrency: 'EUR',
		formatNativePrice: formatEurPrice,
		supportedLanguages: null,
		secPerCard: 2,
		defaultEnabled: true,
		premiumOnly: false,
		catalogStore: true,
		headerFallbackTitle: 'CardTrader stock & lowest price',
		missingIconOnly: true
	},
	{
		key: 'tcgplayer',
		label: 'TCGplayer',
		settingKey: 'marketplaceTcgplayerEnabled',
		icon: 'store',
		badgeClass: 'tcg',
		stockField: 'tcgplayer_stock',
		priceField: 'tcgplayer_low_price',
		conditionField: 'tcgplayer_condition',
		urlField: null,
		fallbackBaseUrl: 'https://www.tcgplayer.com',
		supportedLanguages: null,
		secPerCard: 2,
		defaultEnabled: true,
		premiumOnly: false,
		catalogStore: true,
		headerFallbackTitle: 'TCGplayer stock & lowest price',
		missingIconOnly: true
	},
	{
		key: 'manapool',
		label: 'Mana Pool',
		settingKey: 'marketplaceManapoolEnabled',
		icon: 'droplet',
		badgeClass: 'manapool',
		stockField: 'manapool_stock',
		priceField: 'manapool_low_price',
		conditionField: 'manapool_condition',
		urlField: 'manapool_url',
		fallbackBaseUrl: 'https://manapool.com',
		supportedLanguages: null,
		secPerCard: 1,
		defaultEnabled: true,
		premiumOnly: false,
		catalogStore: true,
		headerFallbackTitle: 'Mana Pool stock & lowest price',
		missingIconOnly: true
	},
	{
		key: 'cardkingdom',
		label: 'Card Kingdom',
		settingKey: 'marketplaceCardkingdomEnabled',
		icon: 'rook',
		badgeClass: 'cardkingdom',
		stockField: 'cardkingdom_stock',
		priceField: 'cardkingdom_low_price',
		conditionField: 'cardkingdom_condition',
		urlField: 'cardkingdom_url',
		fallbackBaseUrl: 'https://www.cardkingdom.com',
		supportedLanguages: null,
		secPerCard: 1,
		defaultEnabled: false,
		premiumOnly: true,
		catalogStore: true,
		headerFallbackTitle: 'Card Kingdom stock & lowest price',
		langScopeBadge: 'EN · SPECIALTY PROMOS',
		fallbackUseStatus: true,
		fallbackContainerUseStockColor: true
	},
	{
		key: 'cardmarket',
		label: 'Cardmarket',
		settingKey: 'marketplaceCardmarketEnabled',
		icon: 'euro',
		badgeClass: 'cardmarket',
		stockField: 'cardmarket_stock',
		priceField: 'cardmarket_low_price',
		conditionField: 'cardmarket_condition',
		urlField: 'cardmarket_url',
		fallbackBaseUrl: 'https://www.cardmarket.com',
		nativePriceField: 'cardmarket_price_eur',
		nativeCurrency: 'EUR',
		formatNativePrice: formatEurPrice,
		supportedLanguages: null,
		secPerCard: 62,
		defaultEnabled: false,
		premiumOnly: true,
		catalogStore: true,
		headerFallbackTitle: 'Cardmarket stock & lowest price (24h cadence)',
		langScopeBadge: 'BETA',
		missingIconOnly: true
	},
	{
		key: 'ebay',
		label: 'eBay',
		settingKey: 'marketplaceEbayEnabled',
		icon: 'ebay',
		badgeClass: 'ebay',
		stockField: 'ebay_stock',
		priceField: 'ebay_low_price',
		conditionField: 'ebay_condition',
		urlField: null,
		fallbackBaseUrl: 'https://www.ebay.com',
		supportedLanguages: null,
		secPerCard: 1,
		defaultEnabled: false,
		premiumOnly: true,
		catalogStore: false,
		headerFallbackTitle: 'eBay stock & lowest price (24h cadence)',
		warnBadge: 'High False-Positive Rate'
	},
	{
		key: 'himarket',
		label: 'HiMarket',
		settingKey: 'marketplaceHimarketEnabled',
		icon: 'globe',
		badgeClass: 'himarket',
		stockField: 'himarket_stock',
		priceField: 'himarket_low_price',
		conditionField: 'himarket_condition',
		urlField: 'himarket_url',
		fallbackBaseUrl: 'https://www.himarket.hk',
		nativePriceField: 'himarket_price_hkd',
		nativeCurrency: 'HKD',
		formatNativePrice: formatHkdPrice,
		supportedLanguages: null,
		secPerCard: 1,
		defaultEnabled: false,
		premiumOnly: true,
		catalogStore: true,
		headerFallbackTitle: 'HiMarket stock & lowest price',
		langScopeBadge: 'EN · JA · ZHT · ZHS',
		fallbackUseStatus: true
	},
	{
		key: 'hareruya',
		label: 'Hareruya',
		settingKey: 'marketplaceHareruyaEnabled',
		icon: 'sun',
		badgeClass: 'hareruya',
		stockField: 'hareruya_stock',
		priceField: 'hareruya_low_price',
		conditionField: 'hareruya_condition',
		urlField: 'hareruya_url',
		fallbackBaseUrl: 'https://www.hareruyamtg.com',
		nativePriceField: 'hareruya_price_jpy',
		nativeCurrency: 'JPY',
		formatNativePrice: formatJpyPrice,
		supportedLanguages: null,
		secPerCard: 2,
		defaultEnabled: false,
		premiumOnly: true,
		catalogStore: true,
		headerFallbackTitle: 'Hareruya stock & lowest price',
		langScopeBadge: 'JA · EN',
		fallbackUseStatus: true
	},
	{
		key: 'ruten',
		label: 'Ruten',
		settingKey: 'marketplaceRutenEnabled',
		icon: 'shop',
		badgeClass: 'ruten',
		stockField: 'ruten_stock',
		priceField: 'ruten_low_price',
		conditionField: 'ruten_condition',
		urlField: 'ruten_url',
		fallbackBaseUrl: 'https://www.ruten.com.tw',
		nativePriceField: 'ruten_price_twd',
		nativeCurrency: 'TWD',
		formatNativePrice: formatTwdPrice,
		supportedLanguages: ['zht', 'en'],
		unsupportedLangTitle: 'Ruten only checks Traditional Chinese (ZHT) and English (EN) cards',
		secPerCard: 2,
		defaultEnabled: false,
		premiumOnly: true,
		catalogStore: false,
		headerFallbackTitle: 'Ruten stock & lowest price (ZHT & EN only)',
		warnBadge: 'High False-Positive Rate',
		fallbackUseStatus: true
	}
] as const;

export const MARKETPLACE_BY_KEY: Record<MarketplaceKey, MarketplaceMeta> = Object.fromEntries(
	MARKETPLACES.map((m) => [m.key, m])
) as Record<MarketplaceKey, MarketplaceMeta>;

export const MARKETPLACE_ICONS: Record<MarketplaceKey, IconName> = Object.fromEntries(
	MARKETPLACES.map((m) => [m.key, m.icon])
) as Record<MarketplaceKey, IconName>;

/** Order used in Account settings & Admin health views (free stores first, Cardmarket beta last). */
export const ACCOUNT_MARKETPLACE_ORDER: readonly MarketplaceKey[] = [
	'cardtrader',
	'tcgplayer',
	'manapool',
	'ebay',
	'cardkingdom',
	'himarket',
	'hareruya',
	'ruten',
	'cardmarket'
];

export function getMarketplaceByKey(key: string | null | undefined): MarketplaceMeta | undefined {
	if (!key) return undefined;
	return MARKETPLACE_BY_KEY[String(key).toLowerCase() as MarketplaceKey];
}

export function formatVendorDisplayName(vendor: string | null | undefined): string {
	if (!vendor) return 'Unknown';
	return getMarketplaceByKey(vendor)?.label || vendor;
}

export function isLanguageSupportedByMarketplace(
	marketplace: MarketplaceMeta,
	language: string | null | undefined
): boolean {
	if (!marketplace.supportedLanguages) return true;
	const lang = String(language || '').toLowerCase();
	return marketplace.supportedLanguages.includes(lang);
}

export function formatMarketplaceNativePrice(
	marketplace: MarketplaceMeta,
	card: Record<string, unknown>
): string {
	if (!marketplace.nativePriceField || !marketplace.formatNativePrice) return '';
	const raw = card?.[marketplace.nativePriceField];
	if (raw === null || raw === undefined || raw === '') return '';
	return marketplace.formatNativePrice(Number(raw));
}

export function getCatalogMarketplaceKeys(includeCardmarket: boolean): MarketplaceKey[] {
	return MARKETPLACES.filter(
		(m) => m.catalogStore && (includeCardmarket || m.key !== 'cardmarket')
	).map((m) => m.key);
}

export type EnabledMarketplacesMap = Record<MarketplaceKey, boolean>;

export const DEFAULT_ENABLED_MARKETPLACES: EnabledMarketplacesMap = {
	cardtrader: true,
	tcgplayer: true,
	manapool: true,
	cardkingdom: true,
	cardmarket: true,
	ebay: true,
	himarket: true,
	hareruya: true,
	ruten: true
};

export function hasPremiumAccess(
	user: { membershipTier?: string | null; isAdmin?: boolean | null } | null | undefined
): boolean {
	if (!user) return false;
	const tier = String(user.membershipTier || '').toLowerCase();
	return tier === 'premium' || tier === 'legacy' || Boolean(user.isAdmin);
}

export function getEnabledMarketplaces(
	settings: Record<string, unknown> | null | undefined,
	isPremiumOrLegacy: boolean
): EnabledMarketplacesMap {
	return {
		cardtrader: (settings?.marketplaceCardtraderEnabled as boolean | undefined) ?? true,
		tcgplayer: (settings?.marketplaceTcgplayerEnabled as boolean | undefined) ?? true,
		manapool: (settings?.marketplaceManapoolEnabled as boolean | undefined) ?? true,
		cardkingdom: isPremiumOrLegacy
			? ((settings?.marketplaceCardkingdomEnabled as boolean | undefined) ?? false)
			: false,
		ebay: isPremiumOrLegacy
			? ((settings?.marketplaceEbayEnabled as boolean | undefined) ?? false)
			: false,
		himarket: isPremiumOrLegacy
			? ((settings?.marketplaceHimarketEnabled as boolean | undefined) ?? false)
			: false,
		hareruya: isPremiumOrLegacy
			? ((settings?.marketplaceHareruyaEnabled as boolean | undefined) ?? false)
			: false,
		ruten: isPremiumOrLegacy
			? ((settings?.marketplaceRutenEnabled as boolean | undefined) ?? false)
			: false,
		cardmarket: isPremiumOrLegacy
			? ((settings?.marketplaceCardmarketEnabled as boolean | undefined) ?? false)
			: false
	};
}
