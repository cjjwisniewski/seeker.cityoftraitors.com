<script>
	import {
		formatPrice,
		getStockIcon,
		getStockColor,
		getStockStatus,
		getTCGPlayerUrl,
		getEbayUrl,
		getCardmarketUrl,
		getCardmarketConditionClass,
		getNormalizedConditionClass,
		sanitizeExternalUrl
	} from '$lib/utils/seekingUtils.js';
	import {
		formatHkdPrice,
		formatJpyPrice,
		formatTwdPrice,
		formatEurPrice
	} from '$lib/stores/exchangeRate';

	export let card;
	export let setCodeToNameMap = {};
	export let lowestOffer = null;
	export let showCardTrader = true;
	export let showTCGPlayer = true;
	export let showEbay = true;
	export let showManapool = true;
	export let showCardkingdom = true;
	export let showHimarket = true;
	export let showHareruya = true;
	export let showRuten = true;
	export let showCardmarket = true;

	function isBestVendor(vendor) {
		return Boolean(
			lowestOffer && lowestOffer.offerCount >= 2 && lowestOffer.bestVendors.has(vendor)
		);
	}

	function buildVendorCells(c) {
		const cells = [];

		if (showCardTrader) {
			const status = getStockStatus(c.cardtrader_stock);
			cells.push({
				key: 'cardtrader',
				label: 'CardTrader',
				isBest: isBestVendor('cardtrader'),
				url: c.cardtrader_id
					? `https://www.cardtrader.com/cards/${encodeURIComponent(String(c.cardtrader_id))}`
					: '',
				status,
				showPrice: status === 'available' && c.cardtrader_low_price > 0,
				priceCents: c.cardtrader_low_price,
				condition: c.cardtrader_condition,
				conditionClass: c.cardtrader_condition
					? getNormalizedConditionClass(c.cardtrader_condition)
					: '',
				missingIconOnly: true,
				missingTitle: 'Card not found on CardTrader'
			});
		}

		if (showTCGPlayer) {
			const status = getStockStatus(c.tcgplayer_stock);
			cells.push({
				key: 'tcgplayer',
				label: 'TCGPlayer',
				isBest: isBestVendor('tcgplayer'),
				url: c.tcgplayer_id ? getTCGPlayerUrl(c) : '',
				status,
				showPrice: status === 'available' && c.tcgplayer_low_price > 0,
				priceCents: c.tcgplayer_low_price,
				condition: c.tcgplayer_condition,
				conditionClass: c.tcgplayer_condition
					? getNormalizedConditionClass(c.tcgplayer_condition)
					: '',
				missingIconOnly: true,
				missingTitle: 'Card not found on TCGPlayer'
			});
		}

		if (showManapool) {
			const status = getStockStatus(c.manapool_stock);
			cells.push({
				key: 'manapool',
				label: 'Mana Pool',
				isBest: isBestVendor('manapool'),
				url: sanitizeExternalUrl(c.manapool_url),
				status,
				showPrice:
					status === 'available' &&
					c.manapool_low_price !== null &&
					c.manapool_low_price !== undefined,
				priceCents: c.manapool_low_price,
				condition: c.manapool_condition,
				conditionClass: c.manapool_condition
					? getNormalizedConditionClass(c.manapool_condition)
					: '',
				missingIconOnly: true,
				missingTitle: 'Card not found on Mana Pool'
			});
		}

		if (showCardkingdom) {
			const status = getStockStatus(c.cardkingdom_stock);
			cells.push({
				key: 'cardkingdom',
				label: 'Card Kingdom',
				isBest: isBestVendor('cardkingdom'),
				url: sanitizeExternalUrl(c.cardkingdom_url),
				status,
				showPrice:
					status === 'available' &&
					c.cardkingdom_low_price !== null &&
					c.cardkingdom_low_price !== undefined,
				priceCents: c.cardkingdom_low_price,
				condition: c.cardkingdom_condition,
				conditionClass: c.cardkingdom_condition
					? getNormalizedConditionClass(c.cardkingdom_condition)
					: '',
				fallbackUseStatus: true,
				fallbackContainerClass: getStockColor(status)
			});
		}

		if (showCardmarket) {
			const status = getStockStatus(c.cardmarket_stock);
			const nativeFormatted = c.cardmarket_price_eur ? formatEurPrice(c.cardmarket_price_eur) : '';
			cells.push({
				key: 'cardmarket',
				label: 'CardMarket',
				isBest: isBestVendor('cardmarket'),
				url: c.cardmarket_id ? getCardmarketUrl(c) : '',
				status,
				showPrice:
					status === 'available' &&
					c.cardmarket_low_price !== null &&
					c.cardmarket_low_price !== undefined,
				priceCents: c.cardmarket_low_price,
				condition: c.cardmarket_condition,
				conditionClass: c.cardmarket_condition
					? getCardmarketConditionClass(c.cardmarket_condition)
					: '',
				nativeTitle: nativeFormatted,
				currencyTag: c.cardmarket_price_eur ? 'EUR' : '',
				missingIconOnly: true,
				missingTitle: 'Card not found on CardMarket'
			});
		}

		if (showEbay) {
			const status = getStockStatus(c.ebay_stock);
			cells.push({
				key: 'ebay',
				label: 'eBay',
				isBest: isBestVendor('ebay'),
				url: getEbayUrl(c, setCodeToNameMap),
				status,
				showPrice:
					status === 'available' && c.ebay_low_price !== null && c.ebay_low_price !== undefined,
				priceCents: c.ebay_low_price,
				condition: c.ebay_condition,
				conditionClass: c.ebay_condition ? getNormalizedConditionClass(c.ebay_condition) : ''
			});
		}

		if (showHimarket) {
			const status = getStockStatus(c.himarket_stock);
			const nativeFormatted = c.himarket_price_hkd ? formatHkdPrice(c.himarket_price_hkd) : '';
			cells.push({
				key: 'himarket',
				label: 'HiMarket',
				isBest: isBestVendor('himarket'),
				url: sanitizeExternalUrl(c.himarket_url),
				status,
				showPrice:
					status === 'available' &&
					c.himarket_low_price !== null &&
					c.himarket_low_price !== undefined,
				priceCents: c.himarket_low_price,
				condition: c.himarket_condition,
				conditionClass: c.himarket_condition
					? getNormalizedConditionClass(c.himarket_condition)
					: '',
				nativeTitle: nativeFormatted,
				currencyTag: c.himarket_price_hkd ? 'HKD' : '',
				fallbackUseStatus: true,
				fallbackTitle:
					status === 'unavailable' ? 'Out of stock on HiMarket' : 'Not searched on HiMarket'
			});
		}

		if (showHareruya) {
			const status = getStockStatus(c.hareruya_stock);
			const nativeFormatted = c.hareruya_price_jpy ? formatJpyPrice(c.hareruya_price_jpy) : '';
			cells.push({
				key: 'hareruya',
				label: 'Hareruya',
				isBest: isBestVendor('hareruya'),
				url: sanitizeExternalUrl(c.hareruya_url),
				status,
				showPrice:
					status === 'available' &&
					c.hareruya_low_price !== null &&
					c.hareruya_low_price !== undefined,
				priceCents: c.hareruya_low_price,
				condition: c.hareruya_condition,
				conditionClass: c.hareruya_condition
					? getNormalizedConditionClass(c.hareruya_condition)
					: '',
				nativeTitle: nativeFormatted,
				currencyTag: c.hareruya_price_jpy ? 'JPY' : '',
				fallbackUseStatus: true,
				fallbackTitle:
					status === 'unavailable' ? 'Out of stock on Hareruya' : 'Not searched on Hareruya'
			});
		}

		if (showRuten) {
			const status = getStockStatus(c.ruten_stock);
			const nativeFormatted = c.ruten_price_twd ? formatTwdPrice(c.ruten_price_twd) : '';
			cells.push({
				key: 'ruten',
				label: 'Ruten',
				isBest: isBestVendor('ruten'),
				unsupportedDash: !['zht', 'en'].includes((c.language || '').toLowerCase()),
				unsupportedTitle: 'Ruten only checks Traditional Chinese (ZHT) and English (EN) cards',
				url: sanitizeExternalUrl(c.ruten_url),
				status,
				showPrice:
					status === 'available' && c.ruten_low_price !== null && c.ruten_low_price !== undefined,
				priceCents: c.ruten_low_price,
				condition: c.ruten_condition,
				conditionClass: c.ruten_condition ? getNormalizedConditionClass(c.ruten_condition) : '',
				nativeTitle: nativeFormatted,
				currencyTag: c.ruten_price_twd ? 'TWD' : '',
				fallbackUseStatus: true,
				fallbackTitle: status === 'unavailable' ? 'Out of stock on Ruten' : 'Not searched on Ruten'
			});
		}

		return cells;
	}

	$: vendorCells = buildVendorCells(
		card,
		lowestOffer,
		setCodeToNameMap,
		showCardTrader,
		showTCGPlayer,
		showEbay,
		showManapool,
		showCardkingdom,
		showHimarket,
		showHareruya,
		showRuten,
		showCardmarket
	);
