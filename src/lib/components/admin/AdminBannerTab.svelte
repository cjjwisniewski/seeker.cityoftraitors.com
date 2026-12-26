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
	export let clearBanner = null;

	async function handleClear() {
		if (clearBanner) {
			await clearBanner();
			return;
		}
		bannerEnabled = false;
		bannerMessage = '';
		bannerSendDm = false;
		await saveBanner();
	}
</script>

<section class="admin-section">
	<div class="banner-header">
		<div class="banner-title-line">
			<div class="section-title-icon">
				<Icon name="megaphone" />
			</div>
			<h2>Site Announcement Banner</h2>
		</div>
		<p class="muted">
			Display a dismissible site-wide notice above Seeker content for scheduled maintenance,
			storefront updates, or release notes.
		</p>
	</div>

	{#if bannerLoading}
		<div class="section-loading">
			<div class="loading-spinner small"></div>
			<span>Loading banner settings...</span>
		</div>
	{:else}
		<div class="banner-manager">
			<div class="field">
				<label class="field-label" for="banner-message">
					Announcement Message (max 500 characters)
				</label>
				<textarea
					id="banner-message"
					class="textarea"
					rows="3"
					maxlength="500"
					bind:value={bannerMessage}
					placeholder="e.g. Scheduled maintenance in 15 minutes..."
				></textarea>
				<div class="char-count mono">{bannerMessage.length} / 500</div>
			</div>

			<div class="editor-controls">
				<div class="control-group" role="group" aria-label="Banner severity">
					<span class="field-label">Banner Style</span>
					<div class="type-pills">
						<button
							type="button"
							class="type-pill info"
							class:active={bannerType === 'info'}
							aria-pressed={bannerType === 'info'}
							on:click={() => (bannerType = 'info')}
						>
							<Icon name="info" /> Info
						</button>
						<button
							type="button"
							class="type-pill warning"
							class:active={bannerType === 'warning'}
							aria-pressed={bannerType === 'warning'}
							on:click={() => (bannerType = 'warning')}
						>
							<Icon name="alert-triangle" /> Warning
						</button>
						<button
							type="button"
							class="type-pill error"
							class:active={bannerType === 'error'}
							aria-pressed={bannerType === 'error'}
							on:click={() => (bannerType = 'error')}
						>
							<Icon name="alert-circle" /> Alert
						</button>
					</div>
				</div>

				<div class="toggles-row">
					<div class="control-group toggle-group">
						<label class="field-label" for="banner-toggle-switch">Display Active</label>
						<div class="toggle-wrapper">
							<label class="toggle-switch">
								<input type="checkbox" id="banner-toggle-switch" bind:checked={bannerEnabled} />
								<span class="slider"></span>
							</label>
							<span class="toggle-status-text" class:active={bannerEnabled}>
								{bannerEnabled ? 'Visible' : 'Hidden'}
							</span>
						</div>
					</div>

					<div class="control-group toggle-group">
						<label class="field-label" for="banner-dm-switch">Broadcast Discord DM</label>
						<div class="toggle-wrapper">
							<label class="toggle-switch">
								<input type="checkbox" id="banner-dm-switch" bind:checked={bannerSendDm} />
								<span class="slider"></span>
							</label>
							<span class="toggle-status-text" class:active={bannerSendDm}>
								{bannerSendDm ? 'Send to All Users' : 'Off'}
							</span>
						</div>
					</div>
				</div>
			</div>

			{#if bannerMessage.trim()}
				<div class="preview-block">
					<span class="field-label">Live Preview</span>
					<div
						class="preview-banner preview-{bannerType}"
						role="region"
						aria-label="Banner preview"
					>
						<Icon
							name={bannerType === 'error'
								? 'alert-circle'
								: bannerType === 'warning'
									? 'alert-triangle'
									: 'info'}
						/>
						<span>{bannerMessage}</span>
						{#if !bannerEnabled}
							<span class="preview-hidden-tag">Hidden</span>
						{/if}
					</div>
				</div>
			{/if}

			<div class="editor-actions">
				<button type="button" class="btn btn-primary" on:click={saveBanner} disabled={bannerSaving}>
					<Icon name={bannerSaving ? 'loader' : 'save'} spin={bannerSaving} />
					<span>{bannerSaving ? 'Saving…' : 'Save Banner'}</span>
				</button>
				<button
					type="button"
					class="btn btn-secondary"
					on:click={handleClear}
					disabled={bannerSaving}
				>
					Disable &amp; Clear
				</button>

				{#if bannerStatusMessage}
					<div
						class="alert-banner mini {bannerStatusType === 'success' ? 'success' : 'error'}"
						role="status"
					>
						<Icon name={bannerStatusType === 'success' ? 'check-circle' : 'alert-circle'} />
						<span>{bannerStatusMessage}</span>
					</div>
				{/if}
			</div>
		</div>
	{/if}
</section>

<style>
	.banner-header {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		padding-bottom: 0.85rem;
		margin-bottom: 1rem;
		border-bottom: 1px solid var(--color-border);
	}

	.banner-title-line {
		display: flex;
		align-items: center;
		gap: 0.55rem;
	}

	.muted {
		margin: 0;
		font-size: 0.84rem;
		color: var(--color-text-secondary);
	}

	.banner-manager {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.field {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		min-width: 0;
	}

	.field-label {
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--color-text-secondary);
		text-transform: uppercase;
		letter-spacing: 0.04em;
	}

	.textarea {
		width: 100%;
		padding: 0.55rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.86rem;
		resize: vertical;
		outline: none;
		transition:
			border-color var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.textarea:focus {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.char-count {
		font-size: 0.72rem;
		color: var(--color-text-muted);
		text-align: right;
	}

	.editor-controls {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1.25rem 1.75rem;
		flex-wrap: wrap;
	}

	.control-group {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}

	.type-pills {
		display: flex;
		gap: 0.4rem;
		flex-wrap: wrap;
	}

	.type-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		height: var(--control-height, 34px);
		padding: 0 0.78rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-secondary);
		font-size: 0.82rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.type-pill:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.type-pill.info.active {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary);
		color: var(--color-primary);
	}

	.type-pill.warning.active {
		background: var(--color-warning-bg);
		border-color: var(--color-warning);
		color: var(--color-warning);
	}

	.type-pill.error.active {
		background: var(--color-error-bg);
		border-color: var(--color-error);
		color: var(--color-error);
	}

	.toggles-row {
		display: flex;
		align-items: flex-end;
		gap: 1.5rem;
		flex-wrap: wrap;
	}

	.toggle-wrapper {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		height: var(--control-height, 34px);
	}

	.toggle-status-text {
		font-size: 0.84rem;
		font-weight: 600;
		color: var(--color-text-muted);
		white-space: nowrap;
	}

	.toggle-status-text.active {
		color: var(--color-success);
	}

	.preview-block {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.preview-banner {
		padding: 0.7rem 0.9rem;
		border-radius: var(--radius-sm);
		border: 1px solid;
		display: flex;
		align-items: center;
		gap: 0.65rem;
		font-size: 0.86rem;
		font-weight: 500;
	}

	.preview-info {
		background:
			linear-gradient(0deg, var(--color-primary-alpha), var(--color-primary-alpha)),
			var(--color-bg-elevated);
		border-color: var(--color-primary-border);
		color: var(--color-primary);
	}

	.preview-warning {
		background:
			linear-gradient(0deg, var(--color-warning-bg), var(--color-warning-bg)),
			var(--color-bg-elevated);
		border-color: var(--color-warning-border);
		color: var(--color-warning);
	}

	.preview-error {
		background:
			linear-gradient(0deg, var(--color-error-bg), var(--color-error-bg)), var(--color-bg-elevated);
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

	.editor-actions {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
	}
</style>
