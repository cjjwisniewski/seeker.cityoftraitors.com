import type { IconName } from '$lib/components/Icon.svelte';

export type MarketplaceKey =
	| 'cardtrader'
	| 'tcgplayer'
	| 'manapool'
	| 'cardkingdom'
	| 'ebay'
	| 'himarket'
	| 'hareruya'
	| 'ruten'
	| 'cardmarket';

export const MARKETPLACE_ICONS: Record<MarketplaceKey, IconName> = {
	cardtrader: 'cube',
	tcgplayer: 'store',
	manapool: 'droplet',
	cardkingdom: 'rook',
	ebay: 'ebay',
	himarket: 'globe',
	hareruya: 'sun',
	ruten: 'shop',
	cardmarket: 'euro'
};
