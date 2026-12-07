<script>
	export let user;
	export let token = null;
	export let isDemo = false;
	export let userIdChunks = [];
	export let copiedUserId = false;
	export let demoResetDone = false;
	export let copyUserId;
	export let onResetDemo;
	export let onRequestDelete;
</script>

<!-- Section 1: Account Information -->
<section class="profile-section">
	<div class="section-title-row">
		<div class="section-title-icon">
			<i class="fa-solid fa-id-card"></i>
		</div>
		<h2>Account Information</h2>
	</div>
	<div class="info-grid">
		<div class="info-card">
			<span class="info-label">Username</span>
			<span class="info-value">{user.username || 'N/A'}</span>
		</div>
		{#if user.globalName || user.global_name}
			<div class="info-card">
				<span class="info-label">Display Name</span>
				<span class="info-value">{user.globalName || user.global_name}</span>
			</div>
		{/if}
		<div class="info-card">
			<span class="info-label">Membership Tier</span>
			<div class="info-value">
				<span class="tier-badge tier-{(user.membershipTier || 'Basic').toLowerCase()}">
					<i
						class="fa-solid {user.membershipTier === 'Legacy'
							? 'fa-crown'
							: user.membershipTier === 'Premium'
								? 'fa-gem'
								: (user.membershipTier || '').toLowerCase() === 'banned'
									? 'fa-ban'
									: 'fa-certificate'}"
					></i>
					{user.membershipTier || 'Basic'}
				</span>
			</div>
		</div>
		<div class="info-card id-card">
			<div class="id-header">
				<span class="info-label">User ID</span>
				<button
					type="button"
					class="copy-id-btn"
					on:click={copyUserId}
					title="Copy Discord User ID"
				>
					<i class="fa-solid {copiedUserId ? 'fa-check' : 'fa-copy'}"></i>
					<span>{copiedUserId ? 'Copied' : 'Copy'}</span>
				</button>
			</div>
			<div class="user-id-pill">
				{#each userIdChunks as chunk}
					<span class="id-chunk">{chunk}</span>
				{/each}
				{#if userIdChunks.length === 0}
					<span>{user?.id || 'N/A'}</span>
				{/if}
			</div>
		</div>
	</div>
</section>

<!-- Section 4: Danger Zone / Demo Sandbox Reset -->
<section class="profile-section danger-zone">
	<div class="section-title-row">
		<div class="section-title-icon danger">
			<i class="fa-solid fa-triangle-exclamation"></i>
		</div>
		<h2>{isDemo ? 'Demo Sandbox Controls' : 'Danger Zone'}</h2>
	</div>
	<div class="danger-content">
		{#if isDemo}
			<div class="danger-item">
				<div class="danger-info">
					<span class="danger-title">Reset Demo Data</span>
					<span class="danger-desc"
						>Restore the 12 curated demo cards, sample Discord alerts, and default sandbox settings
						in local storage.</span
					>
				</div>
				<button class="delete-btn" on:click={onResetDemo}>
					<i class="fa-solid fa-rotate-left"></i>
					<span>{demoResetDone ? 'Demo Reset!' : 'Reset Demo Data'}</span>
				</button>
			</div>
		{:else}
			<div class="danger-item">
				<div class="danger-info">
					<span class="danger-title">Delete Account</span>
					<span class="danger-desc"
						>Permanently remove your account and all associated seeking cards and preferences from
						Seeker.</span
					>
				</div>
				<button
					class="delete-btn"
					on:click={onRequestDelete}
					disabled={!token || !user}
					title={!token || !user
						? 'Cannot delete account: Authentication missing.'
						: 'Delete your account'}
				>
					<i class="fa-solid fa-trash-can"></i>
					<span>Delete Account</span>
				</button>
			</div>
		{/if}
	</div>
</section>

<style>
	.info-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
		gap: 0.85rem;
	}

	.info-card {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 0.85rem 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		transition: border-color var(--transition-fast);
	}

	.info-card:hover {
		border-color: var(--color-border-hover);
	}

	.info-card.id-card {
		grid-column: 1 / -1;
	}

	.id-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.info-label {
		color: var(--color-text-secondary);
		font-size: 0.75rem;
		text-transform: uppercase;
		font-weight: 600;
		letter-spacing: 0.05em;
	}

	.info-value {
		color: var(--color-text-primary);
		font-weight: 600;
		font-size: 0.95rem;
		word-break: break-word;
	}

	.user-id-pill {
		display: inline-flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem 0.5rem;
		background: var(--color-bg-hover, rgba(0, 0, 0, 0.05));
		border: 1px solid var(--color-border);
		padding: 0.35rem 0.75rem;
		border-radius: var(--radius-sm);
		font-family: var(--font-mono);
		font-size: 0.88rem;
		font-weight: 600;
		color: var(--color-text-primary);
		width: fit-content;
		max-width: 100%;
		box-sizing: border-box;
		letter-spacing: 0.02em;
	}

	.id-chunk {
		letter-spacing: 0.05em;
	}

	.copy-id-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		background: transparent;
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		font-size: 0.75rem;
		font-weight: 600;
		padding: 0.2rem 0.55rem;
		border-radius: var(--radius-xs);
		cursor: pointer;
		transition: all var(--transition-fast);
	}

	.copy-id-btn:hover {
		color: var(--color-primary);
		border-color: var(--color-primary);
		background: var(--color-primary-alpha);
	}

	.danger-zone {
		border: 1px solid var(--color-error-border);
		background: var(--color-error-bg);
	}

	.danger-zone .section-title-row {
		border-bottom-color: var(--color-error-border);
	}

	.danger-zone h2 {
		color: var(--color-error);
	}

	.danger-item {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		align-items: center;
		gap: 1.25rem;
		padding: 0.5rem 0;
	}

	.danger-info {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		flex-grow: 1;
	}

	.danger-title {
		color: var(--color-error);
		font-size: 1rem;
		font-weight: 600;
	}

	.danger-desc {
		color: var(--color-text-secondary);
		font-size: 0.85rem;
		line-height: 1.45;
	}

	.delete-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		background-color: var(--color-error-bg);
		color: var(--color-error);
		border: 1px solid var(--color-error-border);
		padding: 0.6rem 1.15rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		transition: all var(--transition-fast);
		white-space: nowrap;
		font-weight: 600;
		font-size: 0.9rem;
	}

	.delete-btn:hover:not(:disabled) {
		background-color: var(--color-error);
		border-color: var(--color-error);
		color: var(--color-text-on-error);
	}

	.delete-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	@media (max-width: 640px) {
		.delete-btn {
			width: 100%;
			justify-content: center;
		}
	}
</style>
