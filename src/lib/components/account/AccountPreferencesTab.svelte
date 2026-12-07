<script>
	import { languageNames } from '$lib/utils/languageUtils';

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
			<i class="fa-solid fa-sliders"></i>
		</div>
		<h2>Notification &amp; Search Preferences</h2>
	</div>
	<div class="settings-content">
		{#if settingsError}
			<div class="error-message mini" role="alert">
				<i class="fa-solid fa-triangle-exclamation"></i>
				<span>{settingsError}</span>
			</div>
		{/if}

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-icon-pill">
					<i class="fa-solid fa-bell"></i>
				</div>
				<div class="setting-info">
					<span class="setting-title">Stock Alerts</span>
					<span class="setting-desc"
						>Receive immediate Direct Messages when a card on your list is found in stock at a new
						low price.</span
					>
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
				<div class="setting-icon-pill">
					<i class="fa-solid fa-envelope-open-text"></i>
				</div>
				<div class="setting-info">
					<span class="setting-title">Stock Digest</span>
					<span class="setting-desc"
						>Receive a periodic summary of all cards on your list that currently have stock.</span
					>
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
				<div class="setting-icon-pill">
					<i class="fa-solid fa-clock"></i>
				</div>
				<div class="setting-info">
					<span class="setting-title">Daily Digest Time</span>
					<span class="setting-desc"
						>Choose the time of day your in-stock summary is delivered to Discord DMs (displayed in
						your local time).</span
					>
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
				<i class="fa-solid fa-chevron-down select-chevron"></i>
			</div>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-icon-pill">
					<i class="fa-solid fa-arrow-trend-down"></i>
				</div>
				<div class="setting-info">
					<span class="setting-title">Price Drop Alerts</span>
					<span class="setting-desc"
						>Receive notifications when a card on your list drops in price by at least your
						configured threshold.</span
					>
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
				<div class="setting-icon-pill">
					<i class="fa-solid fa-percent"></i>
				</div>
				<div class="setting-info">
					<span class="setting-title">Price Drop Threshold %</span>
					<span class="setting-desc"
						>Only alert if the price drops by at least this percentage of the original price.</span
					>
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
				<div class="setting-icon-pill">
					<i class="fa-solid fa-language"></i>
				</div>
				<div class="setting-info">
					<span class="setting-title">Preferred Language</span>
					<span class="setting-desc"
						>Select the default language for card search results. Falls back to English if
						unavailable.</span
					>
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
				<i class="fa-solid fa-chevron-down select-chevron"></i>
			</div>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-icon-pill">
					<i class="fa-solid fa-wand-magic-sparkles"></i>
				</div>
				<div class="setting-info">
					<span class="setting-title">Preferred Finish</span>
					<span class="setting-desc"
						>Select your preferred card finish (foil vs nonfoil) to default to on card searches.</span
					>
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
				<i class="fa-solid fa-chevron-down select-chevron"></i>
			</div>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="setting-icon-pill">
					<i class="fa-solid fa-certificate"></i>
				</div>
				<div class="setting-info">
					<span class="setting-title">Minimum Card Condition</span>
					<span class="setting-desc"
						>Set the default minimum condition required for stock checks and alerts across all
						marketplaces (can be overridden per card).</span
					>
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
					<option value="ANY">Any Condition</option>
					<option value="HP">Heavily Played or Better (HP+)</option>
					<option value="MP">Moderately Played or Better (MP+)</option>
					<option value="SP">Slightly / Lightly Played or Better (SP+)</option>
					<option value="NM">Near Mint Only (NM)</option>
				</select>
				<i class="fa-solid fa-chevron-down select-chevron"></i>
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
		border: 1px solid rgba(239, 68, 68, 0.3);
		border-radius: var(--radius-md);
		font-size: 0.85rem;
	}

	.threshold-input-wrapper {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		background-color: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0 0.75rem 0 0.5rem;
		transition: all var(--transition-fast);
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
		padding: 0.45rem 0.25rem 0.45rem 0.5rem;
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

	.select-wrapper {
		position: relative;
		display: inline-flex;
		align-items: center;
		flex-shrink: 0;
		max-width: 100%;
	}

	.custom-select {
		padding: 0.5rem 2.25rem 0.5rem 0.9rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background-color: var(--color-bg-elevated);
		color: var(--color-text-primary);
		font-size: 0.9rem;
		font-weight: 500;
		cursor: pointer;
		appearance: none;
		transition: all var(--transition-fast);
		max-width: 100%;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.custom-select:hover:not(:disabled) {
		border-color: var(--color-border-hover);
	}

	.custom-select:focus {
		outline: none;
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.custom-select:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.select-chevron {
		position: absolute;
		right: 0.75rem;
		pointer-events: none;
		font-size: 0.75rem;
		color: var(--color-text-secondary);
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
