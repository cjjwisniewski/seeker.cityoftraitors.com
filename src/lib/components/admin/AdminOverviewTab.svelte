<script>
	export let loading = true;
	export let totalUsers = 0;
	export let totalItems = 0;
	export let totalQueuedMessages = 0;
	export let totalPoisonMessages = 0;
	export let systemStatus = null;
	export let marketplaceAdoption = [];
	export let formatDuration;
</script>

<section class="admin-section">
	<div class="section-title-row">
		<i class="fa-solid fa-chart-pie section-title-icon" aria-hidden="true"></i>
		<h2>Overview Statistics</h2>
	</div>

	{#if loading}
		<div class="section-loading">
			<div class="loading-spinner small"></div>
			<span>Calculating stats...</span>
		</div>
	{:else}
		<div class="kpi-grid">
			<div class="stat-card">
				<div class="stat-card-header">
					<span class="stat-title">Total Users</span>
					<i class="fa-solid fa-users stat-icon" aria-hidden="true"></i>
				</div>
				<div class="stat-value">{totalUsers}</div>
				<div class="stat-sub">Registered accounts</div>
			</div>

			<div class="stat-card">
				<div class="stat-card-header">
					<span class="stat-title">Tracked Cards</span>
					<i class="fa-solid fa-layer-group stat-icon" aria-hidden="true"></i>
				</div>
				<div class="stat-value">{totalItems}</div>
				<div class="stat-sub">Across all seeking lists</div>
			</div>

			<div class="stat-card">
				<div class="stat-card-header">
					<span class="stat-title">Queued Checks</span>
					<i class="fa-solid fa-list-check stat-icon" aria-hidden="true"></i>
				</div>
				<div class="stat-value">{totalQueuedMessages}</div>
				<div class="stat-sub">Active across {systemStatus?.queues?.length || 0} queues</div>
			</div>

			<div class="stat-card">
				<div class="stat-card-header">
					<span class="stat-title">Poison Queue</span>
					<i
						class="fa-solid {totalPoisonMessages > 0
							? 'fa-skull-crossbones stat-icon poison'
							: 'fa-shield-halved stat-icon health'}"
						aria-hidden="true"
					></i>
				</div>
				<div class="stat-value">{totalPoisonMessages}</div>
				<div class="stat-sub">
					{totalPoisonMessages > 0 ? 'Needs inspection' : 'All queues clean'}
				</div>
			</div>
		</div>

		<div class="subsection">
			<div class="subsection-header-row">
				<h3 class="subsection-title">Marketplace Adoption &amp; Est. Scan Time</h3>
				<span class="subsection-hint">Based on enabled user lists</span>
			</div>
			<div class="marketplace-grid">
				{#each marketplaceAdoption as mk}
					<div class="mk-stat-card">
						<div class="mk-stat-top">
							<div class="mk-stat-identity">
								<i class="{mk.iconClass} mk-icon {mk.badgeClass}" aria-hidden="true"></i>
								<span class="mk-stat-name">{mk.label}</span>
							</div>
							<span class="mk-stat-time">{formatDuration(mk.estSeconds)}</span>
						</div>
						<div class="mk-stat-meta">
							<span
								>{mk.users}
								{mk.users === 1 ? 'user' : 'users'} &bull; {mk.items} cards</span
							>
							<span>@{mk.secPerCard}s/card</span>
						</div>
					</div>
				{/each}
			</div>
		</div>
	{/if}
</section>

<style>
	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
		gap: 1rem;
		margin-bottom: 1.5rem;
	}

	.subsection-header-row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.85rem;
		flex-wrap: wrap;
	}

	.subsection-hint {
		font-size: 0.78rem;
		color: var(--color-text-muted);
		font-weight: 500;
	}

	.marketplace-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
		gap: 0.75rem;
	}

	.mk-stat-card {
		padding: 0.9rem 1rem;
		background: var(--color-bg-secondary);
		border-radius: var(--radius-md);
		border: 1px solid var(--color-border);
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}

	.mk-stat-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	.mk-stat-identity {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		min-width: 0;
	}

	.mk-icon {
		font-size: 0.9rem;
		color: var(--color-primary);
		flex-shrink: 0;
	}

	.mk-icon.cardmarket {
		color: var(--color-etherium);
	}

	.mk-stat-name {
		font-size: 0.875rem;
		font-weight: 600;
		color: var(--color-text-primary);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.mk-stat-time {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.95rem;
		font-weight: 700;
		color: var(--color-text-primary);
		white-space: nowrap;
	}

	.mk-stat-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.74rem;
		color: var(--color-text-muted);
		font-weight: 500;
	}

	.stat-card {
		padding: 1.15rem;
		background: var(--color-bg-secondary);
		border-radius: var(--radius-md);
		border: 1px solid var(--color-border);
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.stat-card-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.stat-title {
		font-family: var(--font-mono);
		font-size: 0.74rem;
		text-transform: uppercase;
		color: var(--color-text-secondary);
		font-weight: 600;
		letter-spacing: 0.05em;
	}

	.stat-icon {
		font-size: 0.9rem;
		color: var(--color-text-muted);
	}

	.stat-icon.health {
		color: var(--color-success);
	}

	.stat-icon.poison {
		color: var(--color-error);
	}

	.stat-value {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 1.75rem;
		font-weight: 700;
		color: var(--color-text-primary);
		letter-spacing: -0.02em;
	}

	.stat-sub {
		font-size: 0.775rem;
		color: var(--color-text-muted);
		font-weight: 500;
	}
</style>
