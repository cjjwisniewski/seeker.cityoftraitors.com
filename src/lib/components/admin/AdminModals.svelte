<script>
	import { focusTrap } from '$lib/actions/focusTrap';
	import Icon from '$lib/components/Icon.svelte';

	export let showDeleteModal = false;
	export let userToDelete = null;
	export let isDeletingUser = false;
	export let closeDeleteModal;
	export let handleDeleteAccount;

	export let showTierModal = false;
	export let userToEditTier = null;
	export let selectedTier = 'None';
	export let isUpdatingTier = false;
	export let closeTierModal;
	export let handleSaveTier;

	export let showNotesModal = false;
	export let userToEditNotes = null;
	export let notesDraft = '';
	export let isUpdatingNotes = false;
	export let closeNotesModal;
	export let handleSaveNotes;

	export let showPoisonModal = false;
	export let activePoisonQueue = null;
	export let poisonFeedback = null;
	export let poisonLoading = false;
	export let poisonMessages = [];
	export let poisonActionLoading = false;
	export let closePoisonModal;
	export let requestClearPoison;
	export let handleReplayPoison;

	export let showClearPoisonModal = false;
	export let poisonQueueToClear = null;
	export let closeClearPoisonModal;
	export let handleClearPoison;
</script>

<!-- Delete User Modal -->
{#if showDeleteModal}
	<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
	<div class="modal-overlay" on:click={closeDeleteModal}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
		<div
			class="modal"
			use:focusTrap
			on:click|stopPropagation
			role="dialog"
			aria-modal="true"
			aria-labelledby="admin-delete-dialog-title"
			tabindex="-1"
		>
			<h3 id="admin-delete-dialog-title">Delete User Account</h3>
			<p>
				Delete <strong class="delete-user-id">{userToDelete}</strong> and all of their seeking list cards?
				This cannot be undone.
			</p>

			<div class="modal-buttons">
				<button
					type="button"
					class="cancel-btn"
					on:click={closeDeleteModal}
					disabled={isDeletingUser}
				>
					Cancel
				</button>
				<button
					type="button"
					class="confirm-btn"
					on:click={handleDeleteAccount}
					disabled={isDeletingUser}
				>
					<Icon name={isDeletingUser ? 'loader' : 'trash'} spin={isDeletingUser} />
					<span>{isDeletingUser ? 'Deleting...' : 'Delete Account'}</span>
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Edit Tier Modal -->
{#if showTierModal && userToEditTier}
	<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
	<div class="modal-overlay" on:click={closeTierModal}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
		<div
			class="modal tier-modal"
			use:focusTrap
			on:click|stopPropagation
			role="dialog"
			aria-modal="true"
			aria-labelledby="admin-tier-dialog-title"
			tabindex="-1"
		>
			<h3 id="admin-tier-dialog-title">Membership Tier</h3>
			<p>
				Override tier for <strong class="tier-target-user"
					>{userToEditTier.username || userToEditTier.userId}</strong
				>. Overrides Discord role sync until reset.
			</p>

			<div class="tier-select-options">
				{#each [{ id: 'Basic', label: 'Basic', desc: 'Free tier (25 cards)', icon: 'award' }, { id: 'Premium', label: 'Premium', desc: '150 cards, all marketplaces', icon: 'gem' }, { id: 'Legacy', label: 'Legacy', desc: 'Unlimited cards', icon: 'crown' }, { id: 'Banned', label: 'Banned', desc: 'Suspended, checks disabled', icon: 'ban' }, { id: 'None', label: 'Reset (Discord Sync)', desc: 'Remove override, sync Discord roles', icon: 'refresh' }] as opt}
					<button
						type="button"
						class="tier-choice-btn tier-btn-{opt.id.toLowerCase()}"
						class:selected={selectedTier.toLowerCase() === opt.id.toLowerCase()}
						on:click={() => (selectedTier = opt.id)}
					>
						<Icon name={opt.icon} class="tier-choice-icon" />
						<div class="tier-choice-label">
							<span class="tier-choice-name">{opt.label}</span>
							<span class="tier-choice-desc">{opt.desc}</span>
						</div>
						{#if selectedTier.toLowerCase() === opt.id.toLowerCase()}
							<Icon name="check-circle" class="check-icon" />
						{/if}
					</button>
				{/each}
			</div>

			<div class="modal-buttons">
				<button class="cancel-btn" on:click={closeTierModal} disabled={isUpdatingTier}>
					Cancel
				</button>
				<button
					class="confirm-btn save-tier-btn"
					on:click={handleSaveTier}
					disabled={isUpdatingTier}
				>
					<Icon name={isUpdatingTier ? 'loader' : 'check'} spin={isUpdatingTier} />
					<span>{isUpdatingTier ? 'Saving...' : 'Save Tier'}</span>
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Edit Admin Notes Modal -->
{#if showNotesModal && userToEditNotes}
	<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
	<div class="modal-overlay" on:click={closeNotesModal}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
		<div
			class="modal tier-modal"
			use:focusTrap
			on:click|stopPropagation
			role="dialog"
			aria-modal="true"
			aria-labelledby="admin-notes-dialog-title"
			tabindex="-1"
		>
			<h3 id="admin-notes-dialog-title">Admin Notes</h3>
			<p>
				Private notes for <strong class="tier-target-user"
					>{userToEditNotes.globalName ||
						userToEditNotes.username ||
						userToEditNotes.userId}</strong
				>
			</p>
			<textarea
				bind:value={notesDraft}
				rows="4"
				maxlength="1000"
				placeholder="e.g. Met on Reddit r/mtgfinance, local LGS friend, invited for Beta..."
				class="notes-textarea"
				disabled={isUpdatingNotes}
			></textarea>
			<div class="notes-char-count">{notesDraft.length}/1000</div>

			<div class="modal-buttons">
				<button class="cancel-btn" on:click={closeNotesModal} disabled={isUpdatingNotes}>
					Cancel
				</button>
				<button
					class="confirm-btn save-tier-btn"
					on:click={handleSaveNotes}
					disabled={isUpdatingNotes}
				>
					<Icon name={isUpdatingNotes ? 'loader' : 'check'} spin={isUpdatingNotes} />
					<span>{isUpdatingNotes ? 'Saving...' : 'Save Note'}</span>
				</button>
			</div>
		</div>
	</div>
{/if}

<!-- Poison Queue Inspector Modal -->
{#if showPoisonModal && activePoisonQueue}
	<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
	<div class="modal-overlay" on:click={closePoisonModal}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
		<div
			class="modal modal-wide"
			use:focusTrap
			on:click|stopPropagation
			role="dialog"
			aria-modal="true"
			aria-labelledby="admin-poison-dialog-title"
			tabindex="-1"
		>
			<div class="modal-header-row">
				<div class="modal-header-title">
					<div class="modal-icon-badge danger small">
						<Icon name="skull" />
					</div>
					<div>
						<h3 id="admin-poison-dialog-title">Poison Queue: {activePoisonQueue.name}-poison</h3>
						<span class="modal-subtitle"
							>Dead-letter messages that failed execution multiple times</span
						>
					</div>
				</div>
				<button class="modal-close-icon-btn" on:click={closePoisonModal} title="Close">
					<Icon name="x" />
				</button>
			</div>

			{#if poisonFeedback}
				<div class="poison-feedback-banner {poisonFeedback.type}">
					<Icon name={poisonFeedback.type === 'error' ? 'alert-circle' : 'check-circle'} />
					<span>{poisonFeedback.text}</span>
				</div>
			{/if}

			{#if poisonLoading}
				<div class="poison-loading-wrap">
					<div class="loading-spinner small"></div>
					<span>Peeking poison messages...</span>
				</div>
			{:else if poisonMessages.length === 0}
				<div class="poison-empty-wrap">
					<Icon name="shield-halved" class="poison-empty-icon" />
					<p>No messages currently in poison queue.</p>
				</div>
			{:else}
				<div class="poison-messages-list">
					{#each poisonMessages as msg, idx}
						<div class="poison-message-card">
							<div class="poison-msg-header">
								<span class="poison-msg-id"
									><Icon name="mail" /> Msg #{idx + 1} ({msg.id || 'N/A'})</span
								>
								<span class="poison-msg-time"
									>{msg.inserted_on ? new Date(msg.inserted_on).toLocaleString() : ''} (Deq: {msg.dequeue_count ??
										'N/A'})</span
								>
							</div>
							<div class="poison-msg-content">
								<pre><code>{msg.content || '(empty)'}</code></pre>
							</div>
						</div>
					{/each}
				</div>
			{/if}

			<div class="modal-footer-row">
				<button class="cancel-btn" on:click={closePoisonModal} disabled={poisonActionLoading}>
					Close
				</button>
				<div class="poison-actions-group">
					<button
						class="purge-action-btn"
						on:click={() => requestClearPoison(activePoisonQueue.name)}
						disabled={poisonActionLoading || poisonMessages.length === 0}
						title="Permanently remove all poison messages"
					>
						<Icon name={poisonActionLoading ? 'loader' : 'trash'} spin={poisonActionLoading} />
						<span>Purge All</span>
					</button>
					<button
						class="replay-action-btn"
						on:click={() => handleReplayPoison(activePoisonQueue.name)}
						disabled={poisonActionLoading || poisonMessages.length === 0}
						title="Re-enqueue all poison messages back to active queue"
					>
						<Icon name={poisonActionLoading ? 'loader' : 'refresh'} spin={poisonActionLoading} />
						<span>Replay All</span>
					</button>
				</div>
			</div>
		</div>
	</div>
{/if}

<!-- Confirm Poison Queue Purge Modal -->
{#if showClearPoisonModal && poisonQueueToClear}
	<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
	<div class="modal-overlay" on:click={closeClearPoisonModal}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
		<div
			class="modal"
			use:focusTrap
			on:click|stopPropagation
			role="dialog"
			aria-modal="true"
			aria-labelledby="admin-clear-poison-dialog-title"
			tabindex="-1"
		>
			<h3 id="admin-clear-poison-dialog-title">Purge Poison Queue</h3>
			<p>
				Permanently discard all dead-letter messages in <strong class="delete-user-id"
					>{poisonQueueToClear}-poison</strong
				>? This cannot be undone.
			</p>

			<div class="modal-buttons">
				<button
					type="button"
					class="cancel-btn"
					on:click={closeClearPoisonModal}
					disabled={poisonActionLoading}
				>
					Cancel
				</button>
				<button
					type="button"
					class="confirm-btn"
					on:click={() => handleClearPoison(poisonQueueToClear)}
					disabled={poisonActionLoading}
				>
					<Icon name={poisonActionLoading ? 'loader' : 'trash'} spin={poisonActionLoading} />
					<span>{poisonActionLoading ? 'Purging...' : 'Purge Queue'}</span>
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.modal-overlay {
		position: fixed;
		z-index: 2000;
		inset: 0;
		background: var(--color-backdrop);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		animation: fadeIn 0.2s ease-out;
	}

	.modal {
		background: var(--color-bg-elevated);
		padding: 1.25rem;
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-lg);
		max-width: 440px;
		max-height: calc(100vh - 1.5rem);
		overflow-y: auto;
		box-sizing: border-box;
		width: 100%;
		border: 1px solid var(--color-border);
		animation: scaleIn 0.2s ease-out;
		text-align: left;
		display: flex;
		flex-direction: column;
		align-items: stretch;
	}

	.modal-icon-badge {
		font-size: 1.1rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.modal-icon-badge.danger {
		color: var(--color-error);
	}

	.modal-icon-badge.danger.small {
		width: 32px;
		height: 32px;
		font-size: 1rem;
		margin-bottom: 0;
	}

	.modal h3 {
		margin: 0 0 0.4rem 0;
		color: var(--color-text-primary);
		font-size: 1.05rem;
		font-weight: 700;
		letter-spacing: -0.01em;
	}

	.modal p {
		margin: 0;
		color: var(--color-text-secondary);
		line-height: 1.45;
		font-size: 0.85rem;
	}

	.delete-user-id {
		color: var(--color-text-primary);
		font-family: var(--font-mono);
		word-break: break-all;
	}

	.modal-buttons {
		display: flex;
		gap: 0.6rem;
		margin-top: 1.15rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--color-border);
		width: 100%;
		justify-content: flex-end;
	}

	.cancel-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: transparent;
		color: var(--color-text-primary);
		border: 1px solid var(--color-border);
		padding: 0.55rem 1rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
		font-weight: 600;
		font-size: 0.85rem;
	}

	.cancel-btn:hover:not(:disabled) {
		background-color: var(--color-bg-hover);
		border-color: var(--color-border-hover);
	}

	.confirm-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		background: var(--color-error-bg);
		color: var(--color-error);
		border: 1px solid var(--color-error-border);
		padding: 0.55rem 1rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
		font-weight: 600;
		font-size: 0.85rem;
	}

	.confirm-btn:hover:not(:disabled) {
		background: var(--color-error);
		border-color: var(--color-error);
		color: var(--color-text-on-error);
	}

	.confirm-btn:disabled,
	.cancel-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.tier-target-user {
		color: var(--color-text-primary);
	}

	.tier-select-options {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		width: 100%;
		margin: 0.85rem 0 0 0;
	}

	.tier-choice-btn {
		display: flex;
		align-items: center;
		gap: 0.7rem;
		padding: 0.6rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
		cursor: pointer;
		text-align: left;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
		width: 100%;
		box-sizing: border-box;
	}

	.tier-choice-btn :global(.tier-choice-icon) {
		font-size: 1rem;
		width: 18px;
		height: 18px;
		flex-shrink: 0;
	}

	.tier-choice-label {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		flex: 1;
		min-width: 0;
	}

	.tier-choice-name {
		font-weight: 600;
		font-size: 0.88rem;
	}

	.tier-choice-desc {
		font-size: 0.74rem;
		color: var(--color-text-muted);
	}

	.tier-choice-btn :global(.check-icon) {
		color: var(--color-primary);
		font-size: 1.1rem;
		margin-left: auto;
	}

	.tier-choice-btn:hover {
		border-color: var(--color-border-hover);
		background: var(--color-bg-hover);
	}

	.tier-choice-btn.selected {
		border-color: var(--color-primary);
		background: var(--color-primary-alpha);
	}

	.tier-choice-btn.tier-btn-legacy.selected {
		border-color: var(--color-primary);
		background: var(--color-primary-alpha);
	}

	.tier-choice-btn.tier-btn-legacy :global(.tier-choice-icon) {
		color: var(--color-primary);
	}

	.tier-choice-btn.tier-btn-premium.selected {
		border-color: var(--color-etherium);
		background: var(--color-etherium-bg);
	}

	.tier-choice-btn.tier-btn-premium :global(.tier-choice-icon) {
		color: var(--color-etherium);
	}

	.tier-choice-btn.tier-btn-basic.selected {
		border-color: var(--color-text-muted);
		background: var(--color-bg-hover);
	}

	.tier-choice-btn.tier-btn-basic :global(.tier-choice-icon) {
		color: var(--color-text-secondary);
	}

	.tier-choice-btn.tier-btn-banned.selected {
		border-color: var(--color-error);
		background: var(--color-error-bg);
	}

	.tier-choice-btn.tier-btn-banned :global(.tier-choice-icon) {
		color: var(--color-error);
	}

	.save-tier-btn {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
		color: var(--color-primary);
	}

	.save-tier-btn:hover:not(:disabled) {
		background-color: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.notes-textarea {
		width: 100%;
		box-sizing: border-box;
		padding: 0.7rem 0.85rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-family: inherit;
		font-size: 0.88rem;
		line-height: 1.45;
		resize: vertical;
		outline: none;
		margin-top: 0.5rem;
	}

	.notes-textarea:focus {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.notes-char-count {
		text-align: right;
		font-size: 0.72rem;
		color: var(--color-text-muted);
		margin-top: 0.25rem;
		margin-bottom: 0.75rem;
		width: 100%;
	}

	/* Modal Wide (Poison Inspector) */
	.modal-wide {
		max-width: 780px;
		width: 100%;
		text-align: left;
		align-items: stretch;
	}

	.modal-header-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 100%;
		border-bottom: 1px solid var(--color-border);
		padding-bottom: 1rem;
		margin-bottom: 1rem;
	}

	.modal-header-title {
		display: flex;
		align-items: center;
		gap: 0.85rem;
	}

	.modal-header-title h3 {
		margin: 0;
		font-size: 1.15rem;
	}

	.modal-subtitle {
		font-size: 0.8rem;
		color: var(--color-text-secondary);
	}

	.modal-close-icon-btn {
		background: none;
		border: none;
		color: var(--color-text-secondary);
		font-size: 1.25rem;
		cursor: pointer;
		padding: 0.4rem;
		border-radius: var(--radius-md);
		display: flex;
		align-items: center;
		justify-content: center;
		transition: all var(--transition-fast);
	}

	.modal-close-icon-btn:hover {
		color: var(--color-text-primary);
		background: var(--color-bg-hover);
	}

	.poison-feedback-banner {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.75rem 1rem;
		border-radius: var(--radius-sm);
		font-size: 0.88rem;
		margin-bottom: 1rem;
	}

	.poison-feedback-banner.success {
		background: var(--color-success-bg);
		border: 1px solid var(--color-success-border);
		color: var(--color-success);
	}

	.poison-feedback-banner.error {
		background: var(--color-error-bg);
		border: 1px solid var(--color-error-border);
		color: var(--color-error);
	}

	.poison-loading-wrap,
	.poison-empty-wrap {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 3rem 1rem;
		gap: 0.75rem;
		color: var(--color-text-secondary);
		background: var(--color-bg-secondary);
		border-radius: var(--radius-md);
		border: 1px dashed var(--color-border);
		text-align: center;
	}

	.poison-empty-wrap :global(.poison-empty-icon) {
		font-size: 2.25rem;
		color: var(--color-success);
	}

	.loading-spinner {
		width: 44px;
		height: 44px;
		border: 3px solid var(--color-border);
		border-radius: 50%;
		border-top-color: var(--color-primary);
		animation: spin 1s cubic-bezier(0.55, 0.15, 0.45, 0.85) infinite;
	}

	.loading-spinner.small {
		width: 20px;
		height: 20px;
		border-width: 2px;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.poison-messages-list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		max-height: 420px;
		overflow-y: auto;
		padding-right: 0.35rem;
	}

	.poison-message-card {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0.85rem;
	}

	.poison-msg-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		font-size: 0.8rem;
		color: var(--color-text-secondary);
		margin-bottom: 0.5rem;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.poison-msg-id {
		font-weight: 600;
		color: var(--color-text-primary);
		font-family: var(--font-mono);
	}

	.poison-msg-time {
		font-size: 0.75rem;
		color: var(--color-text-muted);
	}

	.poison-msg-content pre {
		margin: 0;
		background: var(--color-bg-primary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 0.65rem 0.85rem;
		font-size: 0.78rem;
		font-family: var(--font-mono);
		overflow-x: auto;
		white-space: pre-wrap;
		word-break: break-all;
		color: var(--color-text-primary);
		max-height: 180px;
	}

	.modal-footer-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0.75rem 1rem;
		width: 100%;
		margin-top: 1.25rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}

	.poison-actions-group {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.65rem;
	}

	.replay-action-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		background: var(--color-warning);
		color: var(--color-text-on-warning);
		border: 1px solid var(--color-warning);
		padding: 0.65rem 1.15rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		font-weight: 600;
		font-size: 0.88rem;
		transition: opacity var(--transition-fast);
	}

	.replay-action-btn:hover:not(:disabled) {
		opacity: 0.9;
	}

	.purge-action-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		background: var(--color-error-bg);
		color: var(--color-error);
		border: 1px solid var(--color-error-border);
		padding: 0.65rem 1.15rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		font-weight: 600;
		font-size: 0.88rem;
		transition: all var(--transition-fast);
	}

	.purge-action-btn:hover:not(:disabled) {
		background: var(--color-error);
		color: var(--color-text-on-error);
	}

	.replay-action-btn:disabled,
	.purge-action-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	@media (max-width: 768px) {
		.modal-buttons {
			flex-direction: column;
		}
	}
</style>
