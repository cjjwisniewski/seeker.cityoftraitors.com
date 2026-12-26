<script>
	import { getWebpImageUri, getSetIconUrl, handleSetIconError } from '$lib/utils/seekingUtils';
	import Icon from '$lib/components/Icon.svelte';

	export let excludeBasicLands = true;
	export let hiddenBasicLandCount = 0;
	export let isImportingCards = false;
	export let isCapped = false;
	export let membershipTier = 'Basic';
	export let currentCardCount = 0;
	export let tierLimit = 25;
	export let remainingSlots = 0;
	export let selectedImportCards = [];
	export let visibleImportPreviewCards = [];
	export let importProgress = { current: 0, total: 0, added: 0, skipped: 0 };
	export let onToggleExcludeBasicLands = () => {};
	export let onSelectAll = () => {};
	export let onDeselectAll = () => {};
	export let onToggleItem = () => {};
	export let onUpdateLanguage = () => {};
	export let onToggleFinish = () => {};
</script>

<div class="import-preview-toolbar">
	<label class="import-checkbox-row compact">
		<input
			type="checkbox"
			bind:checked={excludeBasicLands}
			on:change={onToggleExcludeBasicLands}
			disabled={isImportingCards}
		/>
		<span>
			Exclude Basic Lands
			{#if hiddenBasicLandCount > 0}
				<small>
					({hiddenBasicLandCount} basic land{hiddenBasicLandCount === 1 ? '' : 's'})
				</small>
			{/if}
		</span>
	</label>

	<div class="import-preview-actions">
		<button
			type="button"
			class="import-mini-btn"
			on:click={onSelectAll}
			disabled={isImportingCards}
		>
			Select All
		</button>
		<button
			type="button"
			class="import-mini-btn"
			on:click={onDeselectAll}
			disabled={isImportingCards}
		>
			Clear
		</button>
	</div>
</div>

{#if isCapped}
	<div
		class="import-slot-notice"
		class:warning={remainingSlots === 0 || selectedImportCards.length >= remainingSlots}
	>
		<Icon name="info" />
		<span>
			{membershipTier} Tier: <strong>{currentCardCount} / {tierLimit}</strong> slots used ({remainingSlots}
			remaining).
			{#if selectedImportCards.length > 0}
				Importing <strong>{Math.min(selectedImportCards.length, remainingSlots)}</strong>
				card{Math.min(selectedImportCards.length, remainingSlots) === 1 ? '' : 's'}.
			{/if}
		</span>
	</div>
{/if}

<div class="import-preview-list">
	{#each visibleImportPreviewCards as item (item.previewKey)}
		<div
			class="import-preview-row"
			class:selected={item.selected && !item.alreadyExists}
			class:exists={item.alreadyExists}
		>
			<label class="import-row-check">
				<input
					type="checkbox"
					checked={item.selected && !item.alreadyExists}
					disabled={item.alreadyExists ||
						isImportingCards ||
						(!item.selected && isCapped && selectedImportCards.length >= remainingSlots)}
					on:change={(e) => onToggleItem(item, e.currentTarget.checked)}
				/>
			</label>

			<img
				src={getWebpImageUri(item.image_uri)}
				alt={item.name}
				class="import-row-thumb"
				loading="lazy"
			/>

			<div class="import-row-content">
				<div class="import-row-info">
					<div class="import-row-name" title={item.name}>{item.name}</div>
					<div class="import-row-meta">
						<img
							src={getSetIconUrl(item.set_code)}
							alt=""
							class="import-set-icon"
							on:error={handleSetIconError}
						/>
						<span>{item.set_code.toUpperCase()} #{item.collector_number}</span>
					</div>
				</div>

				<div class="import-row-right">
					{#if item.alreadyExists}
						<span class="import-exists-badge">Already in Seeking</span>
					{:else}
						{#if item.availableLanguages && item.availableLanguages.length > 1}
							<select
								class="import-lang-mini-select"
								value={item.language}
								on:change={(e) => onUpdateLanguage(item, e.currentTarget.value)}
								disabled={isImportingCards}
								title="Change card language"
							>
								{#each item.availableLanguages as code}
									<option value={code}>{code.toUpperCase()}</option>
								{/each}
							</select>
						{:else}
							<span
								class="import-lang-static-badge"
								title="Card printing is {item.language.toUpperCase()} only"
							>
								{item.language.toUpperCase()}
							</span>
						{/if}

						<button
							type="button"
							class="import-finish-pill"
							class:foil={item.finish === 'foil' || item.finish === 'etched'}
							on:click={() => onToggleFinish(item)}
							disabled={isImportingCards}
							title="Click to toggle Finish"
						>
							{item.finish === 'etched' ? 'Etched' : item.finish === 'foil' ? 'Foil' : 'Nonfoil'}
						</button>
					{/if}
				</div>
			</div>
		</div>
	{/each}
</div>

{#if isImportingCards}
	<div class="import-progress-box">
		<div class="import-progress-label">
			<span>Importing cards ({importProgress.current} / {importProgress.total})...</span>
			<span>
				{Math.round((importProgress.current / Math.max(1, importProgress.total)) * 100)}%
			</span>
		</div>
		<div class="import-progress-track">
			<div
				class="import-progress-fill"
				style="width: {Math.round(
					(importProgress.current / Math.max(1, importProgress.total)) * 100
				)}%"
			></div>
		</div>
	</div>
{/if}

<style>
	.import-checkbox-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		font-size: 0.84rem;
		color: var(--color-text-primary);
		cursor: pointer;
	}

	.import-checkbox-row.compact {
		font-size: 0.82rem;
	}

	.import-checkbox-row small {
		color: var(--color-text-secondary);
	}

	.import-preview-toolbar {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.import-preview-actions {
		display: flex;
		gap: 0.4rem;
	}

	.import-mini-btn {
		padding: 0.3rem 0.65rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.76rem;
		font-weight: 600;
		cursor: pointer;
	}

	.import-mini-btn:hover:not(:disabled) {
		background: var(--color-bg-hover);
	}

	.import-slot-notice {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.55rem 0.8rem;
		border-radius: var(--radius-md);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		font-size: 0.8rem;
		color: var(--color-text-secondary);
	}

	.import-slot-notice.warning {
		border-color: var(--color-warning-border);
		background: var(--color-warning-bg);
		color: var(--color-warning);
	}

	.import-preview-list {
		max-height: 340px;
		overflow-y: auto;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		padding-right: 0.25rem;
	}

	.import-preview-row {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		padding: 0.45rem 0.65rem;
		border-radius: var(--radius-md);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		transition:
			border-color 0.15s ease,
			background-color 0.15s ease;
	}

	.import-preview-row.selected {
		border-color: var(--color-primary);
		background: var(--color-primary-alpha);
	}

	.import-preview-row.exists {
		opacity: 0.6;
	}

	.import-row-thumb {
		width: 32px;
		height: 44px;
		object-fit: cover;
		border-radius: var(--radius-xs);
		flex-shrink: 0;
	}

	.import-row-content {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.65rem;
		flex: 1;
		min-width: 0;
	}

	.import-row-info {
		flex: 1;
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.import-row-name {
		font-size: 0.86rem;
		font-weight: 600;
		color: var(--color-text-primary);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.import-row-meta {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.74rem;
		color: var(--color-text-secondary);
	}

	.import-set-icon {
		width: 14px;
		height: 14px;
		filter: var(--set-icon-filter, none);
	}

	.import-row-right {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		flex-shrink: 0;
	}

	.import-exists-badge {
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		padding: 0.16rem 0.45rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-hover);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		font-weight: 600;
	}

	.import-lang-static-badge {
		font-size: 0.72rem;
		font-weight: 700;
		padding: 0.18rem 0.4rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-hover);
		color: var(--color-text-secondary);
		border: 1px solid var(--color-border);
		line-height: 1.2;
		white-space: nowrap;
	}

	.import-lang-mini-select {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-xs);
		font-size: 0.72rem;
		font-weight: 700;
		padding: 0.18rem 0.35rem;
		cursor: pointer;
		outline: none;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
		height: 27px;
		line-height: 1.2;
		white-space: nowrap;
	}

	.import-lang-mini-select:hover:not(:disabled) {
		border-color: var(--color-primary);
	}

	.import-finish-pill {
		font-size: 0.72rem;
		padding: 0.2rem 0.5rem;
		border-radius: var(--radius-xs);
		border: 1px solid var(--color-border);
		background: var(--color-bg-hover);
		color: var(--color-text-secondary);
		font-weight: 600;
		cursor: pointer;
		height: 27px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		white-space: nowrap;
	}

	.import-finish-pill.foil {
		border-color: var(--color-etherium-border);
		background: var(--color-etherium-bg);
		color: var(--color-etherium);
	}

	.import-progress-box {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.import-progress-label {
		display: flex;
		justify-content: space-between;
		font-size: 0.78rem;
		color: var(--color-text-secondary);
		font-weight: 600;
	}

	.import-progress-track {
		height: 8px;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		overflow: hidden;
	}

	.import-progress-fill {
		height: 100%;
		background: var(--color-primary);
		transition: width 0.2s ease;
	}

	@media (max-width: 580px) {
		.import-preview-row {
			align-items: flex-start;
			padding: 0.55rem 0.65rem;
		}
		.import-row-check {
			margin-top: 0.25rem;
		}
		.import-row-thumb {
			width: 36px;
			height: 50px;
		}
		.import-row-content {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.35rem;
		}
		.import-row-name {
			white-space: normal;
			font-size: 0.88rem;
			line-height: 1.3;
		}
		.import-row-right {
			width: 100%;
			justify-content: flex-start;
			gap: 0.4rem;
			flex-wrap: wrap;
		}
		.import-lang-mini-select,
		.import-finish-pill {
			height: 30px;
			padding: 0.25rem 0.6rem;
			font-size: 0.78rem;
		}
		.import-preview-list {
			max-height: min(48vh, 340px);
		}
		.import-preview-toolbar {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.5rem;
		}
		.import-preview-actions {
			width: 100%;
			justify-content: flex-end;
		}
	}
</style>
