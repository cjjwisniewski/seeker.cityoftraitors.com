<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import { CATALOG_LANGUAGE_ORDER } from '$lib/utils/catalogApi';
	import type {
		CatalogConditionFilter,
		CatalogFinishFilter,
		CatalogLanguageSummary,
		CatalogMarketplaceFilter,
		CatalogSortKey
	} from '$lib/utils/catalogFilters';
	import { getLanguageName } from '$lib/utils/languageUtils';
	import { formatVendorDisplayName } from '$lib/utils/marketplaces';

	export let searchQuery = '';
	export let selectedLang = 'ja';
	export let summaryByCode: Map<string, CatalogLanguageSummary> = new Map();
	export let availableSources: string[] = [];
	export let marketplaceFilter: CatalogMarketplaceFilter = 'all';
	export let finishFilter: CatalogFinishFilter = 'all';
	export let conditionFilter: CatalogConditionFilter = 'ANY';
	export let newOnly = false;
	export let langNewCount = 0;
	export let atLowOnly = false;
	export let langAtLowCount = 0;
	export let sortBy: CatalogSortKey = 'new_first';
	export let activeFilters = false;
	export let onSelectLanguage: (lang: string) => void = () => {};
	export let onClearFilters: () => void = () => {};
</script>

<section class="catalog-toolbar" aria-label="Catalog filters and sort">
	<div class="search-wrap">
		<Icon name="search" class="search-icon" />
		<input
			type="search"
			bind:value={searchQuery}
			placeholder="Search card name, set code, or #..."
			aria-label="Search catalog listings"
			class="search-input"
		/>
		{#if searchQuery}
			<button
				type="button"
				class="clear-search-btn"
				aria-label="Clear search"
				on:click={() => (searchQuery = '')}
			>
				<Icon name="x" />
			</button>
		{/if}
	</div>

	<div class="toolbar-controls">
		<div class="select-wrapper lang-select-wrapper">
			<span class="custom-select lang-select-display" aria-hidden="true">
				{getLanguageName(selectedLang)}
			</span>
			<select
				class="custom-select lang-select-native"
				aria-label="Filter by language"
				value={selectedLang}
				on:change={(e) => onSelectLanguage(e.currentTarget.value)}
			>
				{#each CATALOG_LANGUAGE_ORDER as code (code)}
					{@const count = summaryByCode.get(code)?.total_items ?? 0}
					<option value={code}>
						{getLanguageName(code)} ({count.toLocaleString()})
					</option>
				{/each}
			</select>
			<Icon name="chevron-down" class="select-chevron" />
		</div>

		<div class="select-wrapper">
			<select
				class="custom-select"
				aria-label="Filter by storefront"
				bind:value={marketplaceFilter}
			>
				<option value="all">All Storefronts</option>
				{#each availableSources as src (src)}
					<option value={src}>{formatVendorDisplayName(src)}</option>
				{/each}
			</select>
			<Icon name="chevron-down" class="select-chevron" />
		</div>

		<div class="select-wrapper">
			<select class="custom-select" aria-label="Filter by finish" bind:value={finishFilter}>
				<option value="all">All Finishes</option>
				<option value="nonfoil">Nonfoil</option>
				<option value="foil">Foil</option>
				<option value="etched">Etched</option>
			</select>
			<Icon name="chevron-down" class="select-chevron" />
		</div>

		<div class="select-wrapper">
			<select
				class="custom-select"
				aria-label="Filter by minimum condition"
				bind:value={conditionFilter}
			>
				<option value="ANY">Any Condition</option>
				<option value="NM">NM Only</option>
				<option value="SP">SP+ or Better</option>
				<option value="MP">MP+ or Better</option>
				<option value="HP">HP+ or Better</option>
			</select>
			<Icon name="chevron-down" class="select-chevron" />
		</div>

		<button
			type="button"
			class="filter-toggle"
			class:active={newOnly}
			aria-pressed={newOnly}
			on:click={() => (newOnly = !newOnly)}
		>
			<Icon name="sparkles" />
			<span>New today</span>
			<span class="toggle-count tabular-nums">{langNewCount.toLocaleString()}</span>
		</button>

		<button
			type="button"
			class="filter-toggle filter-toggle-low"
			class:active={atLowOnly}
			aria-pressed={atLowOnly}
			on:click={() => (atLowOnly = !atLowOnly)}
		>
			<Icon name="trending-down" />
			<span>At Low</span>
			<span class="toggle-count tabular-nums">{langAtLowCount.toLocaleString()}</span>
		</button>

		<div class="select-wrapper sort-wrapper">
			<select class="custom-select" aria-label="Sort catalog listings" bind:value={sortBy}>
				<option value="new_first">Sort: New First</option>
				<option value="vs_floor_asc">Deals: Best vs. Floor</option>
				<option value="price_asc">Price: Low to High</option>
				<option value="price_desc">Price: High to Low</option>
				<option value="name_asc">Name: A to Z</option>
				<option value="name_desc">Name: Z to A</option>
				<option value="set_asc">Set &amp; Number (Asc)</option>
				<option value="set_desc">Set &amp; Number (Desc)</option>
				<option value="offers_desc">Most Storefront Offers</option>
				<option value="offers_asc">Fewest Storefront Offers</option>
			</select>
			<Icon name="chevron-down" class="select-chevron" />
		</div>

		{#if activeFilters}
			<button
				type="button"
				class="btn btn-secondary btn-sm toolbar-reset-btn"
				on:click={onClearFilters}
			>
				<Icon name="filter-x" />
				<span>Reset</span>
			</button>
		{/if}
	</div>
</section>

<style>
	.catalog-toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.65rem;
		padding: 0.85rem;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		margin-bottom: 0.85rem;
	}

	.search-wrap {
		position: relative;
		flex: 1 1 240px;
		display: flex;
		align-items: center;
	}

	.search-wrap :global(.search-icon) {
		position: absolute;
		left: 0.72rem;
		color: var(--color-text-muted);
		pointer-events: none;
	}

	.search-input {
		width: 100%;
		height: var(--control-height, 34px);
		padding: 0 2.1rem 0 2.2rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-bg-primary);
		color: var(--color-text-primary);
		font-size: 0.88rem;
	}

	.search-input:focus {
		outline: none;
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.clear-search-btn {
		position: absolute;
		right: 0.45rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		border: none;
		border-radius: var(--radius-xs);
		background: transparent;
		color: var(--color-text-muted);
		cursor: pointer;
	}

	.clear-search-btn:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.toolbar-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.lang-select-display {
		display: inline-flex;
		align-items: center;
		width: 100%;
		box-sizing: border-box;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.lang-select-native {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		cursor: pointer;
		z-index: 1;
	}

	.lang-select-native option {
		background-color: var(--color-bg-elevated);
		color: var(--color-text-primary);
	}

	.lang-select-wrapper:hover .lang-select-display {
		border-color: var(--color-border-hover);
	}

	.lang-select-wrapper:focus-within .lang-select-display {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.filter-toggle {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		height: var(--control-height, 34px);
		padding: 0 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-bg-elevated);
		color: var(--color-text-secondary);
		font-size: 0.84rem;
		font-weight: 500;
		cursor: pointer;
	}

	.filter-toggle:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.filter-toggle.active {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
		color: var(--color-success);
		font-weight: 600;
	}

	.toggle-count {
		font-family: var(--font-mono);
		font-size: 0.7rem;
		padding: 0.05rem 0.32rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
	}

	@media (max-width: 768px) {
		.catalog-toolbar {
			padding: 0.7rem;
			gap: 0.55rem;
		}

		.search-wrap {
			flex: 1 1 100%;
		}

		.toolbar-controls {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0.45rem;
			width: 100%;
		}

		.toolbar-controls .select-wrapper {
			width: 100%;
			min-width: 0;
		}

		.toolbar-controls .custom-select {
			width: 100%;
			font-size: 0.84rem;
			padding-left: 0.7rem;
			padding-right: 1.9rem;
		}

		.toolbar-controls .select-wrapper :global(.select-chevron) {
			right: 0.55rem;
		}

		.filter-toggle {
			width: 100%;
			justify-content: center;
			padding: 0 0.55rem;
			font-size: 0.82rem;
			white-space: nowrap;
		}

		.toolbar-reset-btn {
			grid-column: 1 / -1;
			width: 100%;
			justify-content: center;
		}
	}
</style>
