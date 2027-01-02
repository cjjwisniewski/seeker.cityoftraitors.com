<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { formatEurPrice, formatHkdPrice, formatJpyPrice } from '$lib/stores/exchangeRate';
	import {
		formatCatalogUsd,
		getCatalogHistoricalBadge,
		getCatalogItemKey,
		getCatalogLightboxUri,
		getCatalogThumbUri,
		getEffectiveLowestOffer,
		getFilteredOfferEntries,
		type CatalogConditionFilter,
		type CatalogItem,
		type CatalogMarketplaceFilter,
		type CatalogOffer,
		type CatalogSortKey
	} from '$lib/utils/catalogFilters';
	import { formatVendorDisplayName } from '$lib/utils/marketplaces';
	import { getSetIconUrl, handleSetIconError } from '$lib/utils/setIcons';

	export let items: CatalogItem[] = [];
	export let sortBy: CatalogSortKey = 'new_first';
	export let marketplaceFilter: CatalogMarketplaceFilter = 'all';
	export let conditionFilter: CatalogConditionFilter = 'ANY';
	export let seekingKeys: Set<string> = new Set();
	export let addingKey: string | null = null;
	export let failedImageKeys: Set<string> = new Set();
	export let onToggleColumnSort: (column: 'name' | 'set' | 'offers' | 'price') => void = () => {};
	export let onPreviewImage: (uri: string) => void = () => {};
	export let onImageError: (key: string) => void = () => {};
	export let onSeek: (item: CatalogItem) => void = () => {};
	export let onOpenHistory: (item: CatalogItem) => void = () => {};

	function filteredOffers(item: CatalogItem): Array<[string, CatalogOffer]> {
		return getFilteredOfferEntries(item, {
			marketplace: marketplaceFilter,
			minCondition: conditionFilter
		});
	}

	function formatOfferSub(offer: CatalogOffer): string {
		const parts: string[] = [];
		if (offer.price_hkd) parts.push(formatHkdPrice(offer.price_hkd));
		else if (offer.price_jpy) parts.push(formatJpyPrice(offer.price_jpy));
		else if (offer.price_eur) parts.push(formatEurPrice(offer.price_eur));
		if (offer.qty && offer.qty > 0) parts.push(`Qty ${offer.qty}`);
		if (offer.preorder) parts.push('Preorder');
		return parts.join(' · ');
	}

	function safeHttpsUrl(url: string | null | undefined): string | null {
		if (!url) return null;
		const trimmed = String(url).trim();
		return trimmed.startsWith('https://') ? trimmed : null;
	}

	function conditionClass(cond: string | undefined): string {
		const c = String(cond || '').toLowerCase();
		if (c === 'nm' || c === 'm') return 'cond-nm';
		if (c === 'sp' || c === 'lp' || c === 'ex') return 'cond-sp';
		if (c === 'mp' || c === 'vg') return 'cond-mp';
		if (c === 'hp' || c === 'g' || c === 'po' || c === 'dmg') return 'cond-hp';
		return '';
	}

	function columnAriaSort(
		column: 'name' | 'set' | 'offers' | 'price',
		active: CatalogSortKey
	): 'ascending' | 'descending' | 'none' {
		if (column === 'name') {
			if (active === 'name_asc') return 'ascending';
			if (active === 'name_desc') return 'descending';
		} else if (column === 'set') {
			if (active === 'set_asc') return 'ascending';
			if (active === 'set_desc') return 'descending';
		} else if (column === 'offers') {
			if (active === 'offers_asc') return 'ascending';
			if (active === 'offers_desc') return 'descending';
		} else {
			if (active === 'price_asc') return 'ascending';
			if (active === 'price_desc') return 'descending';
		}
		return 'none';
	}
</script>

