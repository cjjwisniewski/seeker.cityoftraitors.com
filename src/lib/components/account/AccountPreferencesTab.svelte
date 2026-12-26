<script>
	import { languageNames } from '$lib/utils/languageUtils';
	import { CONDITION_OPTIONS } from '$lib/utils/seekingUtils';
	import Icon from '$lib/components/Icon.svelte';

	export let settingsError = null;
	export let isUpdatingSetting = false;
	export let stockAlertEnabled = true;
	export let stockDigestEnabled = true;
	export let stockDigestHourUtc = 13;
	export let priceDropAlertEnabled = true;
	export let priceDropThreshold = 5;
	export let preferredLanguage = 'en';
	export let preferredFinish = 'nonfoil';
	export let minCondition = 'ANY';
	export let digestTimeOptions = [];
	export let updateSetting;
</script>

<section class="profile-section">
	<div class="section-title-row">
		<div class="section-title-icon">
			<Icon name="sliders" />
		</div>
		<h2>Notification &amp; Search Preferences</h2>
	</div>
	<div class="settings-content">
		{#if settingsError}
			<div class="error-message mini" role="alert">
				<Icon name="alert-triangle" />
				<span>{settingsError}</span>
			</div>
		{/if}

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-info">
					<span class="setting-title">Stock Alerts</span>
					<span class="setting-desc">DM when a sought card appears in stock at a new low.</span>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable Stock Alerts"
					checked={stockAlertEnabled}
					on:change={() => updateSetting('stockAlertEnabled', !stockAlertEnabled)}
					disabled={isUpdatingSetting}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-info">
					<span class="setting-title">Stock Digest</span>
					<span class="setting-desc">Daily summary of sought cards currently in stock.</span>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable Daily Stock Digest"
					checked={stockDigestEnabled}
					on:change={() => updateSetting('stockDigestEnabled', !stockDigestEnabled)}
					disabled={isUpdatingSetting}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-info">
					<span class="setting-title">Daily Digest Time</span>
					<span class="setting-desc">Shown in your local timezone.</span>
				</div>
			</div>
			<div class="select-wrapper">
				<select
					class="custom-select"
					aria-label="Daily Digest Time"
					value={stockDigestHourUtc}
					on:change={(e) => updateSetting('stockDigestHourUtc', parseInt(e.target.value))}
					disabled={isUpdatingSetting || !stockDigestEnabled}
				>
					{#each digestTimeOptions as opt}
						<option value={opt.utcHour}>{opt.label}</option>
					{/each}
				</select>
				<Icon name="chevron-down" class="select-chevron" />
			</div>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-info">
					<span class="setting-title">Price Drop Alerts</span>
					<span class="setting-desc">DM when an in-stock card drops below your threshold.</span>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable Price Drop Alerts"
					checked={priceDropAlertEnabled}
					on:change={() => updateSetting('priceDropAlertEnabled', !priceDropAlertEnabled)}
					disabled={isUpdatingSetting}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-info">
					<span class="setting-title">Price Drop Threshold %</span>
					<span class="setting-desc">Minimum percentage drop required to trigger an alert.</span>
				</div>
			</div>
			<div
				class="threshold-input-wrapper {!priceDropAlertEnabled || isUpdatingSetting
					? 'disabled'
					: ''}"
			>
				<input
					type="number"
					min="1"
					max="99"
					step="1"
					class="threshold-input"
					aria-label="Price Drop Threshold Percentage"
					value={priceDropThreshold}
					on:change={(e) => {
						const parsed = parseInt(e.target.value, 10);
						if (!Number.isFinite(parsed)) {
							e.target.value = String(priceDropThreshold);
							return;
						}
						const clamped = Math.min(99, Math.max(1, parsed));
						e.target.value = String(clamped);
						updateSetting('priceDropThreshold', clamped);
					}}
					disabled={isUpdatingSetting || !priceDropAlertEnabled}
				/>
				<span class="unit">%</span>
			</div>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-info">
					<span class="setting-title">Preferred Language</span>
					<span class="setting-desc">Default search language; falls back to English.</span>
				</div>
			</div>
			<div class="select-wrapper">
				<select
					class="custom-select"
					aria-label="Preferred Card Language"
					value={preferredLanguage}
					on:change={(e) => updateSetting('preferredLanguage', e.target.value)}
					disabled={isUpdatingSetting}
				>
					{#each Object.entries(languageNames) as [code, name]}
						<option value={code}>{name}</option>
					{/each}
				</select>
				<Icon name="chevron-down" class="select-chevron" />
			</div>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-info">
					<span class="setting-title">Preferred Finish</span>
					<span class="setting-desc">Pre-selected finish when adding cards from search.</span>
				</div>
			</div>
			<div class="select-wrapper">
				<select
					class="custom-select"
					aria-label="Preferred Card Finish"
					value={preferredFinish}
					on:change={(e) => updateSetting('preferredFinish', e.target.value)}
					disabled={isUpdatingSetting}
				>
					<option value="nonfoil">Nonfoil</option>
					<option value="foil">Foil</option>
					<option value="etched">Etched</option>
				</select>
				<Icon name="chevron-down" class="select-chevron" />
			</div>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-info">
					<span class="setting-title">Minimum Card Condition</span>
					<span class="setting-desc">Account-wide default; overridable per card.</span>
				</div>
			</div>
			<div class="select-wrapper">
				<select
					class="custom-select"
					aria-label="Minimum Card Condition"
					value={minCondition}
					on:change={(e) => updateSetting('minCondition', e.target.value)}
					disabled={isUpdatingSetting}
				>
					{#each [...CONDITION_OPTIONS].reverse() as opt (opt.value)}
						<option value={opt.value}>{opt.label}</option>
					{/each}
				</select>
				<Icon name="chevron-down" class="select-chevron" />
			</div>
		</div>
	</div>
</section>

<style>
	.error-message.mini {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		color: var(--color-error);
		background-color: var(--color-error-bg);
		padding: 0.6rem 0.9rem;
		margin-top: 0;
		margin-bottom: 0.5rem;
		border: 1px solid var(--color-error-border);
		border-radius: var(--radius-md);
		font-size: 0.85rem;
	}

	.threshold-input-wrapper {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		height: 36px;
		background-color: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0 0.75rem 0 0.5rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
		flex-shrink: 0;
	}

	.threshold-input-wrapper:focus-within {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.threshold-input-wrapper.disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.threshold-input {
		width: 54px;
		height: 100%;
		padding: 0 0.25rem 0 0.5rem;
		border: none;
		background: transparent;
		color: var(--color-text-primary);
		font-size: 0.95rem;
		font-weight: 600;
		text-align: right;
		outline: none;
	}

	.threshold-input::-webkit-outer-spin-button,
	.threshold-input::-webkit-inner-spin-button {
		-webkit-appearance: none;
		margin: 0;
	}

	.threshold-input[type='number'] {
		appearance: textfield;
		-moz-appearance: textfield;
	}

	.unit {
		color: var(--color-text-secondary);
		font-weight: 700;
		font-size: 0.85rem;
		user-select: none;
	}

	@media (max-width: 640px) {
		.setting-item > .threshold-input-wrapper {
			align-self: flex-end;
		}

		.setting-item > .select-wrapper {
			align-self: stretch;
			width: 100%;
		}

		.setting-item > .select-wrapper .custom-select {
			width: 100%;
		}
	}
</style>
