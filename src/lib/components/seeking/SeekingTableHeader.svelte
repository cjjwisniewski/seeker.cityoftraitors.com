<script>
	import { formatExactTimestamp, formatRelativeTime } from '$lib/utils/seekingUtils.js';

	export let sortKey = 'name';
	export let sortDirection = 'asc';
	export let sortBy;
	export let isCondensed = false;
	export let isHeaderPinned = false;
	export let lastChecked = {};
	export let nowTick = Date.now();
	export let showCardTrader = true;
	export let showTCGPlayer = true;
	export let showManapool = true;
	export let showCardkingdom = true;
	export let showCardmarket = true;
	export let showEbay = true;
	export let showHimarket = true;
	export let showHareruya = true;
	export let showRuten = true;

	const VENDOR_HEADER_DEFS = [
		{
			key: 'cardtrader',
			sortField: 'cardtrader_low_price',
			label: 'CardTrader',
			fallbackTitle: 'CardTrader stock & lowest price'
		},
		{
			key: 'tcgplayer',
			sortField: 'tcgplayer_low_price',
			label: 'TCGplayer',
			fallbackTitle: 'TCGplayer stock & lowest price'
		},
		{
			key: 'manapool',
			sortField: 'manapool_low_price',
			label: 'Mana Pool',
			fallbackTitle: 'Mana Pool stock & lowest price'
		},
		{
			key: 'cardkingdom',
			sortField: 'cardkingdom_low_price',
			label: 'Card Kingdom',
			fallbackTitle: 'Card Kingdom stock & lowest price'
		},
		{
			key: 'cardmarket',
			sortField: 'cardmarket_low_price',
			label: 'Cardmarket',
			fallbackTitle: 'Cardmarket stock & lowest price'
		},
		{
			key: 'ebay',
			sortField: 'ebay_low_price',
			label: 'eBay',
			fallbackTitle: 'eBay stock & lowest price'
		},
		{
			key: 'himarket',
			sortField: 'himarket_low_price',
			label: 'HiMarket',
			fallbackTitle: 'HiMarket stock & lowest price'
		},
		{
			key: 'hareruya',
			sortField: 'hareruya_low_price',
			label: 'Hareruya',
			fallbackTitle: 'Hareruya stock & lowest price'
		},
		{
			key: 'ruten',
			sortField: 'ruten_low_price',
			label: 'Ruten',
			fallbackTitle: 'Ruten stock & lowest price (ZHT & EN only)'
		}
	];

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

	$: visibleVendorHeaders = VENDOR_HEADER_DEFS.filter((v) => visibleMap[v.key]);
</script>