<div class="catalog-table-wrap">
	<table class="catalog-table">
		<thead>
			<tr>
				<th class="col-card" aria-sort={columnAriaSort('name', sortBy)}>
					<button
						type="button"
						class="sort-th-btn"
						class:active={sortBy === 'name_asc' || sortBy === 'name_desc'}
						on:click={() => onToggleColumnSort('name')}
					>
						<span>Card</span>
						<Icon name={sortBy === 'name_desc' ? 'chevron-down' : 'chevron-up'} />
					</button>
				</th>
				<th class="col-set" aria-sort={columnAriaSort('set', sortBy)}>
					<button
						type="button"
						class="sort-th-btn"
						class:active={sortBy === 'set_asc' || sortBy === 'set_desc'}
						on:click={() => onToggleColumnSort('set')}
					>
						<span>Set / Print</span>
						<Icon name={sortBy === 'set_desc' ? 'chevron-down' : 'chevron-up'} />
					</button>
				</th>
				<th class="col-offer" aria-sort={columnAriaSort('offers', sortBy)}>
					<button
						type="button"
						class="sort-th-btn"
						class:active={sortBy === 'offers_asc' || sortBy === 'offers_desc'}
						on:click={() => onToggleColumnSort('offers')}
					>
						<span>Storefront Offers</span>
						<Icon name={sortBy === 'offers_asc' ? 'chevron-up' : 'chevron-down'} />
					</button>
				</th>
				<th class="col-low" aria-sort={columnAriaSort('price', sortBy)}>
					<button
						type="button"
						class="sort-th-btn"
						class:active={sortBy === 'price_asc' || sortBy === 'price_desc'}
						on:click={() => onToggleColumnSort('price')}
					>
						<span>Lowest</span>
						<Icon name={sortBy === 'price_desc' ? 'chevron-down' : 'chevron-up'} />
					</button>
				</th>
				<th class="col-action"><span class="sr-only">Action</span></th>
			</tr>
		</thead>
		<tbody>
			{#each items as item (getCatalogItemKey(item))}
				{@const key = getCatalogItemKey(item)}
				{@const isSeeking = seekingKeys.has(key)}
				{@const isAdding = addingKey === key}
				{@const offerEntries = filteredOffers(item)}
				{@const effLow = getEffectiveLowestOffer(item, {
					marketplace: marketplaceFilter,
					minCondition: conditionFilter
				})}
				{@const histBadge = getCatalogHistoricalBadge(item, effLow, conditionFilter)}
				{@const setLabel = `${item.set_code.toUpperCase()} #${item.collector_number}`}
				{@const lowLabel = formatCatalogUsd(effLow.price_cents)}
				{@const bestCondCls = conditionClass(effLow.condition)}
				{@const thumbUri = failedImageKeys.has(key) ? null : getCatalogThumbUri(item)}
				{@const lightboxUri = getCatalogLightboxUri(item)}
				<tr>
					<td class="col-card">
						<div class="card-cell">
							{#if thumbUri}
								<button
									type="button"
									class="thumb-btn"
									aria-label={`Preview ${item.name}`}
									on:click={() => onPreviewImage(lightboxUri || thumbUri)}
								>
									<img
										src={thumbUri}
										alt={item.name}
										class="card-thumb"
										loading="lazy"
										decoding="async"
										on:error={() => onImageError(key)}
									/>
								</button>
							{:else}
								<div class="card-thumb-placeholder" aria-hidden="true">
									<Icon name="layers" />
								</div>
							{/if}
							<div class="card-info">
								<div class="card-name-row">
									<span class="card-name">{item.name}</span>
									{#if item.is_new}
										<span class="new-pill">NEW</span>
									{/if}
								</div>
								<div class="card-badges">
									<span class="meta-pill">{item.language.toUpperCase()}</span>
									<span
										class="foil-pill"
										class:nonfoil={item.finish === 'nonfoil'}
										class:etched={item.finish === 'etched'}
									>
										{item.finish}
									</span>
								</div>
							</div>
						</div>
					</td>
					<td class="col-set">
						<div class="set-cell">
							<img
								src={getSetIconUrl(item.set_code)}
								alt=""
								class="set-icon"
								loading="lazy"
								decoding="async"
								on:error={handleSetIconError}
							/>
							<div class="set-text">
								<span class="set-code">{setLabel}</span>
								<span class="set-edition">{item.edition}</span>
							</div>
						</div>
					</td>
					<td class="col-offer">
						{#if offerEntries.length > 0}
							<div class="offer-stack">
								{#each offerEntries as [mp, offer] (mp)}
									{@const offerUrl = safeHttpsUrl(offer.url)}
									{@const offerCondCls = conditionClass(offer.condition)}
									{@const offerPrice = formatCatalogUsd(offer.price_cents)}
									{@const offerSub = formatOfferSub(offer)}
									<div class="offer-cell">
										<div class="offer-price-row">
											<span class="offer-vendor">{formatVendorDisplayName(mp)}</span>
											{#if offerUrl}
												<a
													href={offerUrl}
													target="_blank"
													rel="noopener noreferrer"
													class="offer-link tabular-nums">{offerPrice}</a
												>
											{:else}
												<span class="tabular-nums">{offerPrice}</span>
											{/if}
											<span class="condition-bubble {offerCondCls}">{offer.condition}</span>
										</div>
										{#if offerSub}
											<span class="offer-sub tabular-nums">{offerSub}</span>
										{/if}
									</div>
								{/each}
							</div>
						{:else}
							<span class="muted-dash">—</span>
						{/if}
					</td>
					<td class="col-low">
						<div class="low-cell">
							<div class="offer-price-row">
								<strong class="tabular-nums">{lowLabel}</strong>
								<span class="condition-bubble {bestCondCls}">{effLow.condition}</span>
								{#if !histBadge}
									<button
										type="button"
										class="hist-icon-btn"
										title={`View price history for ${item.name}`}
										aria-label={`View price history for ${item.name}`}
										on:click={() => onOpenHistory(item)}
									>
										<Icon name="line-chart" />
									</button>
								{/if}
							</div>
							{#if histBadge}
								<button
									type="button"
									class="hist-badge hist-{histBadge.type}"
									title={histBadge.title}
									on:click={() => onOpenHistory(item)}
								>
									{histBadge.label}
								</button>
							{/if}
						</div>
					</td>
					<td class="col-action">
						{#if isSeeking}
							<span
								class="seeking-badge"
								title="Already on your seeking list"
								aria-label={`Seeking ${item.name}`}
							>
								<Icon name="check" />
							</span>
						{:else}
							<button
								type="button"
								class="seek-btn"
								title={`Add ${item.name} to seeking list`}
								aria-label={isAdding ? `Adding ${item.name}` : `Seek ${item.name}`}
								disabled={isAdding || (addingKey !== null && !isAdding)}
								on:click={() => onSeek(item)}
							>
								<Icon name={isAdding ? 'loader' : 'plus'} />
							</button>
						{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
</div>

<style>
	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.catalog-table-wrap {
		overflow-x: auto;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
	}

	.catalog-table {
		width: 100%;
		border-collapse: collapse;
		min-width: 760px;
	}

	.catalog-table th {
		text-align: left;
		padding: 0.65rem 0.85rem;
		font-family: var(--font-mono);
		font-size: 0.72rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
		background: var(--color-bg-secondary);
		border-bottom: 1px solid var(--color-border);
		white-space: nowrap;
	}

	.sort-th-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.28rem;
		padding: 0;
		margin: 0;
		border: none;
		background: none;
		font: inherit;
		letter-spacing: inherit;
		text-transform: inherit;
		color: inherit;
		cursor: pointer;
		transition: color var(--transition-fast);
	}

	.sort-th-btn:hover,
	.sort-th-btn.active {
		color: var(--color-text-primary);
	}

	.sort-th-btn :global(.cot-icon) {
		width: 13px;
		height: 13px;
		opacity: 0.25;
	}

	.sort-th-btn:hover :global(.cot-icon) {
		opacity: 0.65;
	}

	.sort-th-btn.active :global(.cot-icon) {
		opacity: 1;
	}

	.catalog-table td {
		padding: 0.62rem 0.85rem;
		border-bottom: 1px solid var(--color-border-light);
		vertical-align: middle;
		font-size: 0.88rem;
	}

	.catalog-table tbody tr:last-child td {
		border-bottom: none;
	}

	.catalog-table tbody tr:hover {
		background: var(--color-bg-hover);
	}

	.card-cell {
		display: flex;
		align-items: center;
		gap: 0.7rem;
	}

	.thumb-btn {
		padding: 0;
		border: none;
		background: none;
		cursor: zoom-in;
		border-radius: var(--radius-xs);
		flex-shrink: 0;
		display: inline-flex;
	}

	.card-thumb,
	.card-thumb-placeholder {
		width: 38px;
		height: 53px;
		border-radius: var(--radius-xs);
		object-fit: cover;
		flex-shrink: 0;
		border: 1px solid var(--color-border);
	}

	.card-thumb-placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-bg-secondary);
		color: var(--color-text-muted);
		font-size: 0.95rem;
	}

	.card-info {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	.card-name-row {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		flex-wrap: wrap;
	}

	.card-name {
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.new-pill {
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 700;
		letter-spacing: 0.04em;
		padding: 0.08rem 0.34rem;
		border-radius: var(--radius-xs);
		background: var(--color-success-bg);
		color: var(--color-success);
		border: 1px solid var(--color-success-border);
	}

	.card-badges {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		flex-wrap: wrap;
	}

	.set-cell {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.set-text {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}

	.set-code {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.set-edition {
		font-size: 0.76rem;
		color: var(--color-text-muted);
	}

	.offer-stack {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.offer-vendor {
		font-size: 0.72rem;
		font-weight: 600;
		color: var(--color-text-secondary);
		min-width: 5.5rem;
	}

	.offer-cell {
		display: flex;
		flex-direction: column;
		gap: 0.18rem;
	}

	.offer-price-row {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		white-space: nowrap;
	}

	.low-cell {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.28rem;
	}

	.hist-badge {
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.08rem 0.38rem;
		line-height: 1.25;
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		border: 1px solid var(--color-border);
		cursor: pointer;
		white-space: nowrap;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.hist-badge.hist-breakthrough {
		background: var(--color-error-bg);
		border-color: var(--color-error-border);
		color: var(--color-error);
	}

	.hist-badge.hist-breakthrough:hover {
		border-color: var(--color-error);
	}

	.hist-badge.hist-at-floor {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
		color: var(--color-success);
	}

	.hist-badge.hist-at-floor:hover {
		border-color: var(--color-success);
	}

	.hist-badge.hist-floor {
		color: var(--color-primary);
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
	}

	.hist-badge.hist-floor:hover {
		border-color: var(--color-primary);
	}

	.hist-icon-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0.14rem;
		border: 1px solid transparent;
		border-radius: var(--radius-xs);
		background: transparent;
		color: var(--color-text-muted);
		cursor: pointer;
		opacity: 0.65;
		transition:
			opacity var(--transition-fast),
			color var(--transition-fast),
			background-color var(--transition-fast);
	}

	.hist-icon-btn:hover {
		opacity: 1;
		color: var(--color-primary);
		background: var(--color-primary-alpha);
	}

	.hist-icon-btn :global(.cot-icon) {
		width: 13px;
		height: 13px;
	}

	.offer-link {
		color: var(--color-primary);
		font-weight: 600;
		text-decoration: none;
	}

	.offer-link:hover {
		text-decoration: underline;
	}

	.offer-sub {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		color: var(--color-text-muted);
	}

	.muted-dash {
		color: var(--color-text-muted);
	}

	.col-action {
		width: 48px;
		min-width: 48px;
		text-align: center;
		white-space: nowrap;
	}

	.seek-btn,
	.seeking-badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border-radius: var(--radius-sm);
		font-size: 0.85rem;
		box-sizing: border-box;
	}

	.seek-btn {
		background: var(--color-bg-secondary);
		color: var(--color-text-secondary);
		border: 1px solid var(--color-border);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.seek-btn:hover:not(:disabled) {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
		color: var(--color-primary);
	}

	.seek-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.seeking-badge {
		background: var(--color-success-bg);
		color: var(--color-success);
		border: 1px solid var(--color-success-border);
	}

	@media (max-width: 768px) {
		.catalog-table-wrap {
			background: transparent;
			border: none;
			border-radius: 0;
			overflow-x: visible;
		}

		.catalog-table {
			display: block;
			min-width: 0;
			width: 100%;
		}

		.catalog-table thead {
			display: none;
		}

		.catalog-table tbody {
			display: flex;
			flex-direction: column;
			gap: 0.7rem;
			width: 100%;
		}

		.catalog-table tbody tr {
			position: relative;
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0.5rem 0.65rem;
			padding: 0.75rem;
			background: var(--color-bg-elevated);
			border: 1px solid var(--color-border);
			border-radius: var(--radius-md);
			box-shadow: var(--shadow-sm);
		}

		.catalog-table tbody tr:hover {
			background: var(--color-bg-elevated);
		}

		.catalog-table tbody tr:last-child td {
			border-bottom: none;
		}

		.catalog-table td {
			padding: 0;
			border-bottom: none;
			min-width: 0;
		}

		.catalog-table td.col-card {
			grid-column: 1 / -1;
			padding-right: 2.5rem;
			padding-bottom: 0.55rem;
			border-bottom: 1px solid var(--color-border-light);
		}

		.catalog-table td.col-set {
			grid-column: 1;
			align-self: center;
		}

		.catalog-table td.col-low {
			grid-column: 2;
			align-self: center;
			justify-self: end;
		}

		.low-cell {
			align-items: flex-end;
		}

		.catalog-table td.col-offer {
			grid-column: 1 / -1;
			background: var(--color-bg-secondary);
			border: 1px solid var(--color-border);
			border-radius: var(--radius-sm);
			padding: 0.5rem 0.65rem;
		}

		.offer-vendor {
			min-width: 0;
			flex: 1;
		}

		.offer-price-row {
			gap: 0.4rem;
		}

		.catalog-table td.col-action {
			position: absolute;
			top: 0.75rem;
			right: 0.75rem;
			width: auto;
			min-width: 0;
			text-align: right;
		}
	}
</style>
