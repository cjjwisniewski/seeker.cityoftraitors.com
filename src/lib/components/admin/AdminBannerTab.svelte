<script>
	import Icon from '$lib/components/Icon.svelte';

	export let bannerLoading = false;
	export let bannerSaving = false;
	export let bannerMessage = '';
	export let bannerType = 'info';
	export let bannerEnabled = false;
	export let bannerSendDm = false;
	export let bannerStatusMessage = null;
	export let bannerStatusType = 'success';
	export let saveBanner;
</script>

<section class="admin-section">
	<div class="section-title-row">
		<div class="section-title-icon">
			<Icon name="megaphone" />
		</div>
		<h2>Notification Banner</h2>
	</div>

	{#if bannerLoading}
		<div class="section-loading">
			<div class="loading-spinner small"></div>
			<span>Loading banner settings...</span>
		</div>
	{:else}
		<div class="banner-manager">
			<div class="form-group">
				<label for="banner-message">Banner Message</label>
				<input
					id="banner-message"
					type="text"
					bind:value={bannerMessage}
					placeholder="e.g. Scheduled maintenance in 15 minutes..."
					class="styled-input"
				/>
			</div>

			<div class="form-row">
				<div class="form-group">
					<label for="banner-type">Banner Alert Style</label>
					<div class="select-wrapper">
						<select id="banner-type" bind:value={bannerType} class="styled-select">
							<option value="info">Info (Blue)</option>
							<option value="warning">Warning (Amber)</option>
							<option value="error">Error (Red)</option>
						</select>
						<Icon name="chevron-down" class="select-chevron" />
					</div>
				</div>

				<div class="form-group toggle-group">
					<label class="toggle-control-label" for="banner-toggle-switch">Display Active</label>
					<div class="toggle-wrapper">
						<label class="toggle-switch">
							<input type="checkbox" id="banner-toggle-switch" bind:checked={bannerEnabled} />
							<span class="slider round"></span>
						</label>
						<span class="toggle-status-text {bannerEnabled ? 'active' : ''}">
							{bannerEnabled ? 'Visible' : 'Hidden'}
						</span>
					</div>
				</div>

				<div class="form-group toggle-group">
					<label class="toggle-control-label" for="banner-dm-switch">Broadcast Discord DM</label>
					<div class="toggle-wrapper">
						<label class="toggle-switch">
							<input type="checkbox" id="banner-dm-switch" bind:checked={bannerSendDm} />
							<span class="slider round"></span>
						</label>
						<span class="toggle-status-text {bannerSendDm ? 'active' : ''}">
							{bannerSendDm ? 'Send to All Users' : 'Off'}
						</span>
					</div>
				</div>
			</div>

			{#if bannerMessage.trim()}
				<div class="banner-preview {bannerType}" role="region" aria-label="Banner preview">
					<Icon
						name={bannerType === 'error'
							? 'alert-triangle'
							: bannerType === 'warning'
								? 'alert-circle'
								: 'info'}
					/>
					<span>{bannerMessage}</span>
					{#if !bannerEnabled}
						<span class="preview-hidden-tag">Hidden</span>
					{/if}
				</div>
			{/if}

			<div class="banner-actions">
				<button class="save-btn" on:click={saveBanner} disabled={bannerSaving}>
					<Icon name={bannerSaving ? 'loader' : 'save'} spin={bannerSaving} />
					<span>{bannerSaving ? 'Saving...' : 'Save Banner'}</span>
				</button>

				{#if bannerStatusMessage}
					<div class="banner-feedback {bannerStatusType}" role="status">
						<Icon name={bannerStatusType === 'success' ? 'check-circle' : 'alert-circle'} />
						<span>{bannerStatusMessage}</span>
					</div>
				{/if}
			</div>
		</div>
	{/if}
</section>

<style>
	.banner-manager {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.form-group {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.form-group label {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--color-text-secondary);
	}

	.styled-input {
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.95rem;
		outline: none;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.styled-input:focus {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.form-row {
		display: grid;
		grid-template-columns: minmax(180px, 1fr) auto auto;
		gap: 1.25rem 1.75rem;
		align-items: end;
	}

	.select-wrapper {
		position: relative;
		display: flex;
		align-items: center;
	}

	.styled-select {
		width: 100%;
		padding: 0.75rem 2.25rem 0.75rem 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.95rem;
		font-weight: 500;
		outline: none;
		appearance: none;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.styled-select:focus {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.select-wrapper :global(.select-chevron) {
		position: absolute;
		right: 1rem;
		pointer-events: none;
		font-size: 0.85rem;
		color: var(--color-text-secondary);
	}

	.toggle-group {
		justify-content: flex-end;
	}

	.toggle-control-label {
		margin-bottom: 0.35rem;
	}

	.toggle-wrapper {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		height: 42px;
	}

	.toggle-status-text {
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--color-text-muted);
	}

	.toggle-status-text.active {
		color: var(--color-success);
	}

	.banner-actions {
		display: flex;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
		margin-top: 0.5rem;
	}

	.save-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border: 1px solid var(--color-primary-border);
		border-radius: var(--radius-sm);
		padding: 0.62rem 1.25rem;
		font-weight: 600;
		font-size: 0.9rem;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.save-btn:hover:not(:disabled) {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.save-btn:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}

	.banner-feedback {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.65rem 1rem;
		border-radius: var(--radius-md);
		font-size: 0.875rem;
		font-weight: 600;
	}

	.banner-feedback.success {
		background: var(--color-success-bg);
		color: var(--color-success);
		border: 1px solid var(--color-success-border);
	}

	.banner-preview {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.7rem 1rem;
		border-radius: var(--radius-md);
		font-size: 0.88rem;
		font-weight: 500;
		border: 1px solid var(--color-border);
	}
	.banner-preview.info {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
		color: var(--color-primary);
	}
	.banner-preview.warning {
		background: var(--color-warning-bg);
		border-color: var(--color-warning-border);
		color: var(--color-warning);
	}
	.banner-preview.error {
		background: var(--color-error-bg);
		border-color: var(--color-error-border);
		color: var(--color-error);
	}
	.preview-hidden-tag {
		margin-left: auto;
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 700;
		text-transform: uppercase;
		opacity: 0.75;
	}

	.banner-feedback.error {
		background: var(--color-error-bg);
		color: var(--color-error);
		border: 1px solid var(--color-error-border);
	}

	@media (max-width: 768px) {
		.form-row {
			grid-template-columns: 1fr;
		}
	}
</style>