<thead class:is-pinned={isHeaderPinned}>
	<tr>
		<th
			class="col-card"
			tabindex="0"
			aria-sort={sortKey === 'name'
				? sortDirection === 'asc'
					? 'ascending'
					: 'descending'
				: 'none'}
			on:click={() => sortBy('name')}
			on:keydown={(e) =>
				(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), sortBy('name'))}
			class:active={sortKey === 'name'}
		>
			<span class="th-header-wrap">
				Card
				{#if sortKey === 'name'}
					<i class="sort-icon fa-solid {sortDirection === 'asc' ? 'fa-sort-up' : 'fa-sort-down'}"
					></i>
				{/if}
			</span>
		</th>
		<th
			class="col-set"
			tabindex="0"
			aria-sort={sortKey === 'set_code'
				? sortDirection === 'asc'
					? 'ascending'
					: 'descending'
				: 'none'}
			on:click={() => sortBy('set_code')}
			on:keydown={(e) =>
				(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), sortBy('set_code'))}
			class:active={sortKey === 'set_code'}
			title="Set"
		>
			<span class="th-header-wrap">
				Set
				{#if sortKey === 'set_code'}
					<i class="sort-icon fa-solid {sortDirection === 'asc' ? 'fa-sort-up' : 'fa-sort-down'}"
					></i>
				{/if}
			</span>
		</th>
		<th
			class="col-lang"
			tabindex="0"
			aria-sort={sortKey === 'language'
				? sortDirection === 'asc'
					? 'ascending'
					: 'descending'
				: 'none'}
			on:click={() => sortBy('language')}
			on:keydown={(e) =>
				(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), sortBy('language'))}
			class:active={sortKey === 'language'}
			title="Language"
		>
			<span class="th-header-wrap">
				Lang
				{#if sortKey === 'language'}
					<i class="sort-icon fa-solid {sortDirection === 'asc' ? 'fa-sort-up' : 'fa-sort-down'}"
					></i>
				{/if}
			</span>
		</th>
		<th
			class="col-finish"
			tabindex="0"
			aria-sort={sortKey === 'finish'
				? sortDirection === 'asc'
					? 'ascending'
					: 'descending'
				: 'none'}
			on:click={() => sortBy('finish')}
			on:keydown={(e) =>
				(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), sortBy('finish'))}
			class:active={sortKey === 'finish'}
			title="Finish"
		>
			<span class="th-header-wrap">
				Finish
				{#if sortKey === 'finish'}
					<i class="sort-icon fa-solid {sortDirection === 'asc' ? 'fa-sort-up' : 'fa-sort-down'}"
					></i>
				{/if}
			</span>
		</th>
		{#if isCondensed}
			<th
				class="th-vendor col-vendor col-best-price"
				tabindex="0"
				aria-sort={sortKey === 'best_price'
					? sortDirection === 'asc'
						? 'ascending'
						: 'descending'
					: 'none'}
				on:click={() => sortBy('best_price')}
				on:keydown={(e) =>
					(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), sortBy('best_price'))}
				class:active={sortKey === 'best_price'}
				title="Sort by lowest price available across all enabled stores"
			>
				<div class="th-vendor-wrap">
					<span class="th-vendor-title">
						Best Price
						{#if sortKey === 'best_price'}
							<i
								class="sort-icon fa-solid {sortDirection === 'asc' ? 'fa-sort-up' : 'fa-sort-down'}"
							></i>
						{/if}
					</span>
				</div>
			</th>
		{:else}
			{#each visibleVendorHeaders as vh (vh.key)}
				{@const checkedTs = lastChecked[vh.key]}
				{@const relTime = formatRelativeTime(checkedTs, nowTick)}
				<th
					class="th-vendor col-vendor"
					tabindex="0"
					aria-sort={sortKey === vh.sortField
						? sortDirection === 'asc'
							? 'ascending'
							: 'descending'
						: 'none'}
					on:click={() => sortBy(vh.sortField)}
					on:keydown={(e) =>
						(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), sortBy(vh.sortField))}
					class:active={sortKey === vh.sortField}
					title={checkedTs
						? `${vh.label} last checked: ${formatExactTimestamp(checkedTs)}`
						: vh.fallbackTitle}
				>
					<div class="th-vendor-wrap">
						<span class="th-vendor-title">
							{vh.label}
							{#if sortKey === vh.sortField}
								<i
									class="sort-icon fa-solid {sortDirection === 'asc'
										? 'fa-sort-up'
										: 'fa-sort-down'}"
								></i>
							{/if}
						</span>
						{#if relTime}
							<span class="th-last-checked">
								<i class="fa-regular fa-clock"></i>
								{relTime}
							</span>
						{/if}
					</div>
				</th>
			{/each}
		{/if}
		<th class="actions-header col-actions non-sortable-th"></th>
	</tr>
</thead>

<style>
	thead tr:first-child th:first-child {
		border-top-left-radius: 7px;
	}

	thead tr:first-child th:last-child {
		border-top-right-radius: 7px;
	}

	thead.is-pinned tr:first-child th:first-child,
	thead.is-pinned tr:first-child th:last-child {
		border-top-left-radius: 0;
		border-top-right-radius: 0;
	}

	.col-card {
		width: 21%;
		min-width: 235px;
		text-align: left;
	}

	:global(table.is-condensed) .col-card {
		width: 44%;
	}

	.col-set {
		width: 46px;
		min-width: 44px;
		max-width: 50px;
		text-align: center;
		padding: 0.6rem 0.2rem;
	}

	.col-lang {
		width: 52px;
		min-width: 50px;
		max-width: 58px;
		text-align: center;
		padding: 0.6rem 0.2rem;
	}

	.col-finish {
		width: 76px;
		min-width: 72px;
		max-width: 82px;
		text-align: center;
		padding: 0.6rem 0.2rem;
	}

	.col-vendor {
		min-width: 94px;
		text-align: center;
		padding: 0.55rem 0.25rem;
	}

	.col-vendor.col-best-price {
		min-width: 170px;
		max-width: 250px;
	}

	.col-actions {
		width: 44px;
		min-width: 42px;
		max-width: 48px;
		text-align: center;
		padding: 0.6rem 0.2rem;
	}

	@media (min-width: 769px) {
		thead th {
			position: sticky;
			top: var(--nav-height, 64px);
			z-index: 60;
			box-shadow: var(--shadow-sm);
		}

		th.th-vendor {
			font-size: 0.64rem;
			letter-spacing: 0.015em;
			padding: 0.55rem 0.15rem;
		}

		th.col-card {
			position: sticky;
			top: var(--nav-height, 64px);
			left: 0;
			z-index: 70;
			background: var(--color-bg-secondary);
		}

		th.col-card.active,
		th.col-card:hover {
			background-color: var(--color-bg-hover);
		}

		th.col-card::after {
			content: '';
			position: absolute;
			top: 0;
			right: 0;
			bottom: 0;
			width: 1px;
			background: var(--color-border);
			pointer-events: none;
		}
	}

	th {
		padding: 0.6rem 0.4rem;
		border-bottom: 1px solid var(--color-border);
		transition: background-color var(--transition-fast);
		background: var(--color-bg-secondary);
		font-family: var(--font-mono);
		font-weight: 600;
		color: var(--color-text-secondary);
		text-align: center;
		cursor: pointer;
		position: relative;
		user-select: none;
		white-space: nowrap;
		text-transform: uppercase;
		font-size: 0.7rem;
		letter-spacing: 0.06em;
	}

	th.non-sortable-th {
		cursor: default;
	}

	th.active {
		color: var(--color-primary);
		background-color: var(--color-bg-hover);
	}

	th:not([class*='disabled-column']):not(.non-sortable-th):hover {
		background-color: var(--color-bg-hover);
	}

	.th-header-wrap {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
	}

	.sort-icon {
		font-size: 0.72rem;
		color: var(--color-primary);
		display: inline-block;
		vertical-align: middle;
	}

	.actions-header {
		width: 44px;
	}

	.th-vendor-wrap {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 0.12rem;
		line-height: 1.15;
	}

	.th-vendor-title {
		display: inline-flex;
		align-items: center;
		gap: 0.16rem;
	}

	.th-last-checked {
		display: inline-flex;
		align-items: center;
		gap: 0.22rem;
		font-size: 0.66rem;
		font-weight: 500;
		color: var(--color-text-secondary);
		opacity: 0.85;
		text-transform: none;
		letter-spacing: 0;
	}

	@media (max-width: 768px) {
		thead {
			display: none;
		}
	}
</style>
