<script>
	import { focusTrap } from '$lib/actions/focusTrap';
	import { formatPrice } from '$lib/utils/seekingUtils';
	import Icon from '$lib/components/Icon.svelte';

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
				class="bulk-btn secondary"
				on:click={onCopySelected}
				title="Copy selected cards as Decklist (Moxfield / Text format)"
			>
				<Icon name="copy" /> Copy ({selectedCount})
			</button>
			<button
				class="bulk-btn secondary"
				on:click={onExportCsvSelected}
				title="Export selected cards as CSV"
			>
				<Icon name="file-csv" /> CSV ({selectedCount})
			</button>
			<button class="bulk-btn" on:click={() => (showBulkPriceCapModal = true)}>
				<Icon name="tag" /> Price Cap
			</button>
			<button class="bulk-btn" on:click={() => (showBulkConditionModal = true)}>
				<Icon name="shield-halved" /> Min Cond
			</button>
			{#if canManualCheckStock}
				<button
					class="bulk-btn"
					on:click={onBulkStockCheck}
					disabled={isProcessingBulkAction}
					title="Queue on-demand stock checks for selected cards not on cooldown"
				>
					<Icon name="refresh" /> Check Stock
				</button>
			{/if}
			<button class="bulk-btn danger" on:click={() => (showBulkDeleteModal = true)}>
				<Icon name="trash" /> Delete
			</button>
			<button class="bulk-btn secondary" on:click={onSelectAllFiltered}>
				Select All ({totalFilteredCount})
			</button>
			<button
				class="bulk-btn secondary"
				on:click={onClearSelection}
				title="Clear selection (Esc)"
				aria-label="Clear selection"
			>
				<Icon name="x" />
			</button>
		</div>
	</aside>
{/if}

{#if showBulkPriceCapModal}
	<!-- svelte-ignore a11y-click-events-have-key-events -->
	<!-- svelte-ignore a11y-no-static-element-interactions -->
	<div
		class="overlay-backdrop"
		on:click={() => !isProcessingBulkAction && (showBulkPriceCapModal = false)}
	>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
		<div
			class="modal-content"
			use:focusTrap
			role="dialog"
			aria-modal="true"
			aria-label="Set Price Cap"
			on:click|stopPropagation
		>
			<div class="modal-header">
				<h2>Set Price Cap ({selectedCount})</h2>
				<button
					type="button"
					class="close-modal-btn"
					aria-label="Close modal"
					on:click={() => !isProcessingBulkAction && (showBulkPriceCapModal = false)}
				>
					<Icon name="x" />
				</button>
			</div>
			<div class="modal-body">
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
						Applies to {selectedCount} selected {selectedCount === 1 ? 'card' : 'cards'}. Leave
						blank to remove caps.
					</p>
				</div>
				{#if isProcessingBulkAction}
					<div class="bulk-progress-text">
						Updating {bulkActionProgress.current} of {bulkActionProgress.total}...
					</div>
				{/if}
			</div>
			<div class="modal-footer">
				<button
					type="button"
					class="modal-btn secondary"
					on:click={() => (showBulkPriceCapModal = false)}
					disabled={isProcessingBulkAction}
				>
					Cancel
				</button>
				<button
					type="button"
					class="modal-btn primary"
					on:click={onConfirmBulkPriceCap}
					disabled={isProcessingBulkAction}
				>
					{isProcessingBulkAction ? 'Applying...' : 'Apply'}
				</button>
			</div>
		</div>
	</div>
{/if}

{#if showBulkConditionModal}
	<!-- svelte-ignore a11y-click-events-have-key-events -->
	<!-- svelte-ignore a11y-no-static-element-interactions -->
	<div
		class="overlay-backdrop"
		on:click={() => !isProcessingBulkAction && (showBulkConditionModal = false)}
	>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
		<div
			class="modal-content"
			use:focusTrap
			role="dialog"
			aria-modal="true"
			aria-label="Set Minimum Condition"
			on:click|stopPropagation
		>
			<div class="modal-header">
				<h2>Set Min Condition ({selectedCount})</h2>
				<button
					type="button"
					class="close-modal-btn"
					aria-label="Close modal"
					on:click={() => !isProcessingBulkAction && (showBulkConditionModal = false)}
				>
					<Icon name="x" />
				</button>
			</div>
			<div class="modal-body">
				<div class="settings-group">
					<label for="bulk-min-condition">Minimum Condition</label>
					<select
						id="bulk-min-condition"
						bind:value={bulkConditionInput}
						class="modal-select"
						disabled={isProcessingBulkAction}
					>
						<option value="">Account Default (Clear Override)</option>
						<option value="NM">Near Mint Only (NM)</option>
						<option value="SP">LP / SP or Better</option>
						<option value="MP">MP or Better</option>
						<option value="HP">HP or Better</option>
						<option value="ANY">Any Condition</option>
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
			</div>
			<div class="modal-footer">
				<button
					type="button"
					class="modal-btn secondary"
					on:click={() => (showBulkConditionModal = false)}
					disabled={isProcessingBulkAction}
				>
					Cancel
				</button>
				<button
					type="button"
					class="modal-btn primary"
					on:click={onConfirmBulkCondition}
					disabled={isProcessingBulkAction}
				>
					{isProcessingBulkAction ? 'Applying...' : 'Apply'}
				</button>
			</div>
		</div>
	</div>
{/if}

{#if showBulkDeleteModal}
	<!-- svelte-ignore a11y-click-events-have-key-events -->
	<!-- svelte-ignore a11y-no-static-element-interactions -->
	<div
		class="overlay-backdrop"
		on:click={() => !isProcessingBulkAction && (showBulkDeleteModal = false)}
	>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
		<div
			class="modal-content"
			use:focusTrap
			role="dialog"
			aria-modal="true"
			aria-label="Delete Selected Cards"
			on:click|stopPropagation
		>
			<div class="modal-header">
				<h2>Delete {selectedCount} {selectedCount === 1 ? 'Card' : 'Cards'}?</h2>
				<button
					type="button"
					class="close-modal-btn"
					aria-label="Close modal"
					on:click={() => !isProcessingBulkAction && (showBulkDeleteModal = false)}
				>
					<Icon name="x" />
				</button>
			</div>
			<div class="modal-body">
				<p class="setting-description text-error-desc">
					Remove <strong>{selectedCount}</strong> selected
					{selectedCount === 1 ? 'card' : 'cards'} from your Seeking list. This cannot be undone.
				</p>
				{#if isProcessingBulkAction}
					<div class="bulk-progress-text">
						Deleting {bulkActionProgress.current} of {bulkActionProgress.total}...
					</div>
				{/if}
			</div>
			<div class="modal-footer">
				<button
					type="button"
					class="modal-btn secondary"
					on:click={() => (showBulkDeleteModal = false)}
					disabled={isProcessingBulkAction}
				>
					Cancel
				</button>
				<button
					type="button"
					class="modal-btn danger"
					on:click={onConfirmBulkDelete}
					disabled={isProcessingBulkAction}
				>
					{isProcessingBulkAction ? 'Deleting...' : 'Delete'}
				</button>
			</div>
		</div>
	</div>
{/if}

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

	.bulk-btn {
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border: 1px solid var(--color-primary-border);
		padding: 0.4rem 0.85rem;
		border-radius: var(--radius-sm);
		font-size: 0.85rem;
		font-weight: 600;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
		white-space: nowrap;
	}

	.bulk-btn:hover:not(:disabled) {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.bulk-btn.danger,
	.modal-btn.danger {
		background: var(--color-error-bg);
		color: var(--color-error);
		border: 1px solid var(--color-error-border);
	}

	.bulk-btn.danger:hover:not(:disabled),
	.modal-btn.danger:hover:not(:disabled) {
		background: var(--color-error);
		border-color: var(--color-error);
		color: var(--color-text-on-error);
	}

	.bulk-btn.secondary {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
	}

	.bulk-btn.secondary:hover {
		background: var(--color-bg-hover);
	}

	.overlay-backdrop {
		position: fixed;
		inset: 0;
		background-color: var(--color-backdrop);
		z-index: 1100;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.75rem;
		box-sizing: border-box;
		animation: fadeIn 0.2s ease;
	}

	.modal-content {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		width: 100%;
		max-width: 440px;
		max-height: calc(100vh - 1.5rem);
		overflow-y: auto;
		box-sizing: border-box;
		padding: 1.15rem 1.25rem;
		box-shadow: var(--shadow-lg);
		animation: scaleIn 0.2s ease-out;
	}

	.modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 1rem;
		border-bottom: 1px solid var(--color-border);
		padding-bottom: 0.75rem;
	}

	.modal-header h2 {
		margin: 0;
		font-size: 1.05rem;
		font-weight: 700;
		color: var(--color-text-primary);
		letter-spacing: -0.01em;
	}

	.close-modal-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		background: none;
		border: none;
		border-radius: var(--radius-sm);
		color: var(--color-text-muted);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			color var(--transition-fast);
	}

	.close-modal-btn:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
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

	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 0.6rem;
		margin-top: 1.1rem;
		border-top: 1px solid var(--color-border);
		padding-top: 0.85rem;
	}

	.modal-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		padding: 0.55rem 1rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		font-size: 0.85rem;
		font-weight: 600;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.modal-btn.primary {
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border: 1px solid var(--color-primary-border);
	}

	.modal-btn.primary:hover:not(:disabled) {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.modal-btn.secondary {
		background: transparent;
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
	}

	.modal-btn.secondary:hover:not(:disabled) {
		background-color: var(--color-bg-hover);
	}

	.modal-btn:disabled {
		opacity: 0.55;
		cursor: not-allowed;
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

	@media (max-width: 580px) {
		.modal-content {
			padding: 1rem;
		}
		.modal-footer {
			margin-top: 1rem;
		}
		.modal-btn {
			flex: 1;
			min-height: 40px;
		}
	}
</style>
