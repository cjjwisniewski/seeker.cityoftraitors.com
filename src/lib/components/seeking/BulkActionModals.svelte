<script>
	import { CONDITION_OPTIONS, formatPrice } from '$lib/utils/seekingUtils';
	import Icon from '$lib/components/Icon.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';

	export let selectedCount = 0;
	export let totalFilteredCount = 0;
	export let selectedCostSummary = { inStockCount: 0, totalLowestCents: 0 };
	export let showBulkPriceCapModal = false;
	export let showBulkConditionModal = false;
	export let showBulkDeleteModal = false;
	export let bulkPriceCapInput = '';
	export let bulkConditionInput = '';
	export let canManualCheckStock = false;
	export let isProcessingBulkAction = false;
	export let bulkActionProgress = { current: 0, total: 0 };
	export let onCopySelected = () => {};
	export let onExportCsvSelected = () => {};
	export let onSelectAllFiltered = () => {};
	export let onClearSelection = () => {};
	export let onConfirmBulkPriceCap = () => {};
	export let onConfirmBulkCondition = () => {};
	export let onBulkStockCheck = () => {};
	export let onConfirmBulkDelete = () => {};
</script>

{#if selectedCount > 0}
	<aside class="floating-bulk-bar" aria-label="Bulk actions toolbar">
		<div class="bulk-info">
			<span class="bulk-count"
				><strong>{selectedCount}</strong> card{selectedCount === 1 ? '' : 's'} selected</span
			>
			{#if selectedCostSummary.inStockCount > 0}
				<span
					class="bulk-cost-pill"
					title="Estimated lowest total for {selectedCostSummary.inStockCount} in-stock selected card(s)"
				>
					<Icon name="dollar-circle" />
					Est. {formatPrice(selectedCostSummary.totalLowestCents)} ({selectedCostSummary.inStockCount}
					in stock)
				</span>
			{/if}
		</div>
		<div class="bulk-actions">
			<button
				class="btn btn-secondary btn-sm bulk-btn"
				on:click={onCopySelected}
				title="Copy selected cards as Decklist (Moxfield / Text format)"
			>
				<Icon name="copy" /> Copy ({selectedCount})
			</button>
			<button
				class="btn btn-secondary btn-sm bulk-btn"
				on:click={onExportCsvSelected}
				title="Export selected cards as CSV"
			>
				<Icon name="file-csv" /> CSV ({selectedCount})
			</button>
			<button
				class="btn btn-primary btn-sm bulk-btn"
				on:click={() => (showBulkPriceCapModal = true)}
			>
				<Icon name="tag" /> Price Cap
			</button>
			<button
				class="btn btn-primary btn-sm bulk-btn"
				on:click={() => (showBulkConditionModal = true)}
			>
				<Icon name="shield-halved" /> Min Cond
			</button>
			{#if canManualCheckStock}
				<button
					class="btn btn-primary btn-sm bulk-btn"
					on:click={onBulkStockCheck}
					disabled={isProcessingBulkAction}
					title="Queue on-demand stock checks for selected cards not on cooldown"
				>
					<Icon name="refresh" /> Check Stock
				</button>
			{/if}
			<button class="btn btn-danger btn-sm bulk-btn" on:click={() => (showBulkDeleteModal = true)}>
				<Icon name="trash" /> Delete
			</button>
			<button class="btn btn-secondary btn-sm bulk-btn" on:click={onSelectAllFiltered}>
				Select All ({totalFilteredCount})
			</button>
			<button
				class="btn btn-secondary btn-sm bulk-btn"
				on:click={onClearSelection}
				title="Clear selection (Esc)"
				aria-label="Clear selection"
			>
				<Icon name="x" />
			</button>
		</div>
	</aside>
{/if}

<Modal
	open={showBulkPriceCapModal}
	title="Set Price Cap ({selectedCount})"
	ariaLabel="Set Price Cap"
	maxWidth="440px"
	closeDisabled={isProcessingBulkAction}
	onClose={() => (showBulkPriceCapModal = false)}
>
	<div class="settings-group">
		<label for="bulk-price-cap">Max Price Cap</label>
		<div class="input-with-prefix">
			<span>$</span>
			<input
				id="bulk-price-cap"
				type="number"
				step="0.01"
				min="0"
				bind:value={bulkPriceCapInput}
				placeholder="No limit"
				class="modal-input"
				disabled={isProcessingBulkAction}
			/>
		</div>
		<p class="setting-description">
			Applies to {selectedCount} selected {selectedCount === 1 ? 'card' : 'cards'}. Leave blank to
			remove caps.
		</p>
	</div>
	{#if isProcessingBulkAction}
		<div class="bulk-progress-text">
			Updating {bulkActionProgress.current} of {bulkActionProgress.total}...
		</div>
	{/if}
	<svelte:fragment slot="footer">
		<button
			type="button"
			class="btn btn-secondary"
			on:click={() => (showBulkPriceCapModal = false)}
			disabled={isProcessingBulkAction}
		>
			Cancel
		</button>
		<button
			type="button"
			class="btn btn-primary"
			on:click={onConfirmBulkPriceCap}
			disabled={isProcessingBulkAction}
		>
			{isProcessingBulkAction ? 'Applying...' : 'Apply'}
		</button>
	</svelte:fragment>
</Modal>

<Modal
	open={showBulkConditionModal}
	title="Set Min Condition ({selectedCount})"
	ariaLabel="Set Minimum Condition"
	maxWidth="440px"
	closeDisabled={isProcessingBulkAction}
	onClose={() => (showBulkConditionModal = false)}
>
	<div class="settings-group">
		<label for="bulk-min-condition">Minimum Condition</label>
		<select
			id="bulk-min-condition"
			bind:value={bulkConditionInput}
			class="modal-select"
			disabled={isProcessingBulkAction}
		>
			<option value="">Account Default (Clear Override)</option>
			{#each CONDITION_OPTIONS as opt (opt.value)}
				<option value={opt.value}>{opt.label}</option>
			{/each}
		</select>
		<p class="setting-description">
			Applies to {selectedCount} selected {selectedCount === 1 ? 'card' : 'cards'}.
		</p>
	</div>
	{#if isProcessingBulkAction}
		<div class="bulk-progress-text">
			Updating {bulkActionProgress.current} of {bulkActionProgress.total}...
		</div>
	{/if}
	<svelte:fragment slot="footer">
		<button
			type="button"
			class="btn btn-secondary"
			on:click={() => (showBulkConditionModal = false)}
			disabled={isProcessingBulkAction}
		>
			Cancel
		</button>
		<button
			type="button"
			class="btn btn-primary"
			on:click={onConfirmBulkCondition}
			disabled={isProcessingBulkAction}
		>
			{isProcessingBulkAction ? 'Applying...' : 'Apply'}
		</button>
	</svelte:fragment>
</Modal>

<Modal
	open={showBulkDeleteModal}
	title="Delete {selectedCount} {selectedCount === 1 ? 'Card' : 'Cards'}?"
	ariaLabel="Delete Selected Cards"
	maxWidth="440px"
	closeDisabled={isProcessingBulkAction}
	onClose={() => (showBulkDeleteModal = false)}
>
	<p class="setting-description text-error-desc">
		Remove <strong>{selectedCount}</strong> selected
		{selectedCount === 1 ? 'card' : 'cards'} from your Seeking list. This cannot be undone.
	</p>
	{#if isProcessingBulkAction}
		<div class="bulk-progress-text">
			Deleting {bulkActionProgress.current} of {bulkActionProgress.total}...
		</div>
	{/if}
	<svelte:fragment slot="footer">
		<button
			type="button"
			class="btn btn-secondary"
			on:click={() => (showBulkDeleteModal = false)}
			disabled={isProcessingBulkAction}
		>
			Cancel
		</button>
		<button
			type="button"
			class="btn btn-danger"
			on:click={onConfirmBulkDelete}
			disabled={isProcessingBulkAction}
		>
			{isProcessingBulkAction ? 'Deleting...' : 'Delete'}
		</button>
	</svelte:fragment>
</Modal>

<style>
	.floating-bulk-bar {
		position: fixed;
		bottom: 1.5rem;
		left: 50%;
		transform: translateX(-50%);
		width: max-content;
		max-width: calc(100vw - 2rem);
		box-sizing: border-box;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		box-shadow: var(--shadow-lg);
		border-radius: var(--radius-md);
		padding: 0.65rem 1rem;
		display: flex;
		align-items: center;
		gap: 1rem;
		z-index: 900;
		animation: slideUp 0.25s ease-out;
	}

	.bulk-info {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		white-space: nowrap;
		color: var(--color-text-primary);
		font-size: 0.9rem;
	}

	.bulk-cost-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.18rem 0.52rem;
		border-radius: var(--radius-xs);
		background: var(--color-success-bg);
		border: 1px solid var(--color-success-border);
		color: var(--color-success);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.76rem;
		font-weight: 600;
	}

	.bulk-actions {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		flex-wrap: nowrap;
	}

	.settings-group {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.settings-group label {
		font-size: 0.72rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-muted);
	}

	.setting-description {
		font-size: 0.78rem;
		color: var(--color-text-muted);
		margin: 0;
		line-height: 1.4;
	}

	.text-error-desc {
		font-size: 0.84rem;
		color: var(--color-text-secondary);
	}

	.input-with-prefix {
		display: flex;
		align-items: center;
		height: 38px;
		box-sizing: border-box;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0 0.65rem;
		transition: border-color var(--transition-fast);
	}

	.input-with-prefix:focus-within {
		border-color: var(--color-primary);
	}

	.input-with-prefix span {
		color: var(--color-text-muted);
		font-family: var(--font-mono);
		font-size: 0.85rem;
		margin-right: 0.35rem;
	}

	.modal-input {
		background: transparent;
		border: none;
		color: var(--color-text-primary);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.88rem;
		width: 100%;
		min-width: 0;
		height: 100%;
		outline: none;
	}

	.modal-select {
		width: 100%;
		height: 38px;
		box-sizing: border-box;
		padding: 0 0.65rem;
		font-size: 0.85rem;
		color: var(--color-text-primary);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		outline: none;
		cursor: pointer;
		transition: border-color var(--transition-fast);
	}

	.modal-select:focus {
		border-color: var(--color-primary);
	}

	.bulk-progress-text {
		font-size: 0.8rem;
		color: var(--color-primary);
		font-weight: 500;
		margin-top: 0.65rem;
	}

	@keyframes slideUp {
		from {
			transform: translate(-50%, 20px);
			opacity: 0;
		}
		to {
			transform: translate(-50%, 0);
			opacity: 1;
		}
	}

	@media (max-width: 768px) {
		.floating-bulk-bar {
			left: 0.75rem;
			right: 0.75rem;
			bottom: calc(68px + env(safe-area-inset-bottom));
			z-index: 1005;
			transform: none;
			max-width: none;
			width: auto;
			box-sizing: border-box;
			flex-direction: column;
			align-items: stretch;
			gap: 0.6rem;
			padding: 0.75rem 0.85rem;
		}

		.bulk-info {
			flex-wrap: wrap;
			justify-content: space-between;
			white-space: normal;
			font-size: 0.82rem;
		}

		.bulk-actions {
			display: flex;
			flex-wrap: wrap;
			gap: 0.4rem;
			width: 100%;
		}

		.bulk-btn {
			flex: 1 1 auto;
			justify-content: center;
			padding: 0.42rem 0.6rem;
			font-size: 0.78rem;
		}
	}
</style>
