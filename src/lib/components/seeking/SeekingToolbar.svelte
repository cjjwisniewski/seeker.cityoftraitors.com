<script>
	import { createEventDispatcher } from 'svelte';
	import InlineQuickAdd from '$lib/components/seeking/InlineQuickAdd.svelte';
	import { formatPrice } from '$lib/utils/seekingUtils.js';
	import Icon from '$lib/components/Icon.svelte';

	const dispatch = createEventDispatcher();

	export let isAuthenticated = false;
	export let authLoading = false;
	export let loading = true;
	export let isBanned = false;
	export let searchQuery = '';
	export let filterInStockOnly = false;
	export let filterFoilOnly = false;
	export let filterSetCode = '';
	export let availableSetCodes = [];
	export let inStockSummary = { inStockCount: 0, totalLowestCents: 0, underCapCount: 0 };
	export let totalCardsCount = 0;
	export let sortedCardsCount = 0;
	export let selectedCount = 0;
	export let isLegacy = false;
	export let isPremium = false;
	export let isCopiedDecklist = false;
	export let isCondensed = false;
</script>

<div class="workspace-toolbar">
	<div class="toolbar-left">
		{#if isAuthenticated && !authLoading && !loading}
			<InlineQuickAdd disabled={isBanned} on:added />
		{/if}

		<div class="search-box">
			<Icon name="search" class="search-icon" />
			<input
				type="text"
				bind:value={searchQuery}
				placeholder="Filter cards..."
				aria-label="Filter seeking list"
				class="search-input"
			/>
			{#if searchQuery}
				<button
					type="button"
					class="clear-btn"
					on:click={() => (searchQuery = '')}
					title="Clear filter"
					aria-label="Clear filter"
				>
					<Icon name="x" />
				</button>
			{/if}
		</div>

		<div class="filter-group">
			<button
				type="button"
				class="filter-pill"
				class:active={filterInStockOnly}
				aria-pressed={filterInStockOnly}
				on:click={() => (filterInStockOnly = !filterInStockOnly)}
			>
				<Icon name="check-circle" /> In Stock
			</button>
			<button
				type="button"
				class="filter-pill"
				class:active={filterFoilOnly}
				aria-pressed={filterFoilOnly}
				on:click={() => (filterFoilOnly = !filterFoilOnly)}
				title="Show only foil and etched printings"
			>
				Foil
			</button>
			{#if availableSetCodes.length > 0}
				<select bind:value={filterSetCode} class="set-select" aria-label="Filter by Set">
					<option value="">All Sets ({availableSetCodes.length})</option>
					{#each availableSetCodes as code}
						<option value={code}>{code}</option>
					{/each}
				</select>
			{/if}
			{#if filterInStockOnly || filterFoilOnly || filterSetCode || searchQuery}
				<button
					type="button"
					class="filter-pill reset"
					on:click={() => dispatch('resetFilters')}
					title="Reset all filters"
				>
					<Icon name="x" />
				</button>
			{/if}
		</div>
	</div>

	<div class="toolbar-right">
		{#if inStockSummary.inStockCount > 0}
			<button
				type="button"
				class="cost-summary-badge"
				class:active={filterInStockOnly}
				on:click={() => (filterInStockOnly = !filterInStockOnly)}
				title="Estimated lowest total across {inStockSummary.inStockCount} in-stock card(s) in current view. Click to toggle In Stock filter."
			>
				<Icon name="dollar-circle" />
				<span>
					Est. <strong>{formatPrice(inStockSummary.totalLowestCents)}</strong>
					<small>
						({inStockSummary.inStockCount} in stock{#if inStockSummary.underCapCount > 0}
							&bull; <span class="under-cap-summary">{inStockSummary.underCapCount} under cap</span
							>{/if})
					</small>
				</span>
			</button>
		{/if}

		<div class="card-counter" title="Total sought cards">
			<Icon name="layers" />
			<span>
				{#if isBanned}
					<span class="suspended-tag">Suspended</span>
				{:else if isLegacy}
					<strong>{totalCardsCount}</strong> cards
				{:else if isPremium}
					<strong>{totalCardsCount}</strong> / 150 cards
				{:else}
					<strong>{totalCardsCount}</strong> / 25 cards
				{/if}
			</span>
		</div>

		<div class="view-buttons">
			<button
				type="button"
				class="toolbar-import-btn"
				on:click={() => dispatch('openImport')}
				disabled={isBanned}
				title="Import cards from a Moxfield deck URL or text decklist"
			>
				<Icon name="file-import" />
				<span>Import</span>
			</button>
			<button
				type="button"
				class="toolbar-icon-btn"
				on:click={() => dispatch('copyDecklist')}
				class:copied={isCopiedDecklist}
				title={selectedCount > 0
					? `Copy ${selectedCount} selected cards as Decklist (Moxfield / Text format)`
					: sortedCardsCount < totalCardsCount
						? `Copy ${sortedCardsCount} filtered cards as Decklist (Moxfield / Text format)`
						: 'Copy as Decklist (Moxfield / Text format)'}
			>
				<Icon name={isCopiedDecklist ? 'check' : 'copy'} />
			</button>
			<button
				type="button"
				class="toolbar-icon-btn"
				on:click={() => dispatch('downloadCsv')}
				title={selectedCount > 0
					? `Export ${selectedCount} selected cards as CSV`
					: sortedCardsCount < totalCardsCount
						? `Export ${sortedCardsCount} filtered cards as CSV`
						: 'Export CSV'}
			>
				<Icon name="file-csv" />
			</button>
			<button
				type="button"
				on:click={() => dispatch('toggleCondensed')}
				class="toolbar-icon-btn"
				class:active={isCondensed}
				title={isCondensed
					? 'Switch to expanded view (all stores)'
					: 'Switch to compact view (best price)'}
			>
				<Icon name={isCondensed ? 'columns' : 'minimize'} />
			</button>
		</div>
	</div>
</div>

<style>
	.suspended-tag {
		color: var(--color-error);
		font-weight: 700;
	}

	.workspace-toolbar {
		position: relative;
		z-index: 120;
		margin: 1rem auto 0.85rem auto;
		width: calc(100% - 2rem);
		max-width: calc(1540px - 2rem);
		box-sizing: border-box;
		padding: 0.6rem 0.9rem;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-sm);
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.toolbar-left {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
		flex: 1;
		min-width: 0;
	}

	.search-box {
		display: flex;
		align-items: center;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0 0.6rem;
		height: 34px;
		gap: 0.45rem;
		box-sizing: border-box;
		transition:
			border-color var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.search-box:focus-within {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.search-box :global(.search-icon) {
		font-size: 0.88rem;
		color: var(--color-text-muted);
		flex-shrink: 0;
	}

	.search-input {
		background: transparent;
		border: none;
		color: var(--color-text-primary);
		font-size: 0.84rem;
		outline: none;
		width: 150px;
		min-width: 0;
		transition: width var(--transition-normal);
	}

	.search-input:focus {
		width: 195px;
	}

	.clear-btn {
		background: transparent;
		border: none;
		color: var(--color-text-muted);
		cursor: pointer;
		padding: 0.2rem;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.8rem;
	}

	.clear-btn:hover {
		color: var(--color-text-primary);
	}

	.filter-group {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		flex-wrap: wrap;
	}

	.filter-pill {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		padding: 0 0.68rem;
		height: 34px;
		border-radius: var(--radius-sm);
		font-size: 0.8rem;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
		font-weight: 500;
	}

	.filter-pill:hover {
		border-color: var(--color-border-hover);
		color: var(--color-text-primary);
		background: var(--color-bg-hover);
	}

	.filter-pill.active {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
		color: var(--color-primary);
	}

	.filter-pill.reset {
		background: transparent;
		border: 1px dashed var(--color-border);
		padding: 0 0.55rem;
	}

	.filter-pill.reset:hover {
		border-color: var(--color-error);
		color: var(--color-error);
		background: var(--color-error-bg);
	}

	.set-select {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		padding: 0 0.6rem;
		height: 34px;
		border-radius: var(--radius-sm);
		font-size: 0.8rem;
		cursor: pointer;
		outline: none;
		font-weight: 500;
		transition: border-color var(--transition-fast);
	}

	.set-select:focus {
		border-color: var(--color-primary);
	}

	.toolbar-right {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
		flex-shrink: 0;
	}

	.card-counter {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.8rem;
		color: var(--color-text-muted);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		padding: 0 0.68rem;
		height: 34px;
		border-radius: var(--radius-sm);
		font-weight: 500;
	}

	.card-counter strong {
		color: var(--color-text-primary);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}

	.view-buttons {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.toolbar-import-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		height: 34px;
		padding: 0 0.72rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-primary-border);
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.toolbar-import-btn:hover:not(:disabled) {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.toolbar-import-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.toolbar-icon-btn {
		width: 34px;
		height: 34px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		color: var(--color-text-secondary);
		cursor: pointer;
		font-size: 0.85rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.toolbar-icon-btn:hover {
		border-color: var(--color-primary);
		color: var(--color-primary);
		background: var(--color-bg-hover);
	}

	.toolbar-icon-btn.active {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
		color: var(--color-primary);
	}

	.toolbar-icon-btn.copied {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
		color: var(--color-success);
	}

	.cost-summary-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		height: 34px;
		padding: 0 0.72rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-success-border);
		background: var(--color-success-bg);
		color: var(--color-text-primary);
		font-size: 0.8rem;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.cost-summary-badge :global(.cot-icon) {
		color: var(--color-success);
	}

	.cost-summary-badge strong {
		color: var(--color-success);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}

	.cost-summary-badge small {
		color: var(--color-text-secondary);
		font-size: 0.74rem;
		margin-left: 0.15rem;
	}

	.cost-summary-badge:hover,
	.cost-summary-badge.active {
		border-color: var(--color-success);
		background: var(--color-success-bg);
	}

	.under-cap-summary {
		color: var(--color-success);
		font-weight: 700;
	}

	@media (max-width: 768px) {
		.workspace-toolbar {
			width: calc(100% - 1.5rem);
			max-width: none;
			flex-direction: column;
			align-items: stretch;
			gap: 0.65rem;
			padding: 0.75rem;
			margin: 0.85rem auto 0.75rem auto;
		}

		.toolbar-left {
			flex-direction: column;
			align-items: stretch;
			gap: 0.5rem;
			width: 100%;
		}

		.search-box {
			width: 100%;
		}

		.search-input,
		.search-input:focus {
			width: 100%;
			flex: 1;
		}

		.filter-group {
			display: flex;
			flex-wrap: wrap;
			gap: 0.4rem;
			width: 100%;
		}

		.filter-pill {
			flex: 1 1 auto;
			justify-content: center;
			padding: 0 0.6rem;
			font-size: 0.78rem;
			min-width: 0;
		}

		.set-select {
			flex: 1 1 110px;
			min-width: 0;
			max-width: 100%;
			font-size: 0.78rem;
		}

		.toolbar-right {
			display: flex;
			flex-wrap: wrap;
			justify-content: space-between;
			align-items: center;
			gap: 0.4rem;
			width: 100%;
		}

		.cost-summary-badge {
			flex: 1 1 100%;
			justify-content: center;
			box-sizing: border-box;
		}

		.card-counter {
			font-size: 0.74rem;
			padding: 0 0.5rem;
			height: 32px;
			gap: 0.3rem;
			white-space: nowrap;
			flex-shrink: 0;
		}

		.view-buttons {
			margin-left: auto;
			gap: 0.25rem;
			flex-wrap: nowrap;
			flex-shrink: 0;
		}

		.toolbar-import-btn {
			height: 32px;
			padding: 0 0.55rem;
			font-size: 0.76rem;
			gap: 0.3rem;
			white-space: nowrap;
		}

		.toolbar-icon-btn {
			width: 32px;
			height: 32px;
			font-size: 0.82rem;
			flex-shrink: 0;
		}
	}
</style>
