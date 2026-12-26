import {
	ACCOUNT_MARKETPLACE_ORDER,
	MARKETPLACE_BY_KEY,
	formatMarketplaceNativePrice,
	isLanguageSupportedByMarketplace
} from '$lib/utils/marketplaces';
import { formatPrice } from '$lib/utils/seekingUtils';

const ORDERED_MARKETPLACES = ACCOUNT_MARKETPLACE_ORDER.map((key) => MARKETPLACE_BY_KEY[key]);

export const MARKETPLACE_METRICS = ORDERED_MARKETPLACES.map((m) => ({
	key: m.key,
	label: m.label,
	badgeClass: m.badgeClass,
	iconClass: m.icon,
	secPerCard: m.secPerCard
}));

export function formatLocalDate(utcTimestamp) {
	if (!utcTimestamp) return 'Never';
	const date = new Date(utcTimestamp);
	return date.toLocaleString(undefined, {
		dateStyle: 'medium',
		timeStyle: 'short'
	});
}

export function formatRelativeTime(utcTimestamp) {
	if (!utcTimestamp) return 'Never';
	const date = new Date(utcTimestamp);
	const ms = date.getTime();
	if (!Number.isFinite(ms)) return 'Never';
	const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
	if (diffSec < 60) return 'Just now';
	const diffMin = Math.floor(diffSec / 60);
	if (diffMin < 60) return `${diffMin}m ago`;
	const diffHr = Math.floor(diffMin / 60);
	if (diffHr < 24) return `${diffHr}h ago`;
	const diffDay = Math.floor(diffHr / 24);
	if (diffDay < 30) return `${diffDay}d ago`;
	const sameYear = date.getFullYear() === new Date().getFullYear();
	return date.toLocaleDateString(undefined, {
		month: 'short',
		day: 'numeric',
		...(sameYear ? {} : { year: 'numeric' })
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
	return formatPrice(cents);
}

export function isMarketplaceEnabled(tableObj, mk) {
	if (!tableObj || !tableObj.marketplaces) {
		return Boolean(MARKETPLACE_BY_KEY[mk]?.defaultEnabled);
	}
	return Boolean(tableObj.marketplaces[mk]);
}

export function getEnabledStoresSummary(tableObj) {
	const names = ORDERED_MARKETPLACES.filter((m) => isMarketplaceEnabled(tableObj, m.key)).map(
		(m) => m.label
	);
	return { count: names.length, total: ORDERED_MARKETPLACES.length, names };
}

export function getAdminInStockOffers(card, tableObj) {
	const offers = [];
	for (const m of ORDERED_MARKETPLACES) {
		if (!isMarketplaceEnabled(tableObj, m.key)) continue;
		if (!isLanguageSupportedByMarketplace(m, card.language)) continue;
		if (!card[m.stockField]) continue;

		const priceCents = card[m.priceField];
		const condition = card[m.conditionField] || '';
		const priceFormatted = formatCents(priceCents);
		const nativeFormatted = formatMarketplaceNativePrice(m, card);
		const condSuffix = condition ? ` (${condition})` : '';
		const title = nativeFormatted
			? `${m.label}: ${nativeFormatted}${condSuffix}`
			: `${m.label}: ${priceFormatted}${condSuffix}`;

		offers.push({
			key: m.key,
			label: m.label,
			cents: priceCents > 0 ? priceCents : Number.MAX_SAFE_INTEGER,
			priceFormatted,
			condition,
			title
		});
	}

	offers.sort((a, b) => a.cents - b.cents);
	return offers;
}