</script>

{#each vendorCells as v (v.key)}
	<td data-label={v.label} class="vendor-stock-cell col-vendor" class:is-best-price={v.isBest}>
		{#if v.unsupportedDash}
			<div class="stock-indicator">
				<span class="unsupported-lang-dash" title={v.unsupportedTitle}>—</span>
			</div>
		{:else if v.url}
			<a href={v.url} target="_blank" rel="noopener noreferrer" class="vendor-link">
				<div class="stock-indicator" class:best-price={v.isBest}>
					<i class="{getStockIcon(v.status)} {getStockColor(v.status)}"></i>
					{#if v.showPrice}
						<span class="price-text" title={v.nativeTitle || undefined}>
							<span class="price-value">{formatPrice(v.priceCents)}</span>
							{#if v.condition || v.currencyTag}
								<span class="price-meta">
									{#if v.condition}
										<span
											class="condition-bubble cond-{v.conditionClass}"
											title="Condition: {v.condition}{v.nativeTitle ? ` (${v.nativeTitle})` : ''}"
										>
											{v.condition}
										</span>
									{/if}
									{#if v.currencyTag}
										<span class="currency-tag">{v.currencyTag}</span>
									{/if}
								</span>
							{/if}
						</span>
					{/if}
				</div>
			</a>
		{:else if v.fallbackUseStatus}
			<div class="stock-indicator {v.fallbackContainerClass || ''}">
				<i
					class="{getStockIcon(v.status)} {getStockColor(v.status)}"
					title={v.fallbackTitle || undefined}
				></i>
			</div>
		{:else}
			<div class="stock-indicator">
				<i class="fa-solid fa-circle-question text-muted" title={v.missingTitle}></i>
			</div>
		{/if}
	</td>
{/each}

<style>
	.col-vendor {
		width: 82px;
		min-width: 72px;
	}

	.vendor-stock-cell {
		text-align: center;
		vertical-align: middle;
		padding: 0.5rem 0.25rem;
	}

	.stock-indicator {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.16rem;
		min-width: 0;
		max-width: 100%;
		box-sizing: border-box;
	}

	.stock-indicator i {
		font-size: 0.96rem;
		transition: transform var(--transition-fast);
		line-height: 1;
	}

	.vendor-link {
		color: inherit;
		text-decoration: none;
		display: inline-block;
	}

	.vendor-link:hover .stock-indicator i {
		transform: scale(1.1);
	}

	.stock-indicator.best-price {
		background: var(--color-success-bg);
		border: 1px solid var(--color-success-border);
		border-radius: var(--radius-xs);
		padding: 0.2rem 0.4rem;
	}

	.stock-indicator.best-price .price-text {
		color: var(--color-success);
		font-weight: 600;
	}

	.price-text {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.14rem;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.75rem;
		color: var(--color-text-secondary);
		line-height: 1.15;
		font-weight: 500;
		white-space: nowrap;
	}

	.price-value {
		line-height: 1.15;
	}

	.price-meta {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.18rem;
		line-height: 1;
	}

	.currency-tag {
		font-family: var(--font-mono);
		font-size: 0.58rem;
		font-weight: 600;
		color: var(--color-text-muted);
		padding: 0.04rem 0.22rem;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: 3px;
		letter-spacing: 0.03em;
		display: inline-block;
		vertical-align: middle;
		line-height: 1.1;
	}

	.unsupported-lang-dash {
		font-family: var(--font-mono);
		font-size: 0.85rem;
		font-weight: 500;
		color: var(--color-text-muted);
		opacity: 0.45;
		cursor: help;
		user-select: none;
	}

	.text-muted {
		color: var(--color-text-muted);
	}

	@media (max-width: 768px) {
		td.vendor-stock-cell {
			grid-column: span 3;
			width: 100%;
			max-width: none;
			min-width: 0;
			background: var(--color-bg-secondary);
			border: 1px solid var(--color-border);
			border-radius: var(--radius-md);
			padding: 0.42rem 0.55rem;
			display: flex;
			flex-direction: column;
			align-items: stretch;
			justify-content: flex-start;
			gap: 0.25rem;
			box-sizing: border-box;
			transition: all var(--transition-fast);
		}

		/* Collapse out-of-stock vendor tiles on mobile so cards stay scannable */
		td.vendor-stock-cell:not(:has(.text-success)) {
			display: none;
		}

		td.vendor-stock-cell.is-best-price,
		td.vendor-stock-cell:has(.best-price) {
			border-color: var(--color-success);
			background: var(--color-success-bg);
		}

		td.vendor-stock-cell.is-best-price::before,
		td.vendor-stock-cell:has(.best-price)::before {
			color: var(--color-success);
		}

		td.vendor-stock-cell.is-best-price .price-text,
		td.vendor-stock-cell:has(.best-price) .price-text {
			color: var(--color-success);
			font-weight: 700;
		}

		td.vendor-stock-cell .stock-indicator.best-price {
			background: transparent;
			border: none;
			box-shadow: none;
			padding: 0;
			border-radius: 0;
			width: 100%;
		}

		td.vendor-stock-cell::before {
			content: attr(data-label);
			font-weight: 700;
			color: var(--color-text-secondary);
			display: block;
			font-size: 0.68rem;
			text-transform: uppercase;
			letter-spacing: 0.04em;
			text-align: left;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			line-height: 1.2;
		}

		td.vendor-stock-cell .vendor-link {
			display: flex;
			align-items: center;
			min-width: 0;
			width: 100%;
			justify-content: flex-start;
		}

		td.vendor-stock-cell .stock-indicator {
			display: flex;
			align-items: center;
			gap: 0.35rem;
			min-width: 0;
			width: 100%;
			flex-wrap: wrap;
			justify-content: flex-start;
		}

		td.vendor-stock-cell .stock-indicator i {
			display: inline-block;
			font-size: 0.95rem;
			margin-bottom: 0;
			flex-shrink: 0;
		}

		td.vendor-stock-cell .price-text {
			display: inline-flex;
			flex-direction: row;
			align-items: center;
			gap: 0.25rem;
			font-size: 0.8rem;
			font-weight: 700;
			white-space: nowrap;
			min-width: 0;
			flex-wrap: wrap;
		}

		td.vendor-stock-cell .price-meta {
			gap: 0.22rem;
		}

		td.vendor-stock-cell .currency-tag {
			font-size: 0.62rem;
			padding: 0.04rem 0.22rem;
			margin-left: 0.1rem;
		}

		td.vendor-stock-cell .condition-bubble {
			font-size: 0.62rem;
			padding: 0.06rem 0.3rem;
			margin-left: 0.1rem;
		}
	}
</style>
