<script>
	import { focusTrap } from '$lib/actions/focusTrap';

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
			<div class="modal-icon-badge danger">
				<i class="fa-solid fa-triangle-exclamation"></i>
			</div>
			<h3 id="admin-delete-dialog-title">Confirm User Account Deletion</h3>
			<p>
				Are you sure you want to delete user account <strong class="delete-user-id"
					>{userToDelete}</strong
				>?
			</p>
			<p class="modal-subtext">
				This action is irreversible and deletes all seeking list cards associated with this user.
			</p>

			<div class="modal-buttons">
				<button class="cancel-btn" on:click={closeDeleteModal} disabled={isDeletingUser}>
					Cancel
				</button>
				<button class="confirm-btn" on:click={handleDeleteAccount} disabled={isDeletingUser}>
					<i class="fa-solid {isDeletingUser ? 'fa-spinner fa-spin' : 'fa-trash-can'}"></i>
					<span>{isDeletingUser ? 'Deleting...' : 'Yes, Delete Account'}</span>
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
			<div class="modal-icon-badge tier">
				<i class="fa-solid fa-crown"></i>
			</div>
			<h3 id="admin-tier-dialog-title">Override Membership Tier</h3>
			<p>
				Update membership tier for user <strong class="tier-target-user"
					>{userToEditTier.username || userToEditTier.userId}</strong
				>
			</p>
			<p class="modal-subtext">
				Setting an explicit tier will override Discord role synchronization until reset to 'None'.
			</p>

			<div class="tier-select-options">
				{#each [{ id: 'Basic', label: 'Basic', desc: 'Standard free tier (25 cards)', icon: 'fa-certificate' }, { id: 'Premium', label: 'Premium', desc: 'Premium tier (150 cards, all marketplaces)', icon: 'fa-gem' }, { id: 'Legacy', label: 'Legacy', desc: 'Legacy supporter (unlimited cards)', icon: 'fa-crown' }, { id: 'Banned', label: 'Banned', desc: 'Suspended (cannot add cards, checks disabled)', icon: 'fa-ban' }, { id: 'None', label: 'Reset (Discord Sync)', desc: 'Remove manual override, sync with Discord roles', icon: 'fa-rotate' }] as opt}
					<button
						type="button"
						class="tier-choice-btn tier-btn-{opt.id.toLowerCase()}"
						class:selected={selectedTier.toLowerCase() === opt.id.toLowerCase()}
						on:click={() => (selectedTier = opt.id)}
					>
						<i class="fa-solid {opt.icon}"></i>
						<div class="tier-choice-label">
							<span class="tier-choice-name">{opt.label}</span>
							<span class="tier-choice-desc">{opt.desc}</span>
						</div>
						{#if selectedTier.toLowerCase() === opt.id.toLowerCase()}
							<i class="fa-solid fa-circle-check check-icon"></i>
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
					<i class="fa-solid {isUpdatingTier ? 'fa-spinner fa-spin' : 'fa-check'}"></i>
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
			<div class="modal-icon-badge tier">
				<i class="fa-regular fa-note-sticky"></i>
			</div>
			<h3 id="admin-notes-dialog-title">Admin User Notes</h3>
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
					<i class="fa-solid {isUpdatingNotes ? 'fa-spinner fa-spin' : 'fa-check'}"></i>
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
						<i class="fa-solid fa-skull"></i>
					</div>
					<div>
						<h3 id="admin-poison-dialog-title">Poison Queue: {activePoisonQueue.name}-poison</h3>
						<span class="modal-subtitle"
							>Dead-letter messages that failed execution multiple times</span
						>
					</div>
				</div>
				<button class="modal-close-icon-btn" on:click={closePoisonModal} title="Close">
					<i class="fa-solid fa-xmark"></i>
				</button>
			</div>

			{#if poisonFeedback}
				<div class="poison-feedback-banner {poisonFeedback.type}">
					<i
						class="fa-solid {poisonFeedback.type === 'error'
							? 'fa-circle-exclamation'
							: 'fa-circle-check'}"
					></i>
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
					<i class="fa-solid fa-shield-halved"></i>
					<p>No messages currently in poison queue.</p>
				</div>
			{:else}
				<div class="poison-messages-list">
					{#each poisonMessages as msg, idx}
						<div class="poison-message-card">
							<div class="poison-msg-header">
								<span class="poison-msg-id"
									><i class="fa-solid fa-envelope"></i> Msg #{idx + 1} ({msg.id || 'N/A'})</span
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
						<i class="fa-solid {poisonActionLoading ? 'fa-spinner fa-spin' : 'fa-trash'}"></i>
						<span>Purge All</span>
					</button>
					<button
						class="replay-action-btn"
						on:click={() => handleReplayPoison(activePoisonQueue.name)}
						disabled={poisonActionLoading || poisonMessages.length === 0}
						title="Re-enqueue all poison messages back to active queue"
					>
						<i
							class="fa-solid {poisonActionLoading
								? 'fa-spinner fa-spin'
								: 'fa-arrow-rotate-right'}"
						></i>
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
			<div class="modal-icon-badge danger">
				<i class="fa-solid fa-trash-can"></i>
			</div>
			<h3 id="admin-clear-poison-dialog-title">Purge Poison Queue</h3>
			<p>
				Are you sure you want to permanently clear all poison messages for <strong
					class="delete-user-id">{poisonQueueToClear}-poison</strong
				>?
			</p>
			<p class="modal-subtext">
				This action is irreversible and discards all dead-letter messages in this queue.
			</p>

			<div class="modal-buttons">
				<button class="cancel-btn" on:click={closeClearPoisonModal} disabled={poisonActionLoading}>
					Cancel
				</button>
				<button
					class="confirm-btn"
					on:click={() => handleClearPoison(poisonQueueToClear)}
					disabled={poisonActionLoading}
				>
					<i class="fa-solid {poisonActionLoading ? 'fa-spinner fa-spin' : 'fa-trash-can'}"></i>
					<span>{poisonActionLoading ? 'Purging...' : 'Yes, Purge Queue'}</span>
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
		background: rgba(0, 0, 0, 0.65);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		animation: fadeIn 0.2s ease-out;
	}

	.modal {
		background: var(--color-bg-elevated);
		padding: 2rem;
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-lg);
		max-width: 480px;
		width: 100%;
		border: 1px solid var(--color-border);
		animation: scaleIn 0.2s ease-out;
		text-align: center;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.modal-icon-badge {
		width: 52px;
		height: 52px;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.5rem;
		margin-bottom: 1.25rem;
	}

	.modal-icon-badge.danger {
		background: var(--color-error-bg);
		color: var(--color-error);
		border: 1px solid var(--color-error-border);
	}

	.modal-icon-badge.tier {
		background: var(--color-etherium-bg);
		color: var(--color-etherium);
		border: 1px solid var(--color-etherium-border);
	}

	.modal-icon-badge.danger.small {
		width: 38px;
		height: 38px;
		font-size: 1.15rem;
		margin-bottom: 0;
	}

	.modal h3 {
		margin: 0 0 0.5rem 0;
		color: var(--color-text-primary);
		font-size: 1.25rem;
		font-weight: 700;
	}

	.modal p {
		margin: 0.25rem 0;
		color: var(--color-text-secondary);
		line-height: 1.5;
		font-size: 0.95rem;
	}

	.delete-user-id {
		color: var(--color-text-primary);
		font-family: var(--font-mono);
		word-break: break-all;
	}

	.modal-subtext {
		font-size: 0.85rem !important;
		color: var(--color-text-muted) !important;
		margin-top: 0.5rem !important;
	}

	.modal-buttons {
		display: flex;
		gap: 0.75rem;
		margin-top: 1.75rem;
		width: 100%;
		justify-content: flex-end;
	}

	.cancel-btn {
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		border: 1px solid var(--color-border);
		padding: 0.65rem 1.25rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		transition: all var(--transition-fast);
		font-weight: 600;
		font-size: 0.9rem;
		flex: 1;
	}

	.cancel-btn:hover {
		background-color: var(--color-bg-hover);
		border-color: var(--color-border-hover);
	}

	.confirm-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		background: var(--color-error);
		color: var(--color-text-on-error);
		border: 1px solid var(--color-error);
		padding: 0.65rem 1.25rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		transition: opacity var(--transition-fast);
		font-weight: 600;
		font-size: 0.9rem;
		flex: 1;
	}

	.confirm-btn:hover:not(:disabled) {
		opacity: 0.9;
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
		gap: 0.65rem;
		width: 100%;
		margin: 1.25rem 0 0.5rem 0;
	}

	.tier-choice-btn {
		display: flex;
		align-items: center;
		gap: 0.85rem;
		padding: 0.85rem 1rem;
		border-radius: var(--radius-md);
		background: var(--color-bg-secondary);
		border: 2px solid var(--color-border);
		color: var(--color-text-primary);
		cursor: pointer;
		text-align: left;
		transition: all var(--transition-fast);
		width: 100%;
	}

	.tier-choice-btn i {
		font-size: 1.2rem;
		width: 24px;
		text-align: center;
	}

	.tier-choice-label {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		flex: 1;
	}

	.tier-choice-name {
		font-weight: 700;
		font-size: 0.95rem;
	}

	.tier-choice-desc {
		font-size: 0.78rem;
		color: var(--color-text-secondary);
	}

	.tier-choice-btn .check-icon {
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
		border-color: var(--color-etherium);
		background: var(--color-etherium-bg);
	}

	.tier-choice-btn.tier-btn-legacy i {
		color: var(--color-etherium);
	}

	.tier-choice-btn.tier-btn-premium.selected {
		border-color: var(--color-primary);
		background: var(--color-primary-alpha);
	}

	.tier-choice-btn.tier-btn-premium i {
		color: var(--color-primary);
	}

	.tier-choice-btn.tier-btn-basic.selected {
		border-color: var(--color-text-muted);
		background: var(--color-bg-hover);
	}

	.tier-choice-btn.tier-btn-basic i {
		color: var(--color-text-secondary);
	}

	.tier-choice-btn.tier-btn-banned.selected {
		border-color: var(--color-error);
		background: var(--color-error-bg);
	}

	.tier-choice-btn.tier-btn-banned i {
		color: var(--color-error);
	}

	.save-tier-btn {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.save-tier-btn:hover:not(:disabled) {
		background-color: var(--color-primary-dark);
		border-color: var(--color-primary-dark);
		opacity: 1;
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

	.poison-empty-wrap i {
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
