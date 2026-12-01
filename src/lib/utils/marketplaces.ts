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

export const MARKETPLACE_ICONS: Record<MarketplaceKey, string> = {
	cardtrader: 'fa-solid fa-cube',
	tcgplayer: 'fa-solid fa-store',
	manapool: 'fa-solid fa-droplet',
	cardkingdom: 'fa-solid fa-chess-rook',
	ebay: 'fa-brands fa-ebay',
	himarket: 'fa-solid fa-earth-asia',
	hareruya: 'fa-solid fa-sun',
	ruten: 'fa-solid fa-shop',
	cardmarket: 'fa-solid fa-euro-sign'
};
