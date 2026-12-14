<script>
	import {
		MARKETPLACES,
		formatMarketplaceNativePrice,
		isLanguageSupportedByMarketplace
	} from '$lib/utils/marketplaces';
	import {
		formatPrice,
		getMarketplaceUrl,
		getStockIcon,
		getStockColor,
		getStockStatus,
		getNormalizedConditionClass
	} from '$lib/utils/seekingUtils.js';
	import Icon from '$lib/components/Icon.svelte';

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

	function buildVendorCells(c, visibleMap) {
		const cells = [];
		for (const m of MARKETPLACES) {
			if (!visibleMap[m.key]) continue;
			const status = getStockStatus(c[m.stockField]);
			const priceCents = c[m.priceField];
			const condition = c[m.conditionField];
			const nativeFormatted = formatMarketplaceNativePrice(m, c);
			const unsupportedDash = !isLanguageSupportedByMarketplace(m, c.language);

			cells.push({
				key: m.key,
				label: m.label,
				isBest: isBestVendor(m.key),
				unsupportedDash,
				unsupportedTitle: m.unsupportedLangTitle || '',
				url: getMarketplaceUrl(m, c, setCodeToNameMap, false) || '',
				status,
				showPrice: status === 'available' && priceCents > 0,
				priceCents,
				condition,
				conditionClass: condition ? getNormalizedConditionClass(condition) : '',
				nativeTitle: nativeFormatted,
				currencyTag: nativeFormatted && m.nativeCurrency ? m.nativeCurrency : '',
				missingIconOnly: Boolean(m.missingIconOnly),
				missingTitle: m.missingIconOnly ? `Card not found on ${m.label}` : '',
				fallbackUseStatus: Boolean(m.fallbackUseStatus),
				fallbackContainerClass: m.fallbackContainerUseStockColor ? getStockColor(status) : '',
				fallbackTitle:
					m.fallbackUseStatus && !m.fallbackContainerUseStockColor
						? status === 'unavailable'
							? `Out of stock on ${m.label}`
							: `Not searched on ${m.label}`
						: ''
			});
		}
		return cells;
	}

	$: visibleMap = {
		cardtrader: showCardTrader,
		tcgplayer: showTCGPlayer,
		manapool: showManapool,
		cardkingdom: showCardkingdom,
		cardmarket: showCardmarket,
		ebay: showEbay,
		himarket: showHimarket,
		hareruya: showHareruya,
		ruten: showRuten
	};

	$: vendorCells = buildVendorCells(card, visibleMap, lowestOffer, setCodeToNameMap);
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
					<Icon name={getStockIcon(v.status)} class={getStockColor(v.status)} />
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
				<Icon
					name={getStockIcon(v.status)}
					class={getStockColor(v.status)}
					title={v.fallbackTitle || undefined}
				/>
			</div>
		{:else}
			<div class="stock-indicator">
				<Icon name="help-circle" class="text-muted" title={v.missingTitle} />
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

	.stock-indicator :global(.cot-icon) {
		font-size: 1rem;
		transition: transform var(--transition-fast);
		line-height: 1;
	}

	.vendor-link {
		color: inherit;
		text-decoration: none;
		display: inline-block;
	}

	.vendor-link:hover .stock-indicator :global(.cot-icon) {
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
		border-radius: var(--radius-xs);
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

	.stock-indicator :global(.text-muted) {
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

		td.vendor-stock-cell .stock-indicator :global(.cot-icon) {
			display: inline-block;
			font-size: 1rem;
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
