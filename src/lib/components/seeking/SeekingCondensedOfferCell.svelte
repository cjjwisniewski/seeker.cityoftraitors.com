<script>
	import { createEventDispatcher } from 'svelte';
	import { formatPrice, sanitizeExternalUrl } from '$lib/utils/seekingUtils.js';
	import Icon from '$lib/components/Icon.svelte';

	const dispatch = createEventDispatcher();

	export let card;
	export let bestOffer = null;
	export let showOtherOffers = false;
	export let isDropUp = false;
	export let otherOffersTooltip = '';
</script>

<td data-label="Best Price" class="vendor-stock-cell col-vendor col-best-price">
	{#if bestOffer && bestOffer.inStock}
		<div class="best-offer-wrap">
			<div class="best-offer-row">
				{#if bestOffer.url}
					<a
						href={sanitizeExternalUrl(bestOffer.url) || undefined}
						target="_blank"
						rel="noopener noreferrer"
						class="vendor-link best-primary-link"
						title="Buy on {bestOffer.vendorDisplayName}"
					>
						<span class="best-price-badge">{bestOffer.priceFormatted}</span>
						<span class="best-vendor-pill">{bestOffer.vendorDisplayName}</span>
						{#if bestOffer.condition}
							<span
								class="condition-bubble cond-{bestOffer.conditionClass}"
								title="Condition: {bestOffer.condition}"
							>
								{bestOffer.condition}
							</span>
						{/if}
					</a>
				{:else}
					<div class="best-primary-link">
						<span class="best-price-badge">{bestOffer.priceFormatted}</span>
						<span class="best-vendor-pill">{bestOffer.vendorDisplayName}</span>
						{#if bestOffer.condition}
							<span
								class="condition-bubble cond-{bestOffer.conditionClass}"
								title="Condition: {bestOffer.condition}"
							>
								{bestOffer.condition}
							</span>
						{/if}
					</div>
				{/if}
				{#if bestOffer.otherOffersCount > 0}
					<button
						type="button"
						class="other-stores-chip"
						class:open={showOtherOffers}
						aria-expanded={showOtherOffers}
						aria-label="Show {bestOffer.otherOffersCount} other in-stock offer{bestOffer.otherOffersCount >
						1
							? 's'
							: ''}"
						title="Other in-stock stores: {otherOffersTooltip}"
						on:click|stopPropagation={() => dispatch('toggleOtherOffers')}
					>
						+{bestOffer.otherOffersCount}
					</button>
				{/if}
			</div>

			{#if showOtherOffers && bestOffer.otherOffers?.length}
				<!-- svelte-ignore a11y-click-events-have-key-events -->
				<!-- svelte-ignore a11y-no-static-element-interactions -->
				<div class="other-offers-popover" class:drop-up={isDropUp} on:click|stopPropagation>
					<div class="other-offers-header">
						<span>Other in-stock stores</span>
					</div>
					{#each bestOffer.otherOffers as alt (`${alt.vendor}-${alt.cents}`)}
						{@const safeAltUrl = sanitizeExternalUrl(alt.url, '')}
						{#if safeAltUrl}
							<a
								href={safeAltUrl}
								target="_blank"
								rel="noopener noreferrer"
								class="other-offer-item"
							>
								<span class="other-offer-store">{alt.displayName}</span>
								<span class="other-offer-meta">
									{#if alt.condition}
										<span class="condition-bubble cond-{alt.conditionClass}">{alt.condition}</span>
									{/if}
									<strong>{formatPrice(alt.cents)}</strong>
								</span>
							</a>
						{:else}
							<div class="other-offer-item">
								<span class="other-offer-store">{alt.displayName}</span>
								<span class="other-offer-meta">
									{#if alt.condition}
										<span class="condition-bubble cond-{alt.conditionClass}">{alt.condition}</span>
									{/if}
									<strong>{formatPrice(alt.cents)}</strong>
								</span>
							</div>
						{/if}
					{/each}
				</div>
			{/if}
		</div>
	{:else if card?.historical_pricing?.last_seen_cents}
		<div
			class="oos-compact"
			title="Out of stock. Last seen on {card.historical_pricing.last_seen_vendor ||
				'vendor'} at ${(card.historical_pricing.last_seen_cents / 100).toFixed(2)}"
		>
			<Icon name="x-circle" class="text-muted" />
			<span class="last-seen-text"
				>Last: ${(card.historical_pricing.last_seen_cents / 100).toFixed(2)}</span
			>
		</div>
	{:else}
		<div class="stock-indicator">
			<Icon name="x-circle" class="text-muted" title="Out of stock across all enabled stores" />
		</div>
	{/if}
</td>

<style>
	.col-best-price {
		min-width: 170px;
		width: auto;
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

	.vendor-link {
		color: inherit;
		text-decoration: none;
		display: inline-block;
	}

	.best-offer-wrap {
		position: relative;
		display: inline-flex;
		flex-direction: column;
		align-items: center;
	}

	.best-offer-row {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		padding: 0.22rem 0.48rem;
		background: var(--color-success-bg);
		border: 1px solid var(--color-success-border);
		border-radius: var(--radius-xs);
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.best-primary-link {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		text-decoration: none;
	}

	.best-offer-row:has(.best-primary-link:hover) {
		border-color: var(--color-success);
	}

	.best-price-badge {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-weight: 600;
		font-size: 0.82rem;
		color: var(--color-success);
		line-height: 1.1;
	}

	.best-vendor-pill {
		font-size: 0.72rem;
		font-weight: 600;
		color: var(--color-text-primary);
		line-height: 1.1;
	}

	.other-stores-chip {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.64rem;
		font-weight: 600;
		padding: 0.1rem 0.34rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		border: 1px solid var(--color-border);
		line-height: 1.1;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.other-stores-chip:hover,
	.other-stores-chip.open {
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border-color: var(--color-primary);
	}

	.other-offers-popover {
		position: absolute;
		top: calc(100% + 0.35rem);
		right: 0;
		min-width: 210px;
		max-width: 260px;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-lg);
		padding: 0.35rem;
		z-index: 90;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		text-align: left;
	}

	.other-offers-popover.drop-up {
		top: auto;
		bottom: calc(100% + 0.35rem);
	}

	.other-offers-header {
		font-family: var(--font-mono);
		font-size: 0.66rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
		padding: 0.2rem 0.45rem;
		border-bottom: 1px solid var(--color-border);
		margin-bottom: 0.1rem;
	}

	.other-offer-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.35rem 0.45rem;
		border-radius: var(--radius-xs);
		text-decoration: none;
		color: var(--color-text-primary);
		font-size: 0.78rem;
		transition: background var(--transition-fast);
	}

	a.other-offer-item:hover {
		background: var(--color-bg-hover);
	}

	.other-offer-store {
		font-weight: 600;
	}

	.other-offer-meta {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		color: var(--color-success);
	}

	.oos-compact {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		color: var(--color-text-muted);
		font-size: 0.74rem;
	}

	.oos-compact .last-seen-text {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.68rem;
		opacity: 0.85;
	}

	.stock-indicator :global(.text-muted),
	.oos-compact :global(.text-muted) {
		color: var(--color-text-muted);
	}

	@media (max-width: 768px) {
		td[data-label='Best Price'] {
			grid-column: 1 / -1;
			width: 100%;
			max-width: none;
			min-width: 0;
			background: var(--color-bg-secondary);
			border: 1px solid var(--color-border);
			border-radius: var(--radius-md);
			padding: 0.45rem 0.65rem;
			display: flex;
			flex-direction: column;
			align-items: stretch;
			justify-content: flex-start;
			gap: 0.25rem;
			box-sizing: border-box;
			transition: all var(--transition-fast);
		}

		td[data-label='Best Price']::before {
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

		td[data-label='Best Price'] .best-offer-wrap {
			width: 100%;
			align-items: flex-start;
		}

		td[data-label='Best Price'] .best-offer-row {
			justify-content: flex-start;
			background: transparent;
			border: none;
			padding: 0;
			flex-wrap: wrap;
		}

		td[data-label='Best Price'] .best-primary-link {
			width: auto;
			flex: 0 1 auto;
		}

		td[data-label='Best Price'] .other-offers-popover {
			position: static;
			width: 100%;
			max-width: none;
			min-width: 0;
			margin-top: 0.35rem;
			box-shadow: none;
		}

		td[data-label='Best Price'] .oos-compact {
			justify-content: flex-start;
		}
	}
</style>
