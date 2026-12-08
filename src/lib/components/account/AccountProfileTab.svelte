<script>
	import Icon from '$lib/components/Icon.svelte';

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
			<Icon name="id-card" />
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
					<Icon
						name={user.membershipTier === 'Legacy'
							? 'crown'
							: user.membershipTier === 'Premium'
								? 'gem'
								: (user.membershipTier || '').toLowerCase() === 'banned'
									? 'ban'
									: 'award'}
					/>
					{user.membershipTier || 'Basic'}
				</span>
			</div>
		</div>
		<div class="info-card id-card">
			<span class="info-label">User ID</span>
			<div class="id-value-group">
				<div class="user-id-pill">
					{#each userIdChunks as chunk}
						<span class="id-chunk">{chunk}</span>
					{/each}
					{#if userIdChunks.length === 0}
						<span>{user?.id || 'N/A'}</span>
					{/if}
				</div>
				<button
					type="button"
					class="copy-id-btn"
					on:click={copyUserId}
					title="Copy Discord User ID"
				>
					<Icon name={copiedUserId ? 'check' : 'copy'} />
					<span>{copiedUserId ? 'Copied' : 'Copy'}</span>
				</button>
			</div>
		</div>
	</div>
</section>

<!-- Section 4: Danger Zone / Demo Mode Reset -->
<section class="profile-section danger-zone">
	<div class="section-title-row">
		<div class="section-title-icon danger">
			<Icon name="alert-triangle" />
		</div>
		<h2>{isDemo ? 'Demo Mode Controls' : 'Danger Zone'}</h2>
	</div>
	<div class="danger-content">
		{#if isDemo}
			<div class="danger-item">
				<div class="danger-info">
					<span class="danger-title">Reset Demo Data</span>
					<span class="danger-desc"
						>Restore the 12 sample demo cards, sample Discord alerts, and default demo settings in
						local storage.</span
					>
				</div>
				<button class="delete-btn" on:click={onResetDemo}>
					<Icon name="rotate-ccw" />
					<span>{demoResetDone ? 'Demo Reset' : 'Reset Demo Data'}</span>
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
					<Icon name="trash" />
					<span>Delete Account</span>
				</button>
			</div>
		{/if}
	</div>
</section>

<style>
	.info-grid {
		display: flex;
		flex-direction: column;
		gap: 0;
	}

	.info-card {
		background: transparent;
		border: none;
		border-bottom: 1px solid var(--color-border-light);
		border-radius: 0;
		padding: 0.85rem 0.25rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem 1.25rem;
		flex-wrap: wrap;
		transition: background-color var(--transition-fast);
	}

	.info-card:last-child {
		border-bottom: none;
	}

	.info-card:hover {
		background: var(--color-bg-secondary);
	}

	.id-value-group {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.info-label {
		color: var(--color-text-secondary);
		font-size: 0.78rem;
		text-transform: uppercase;
		font-weight: 600;
		letter-spacing: 0.05em;
	}

	.info-value {
		color: var(--color-text-primary);
		font-weight: 600;
		font-size: 0.94rem;
		word-break: break-word;
	}

	.user-id-pill {
		display: inline-flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem 0.5rem;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		padding: 0.3rem 0.65rem;
		border-radius: var(--radius-sm);
		font-family: var(--font-mono);
		font-size: 0.86rem;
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
