<script>
	import Icon from '$lib/components/Icon.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';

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

	const TIER_OPTIONS = [
		{ id: 'Basic', label: 'Basic', desc: 'Free tier (25 cards)', icon: 'award' },
		{ id: 'Premium', label: 'Premium', desc: '150 cards, all marketplaces', icon: 'gem' },
		{ id: 'Legacy', label: 'Legacy', desc: 'Unlimited cards', icon: 'crown' },
		{ id: 'Banned', label: 'Banned', desc: 'Suspended, checks disabled', icon: 'ban' },
		{
			id: 'None',
			label: 'Reset (Discord Sync)',
			desc: 'Remove override, sync Discord roles',
			icon: 'refresh'
		}
	];
</script>

<!-- Delete User Modal -->
<Modal
	open={showDeleteModal}
	title="Delete User Account"
	maxWidth="440px"
	zIndex={2000}
	showCloseButton={false}
	closeDisabled={isDeletingUser}
	onClose={closeDeleteModal}
>
	{#if userToDelete}
		{@const targetId = typeof userToDelete === 'string' ? userToDelete : userToDelete.userId}
		{@const targetName =
			typeof userToDelete === 'object' ? userToDelete.globalName || userToDelete.username : null}
		{@const targetHandle =
			typeof userToDelete === 'object' && userToDelete.username
				? `@${userToDelete.username}`
				: null}
		{@const targetCount = typeof userToDelete === 'object' ? (userToDelete.itemCount ?? 0) : null}
		{@const targetTier =
			typeof userToDelete === 'object' ? userToDelete.membershipTier || 'Basic' : null}
		<p class="modal-desc">
			Permanently delete
			{#if targetName}
				<strong>{targetName}</strong>
				{#if targetHandle && targetHandle !== `@${targetName}`}
					<span class="delete-user-handle">({targetHandle})</span>
				{/if}
			{:else}
				<strong class="delete-user-id">{targetId}</strong>
			{/if}
			and all of their seeking list cards? This cannot be undone.
		</p>
		{#if targetName}
			<div class="delete-user-summary">
				<span
					><span class="summary-label">ID:</span>
					<code class="delete-user-id">{targetId}</code></span
				>
				<span><span class="summary-label">Tier:</span> {targetTier}</span>
				<span>
					<span class="summary-label">Cards:</span>
					{targetCount}
					{targetCount === 1 ? 'card' : 'cards'}
				</span>
			</div>
		{/if}
	{/if}
	<svelte:fragment slot="footer">
		<button
			type="button"
			class="btn btn-secondary"
			on:click={closeDeleteModal}
			disabled={isDeletingUser}
		>
			Cancel
		</button>
		<button
			type="button"
			class="btn btn-danger"
			on:click={handleDeleteAccount}
			disabled={isDeletingUser}
		>
			<Icon name={isDeletingUser ? 'loader' : 'trash'} spin={isDeletingUser} />
			<span>{isDeletingUser ? 'Deleting...' : 'Delete Account'}</span>
		</button>
	</svelte:fragment>
</Modal>

<!-- Edit Tier Modal -->
<Modal
	open={Boolean(showTierModal && userToEditTier)}
	title="Membership Tier"
	maxWidth="440px"
	zIndex={2000}
	showCloseButton={false}
	closeDisabled={isUpdatingTier}
	onClose={closeTierModal}
>
	{#if userToEditTier}
		<p class="modal-desc">
			Override tier for <strong class="tier-target-user"
				>{userToEditTier.username || userToEditTier.userId}</strong
			>. Overrides Discord role sync until reset.
		</p>

		<div class="tier-select-options">
			{#each TIER_OPTIONS as opt (opt.id)}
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
	{/if}
	<svelte:fragment slot="footer">
		<button
			type="button"
			class="btn btn-secondary"
			on:click={closeTierModal}
			disabled={isUpdatingTier}
		>
			Cancel
		</button>
		<button
			type="button"
			class="btn btn-primary"
			on:click={handleSaveTier}
			disabled={isUpdatingTier}
		>
			<Icon name={isUpdatingTier ? 'loader' : 'check'} spin={isUpdatingTier} />
			<span>{isUpdatingTier ? 'Saving...' : 'Save Tier'}</span>
		</button>
	</svelte:fragment>
</Modal>

<!-- Edit Admin Notes Modal -->
<Modal
	open={Boolean(showNotesModal && userToEditNotes)}
	title="Admin Notes"
	maxWidth="440px"
	zIndex={2000}
	showCloseButton={false}
	closeDisabled={isUpdatingNotes}
	onClose={closeNotesModal}
>
	{#if userToEditNotes}
		<p class="modal-desc">
			Private notes for <strong class="tier-target-user"
				>{userToEditNotes.globalName || userToEditNotes.username || userToEditNotes.userId}</strong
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
	{/if}
	<svelte:fragment slot="footer">
		<button
			type="button"
			class="btn btn-secondary"
			on:click={closeNotesModal}
			disabled={isUpdatingNotes}
		>
			Cancel
		</button>
		<button
			type="button"
			class="btn btn-primary"
			on:click={handleSaveNotes}
			disabled={isUpdatingNotes}
		>
			<Icon name={isUpdatingNotes ? 'loader' : 'check'} spin={isUpdatingNotes} />
			<span>{isUpdatingNotes ? 'Saving...' : 'Save Note'}</span>
		</button>
	</svelte:fragment>
</Modal>

<!-- Poison Queue Inspector Modal -->
<Modal
	open={Boolean(showPoisonModal && activePoisonQueue)}
	ariaLabel="Poison Queue Inspector"
	maxWidth="780px"
	zIndex={2000}
	closeOnEscape={!showClearPoisonModal}
	closeDisabled={poisonActionLoading}
	onClose={closePoisonModal}
>
	<svelte:fragment slot="header">
		{#if activePoisonQueue}
			<div class="modal-header-title">
				<div class="modal-icon-badge danger small">
					<Icon name="skull" />
				</div>
				<div>
					<h3 class="poison-title">Poison Queue: {activePoisonQueue.name}-poison</h3>
					<span class="modal-subtitle"
						>Dead-letter messages that failed execution multiple times</span
					>
				</div>
			</div>
		{/if}
	</svelte:fragment>

	{#if activePoisonQueue}
		{#if poisonFeedback}
			<div class="alert-banner mini {poisonFeedback.type}" style="margin-bottom: 1rem;">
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
								>{msg.insertion_time || msg.inserted_on
									? new Date(msg.insertion_time || msg.inserted_on).toLocaleString()
									: ''} (Deq: {msg.dequeue_count ?? 'N/A'})</span
							>
						</div>
						<div class="poison-msg-content">
							<pre><code
									>{msg.content == null
										? '(empty)'
										: typeof msg.content === 'string'
											? msg.content
											: JSON.stringify(msg.content, null, 2)}</code
								></pre>
						</div>
					</div>
				{/each}
			</div>
		{/if}
	{/if}

	<svelte:fragment slot="footer">
		<div class="poison-footer-inner">
			<button
				type="button"
				class="btn btn-secondary"
				on:click={closePoisonModal}
				disabled={poisonActionLoading}
			>
				Close
			</button>
			{#if activePoisonQueue}
				<div class="poison-actions-group">
					<button
						type="button"
						class="btn btn-danger"
						on:click={() => requestClearPoison(activePoisonQueue.name)}
						disabled={poisonActionLoading || poisonMessages.length === 0}
						title="Permanently remove all poison messages"
					>
						<Icon name={poisonActionLoading ? 'loader' : 'trash'} spin={poisonActionLoading} />
						<span>Purge All</span>
					</button>
					<button
						type="button"
						class="btn replay-action-btn"
						on:click={() => handleReplayPoison(activePoisonQueue.name)}
						disabled={poisonActionLoading || poisonMessages.length === 0}
						title="Re-enqueue all poison messages back to active queue"
					>
						<Icon name={poisonActionLoading ? 'loader' : 'refresh'} spin={poisonActionLoading} />
						<span>Replay All</span>
					</button>
				</div>
			{/if}
		</div>
	</svelte:fragment>
</Modal>

<!-- Confirm Poison Queue Purge Modal -->
<Modal
	open={Boolean(showClearPoisonModal && poisonQueueToClear)}
	title="Purge Poison Queue"
	maxWidth="440px"
	zIndex={2000}
	showCloseButton={false}
	closeDisabled={poisonActionLoading}
	onClose={closeClearPoisonModal}
>
	<p class="modal-desc">
		Permanently discard all dead-letter messages in <strong class="delete-user-id"
			>{poisonQueueToClear}-poison</strong
		>? This cannot be undone.
	</p>
	<svelte:fragment slot="footer">
		<button
			type="button"
			class="btn btn-secondary"
			on:click={closeClearPoisonModal}
			disabled={poisonActionLoading}
		>
			Cancel
		</button>
		<button
			type="button"
			class="btn btn-danger"
			on:click={() => handleClearPoison(poisonQueueToClear)}
			disabled={poisonActionLoading}
		>
			<Icon name={poisonActionLoading ? 'loader' : 'trash'} spin={poisonActionLoading} />
			<span>{poisonActionLoading ? 'Purging...' : 'Purge Queue'}</span>
		</button>
	</svelte:fragment>
</Modal>

<style>
	.modal-desc {
		margin: 0;
		color: var(--color-text-secondary);
		line-height: 1.45;
		font-size: 0.85rem;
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
	}

	.delete-user-id {
		color: var(--color-text-primary);
		font-family: var(--font-mono);
		word-break: break-all;
	}

	.delete-user-handle {
		color: var(--color-text-muted);
		font-weight: 500;
	}

	.delete-user-summary {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem 1rem;
		margin-top: 0.75rem;
		padding: 0.55rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		font-size: 0.78rem;
		color: var(--color-text-secondary);
	}

	.summary-label {
		color: var(--color-text-muted);
		margin-right: 0.2rem;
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

	.tier-choice-btn.selected,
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
		width: 100%;
	}

	.modal-header-title {
		display: flex;
		align-items: center;
		gap: 0.85rem;
	}

	.poison-title {
		margin: 0;
		font-size: 1.1rem;
		font-weight: 700;
		color: var(--color-text-primary);
	}

	.modal-subtitle {
		font-size: 0.8rem;
		color: var(--color-text-secondary);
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

	.poison-footer-inner {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0.75rem 1rem;
		width: 100%;
	}

	.poison-actions-group {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.65rem;
	}

	.replay-action-btn {
		background: var(--color-warning);
		color: var(--color-text-on-warning);
		border-color: var(--color-warning);
	}

	.replay-action-btn:hover:not(:disabled) {
		opacity: 0.9;
	}
</style>
