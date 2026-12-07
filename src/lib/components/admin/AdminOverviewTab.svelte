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
		<div class="section-title-icon">
			<i class="fa-solid fa-chart-pie"></i>
		</div>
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
					<div class="stat-icon-badge users">
						<i class="fa-solid fa-users"></i>
					</div>
				</div>
				<div class="stat-value">{totalUsers}</div>
				<div class="stat-sub">Registered accounts</div>
			</div>

			<div class="stat-card">
				<div class="stat-card-header">
					<span class="stat-title">Tracked Cards</span>
					<div class="stat-icon-badge items">
						<i class="fa-solid fa-layer-group"></i>
					</div>
				</div>
				<div class="stat-value">{totalItems}</div>
				<div class="stat-sub">Across all wishlists</div>
			</div>

			<div class="stat-card">
				<div class="stat-card-header">
					<span class="stat-title">Queued Checks</span>
					<div class="stat-icon-badge ct">
						<i class="fa-solid fa-list-check"></i>
					</div>
				</div>
				<div class="stat-value">{totalQueuedMessages}</div>
				<div class="stat-sub">Active across {systemStatus?.queues?.length || 0} queues</div>
			</div>

			<div class="stat-card">
				<div class="stat-card-header">
					<span class="stat-title">Poison Queue</span>
					<div class="stat-icon-badge {totalPoisonMessages > 0 ? 'poison' : 'health'}">
						<i
							class="fa-solid {totalPoisonMessages > 0
								? 'fa-skull-crossbones'
								: 'fa-shield-halved'}"
						></i>
					</div>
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
								<div class="stat-icon-badge {mk.badgeClass}">
									<i class={mk.iconClass}></i>
								</div>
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
		transition:
			transform var(--transition-fast),
			border-color var(--transition-fast);
	}

	.mk-stat-card:hover {
		transform: translateY(-1px);
		border-color: var(--color-border-hover);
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
		gap: 0.6rem;
		min-width: 0;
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
		font-size: 1rem;
		font-weight: 700;
		color: var(--color-text-primary);
		white-space: nowrap;
	}

	.mk-stat-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 0.75rem;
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
		transition:
			transform var(--transition-fast),
			border-color var(--transition-fast);
	}

	.stat-card:hover {
		transform: translateY(-2px);
		border-color: var(--color-border-hover);
	}

	.stat-card-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}

	.stat-title {
		font-size: 0.8rem;
		text-transform: uppercase;
		color: var(--color-text-secondary);
		font-weight: 700;
		letter-spacing: 0.04em;
	}

	.stat-icon-badge {
		width: 28px;
		height: 28px;
		border-radius: 7px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.85rem;
	}

	.stat-icon-badge.users {
		background: var(--color-primary-alpha);
		color: var(--color-primary);
	}

	.stat-icon-badge.items,
	.stat-icon-badge.health {
		background: var(--color-success-bg);
		color: var(--color-success);
	}

	.stat-icon-badge.poison {
		background: var(--color-error-bg);
		color: var(--color-error);
	}

	.stat-icon-badge.ct,
	.stat-icon-badge.tcg,
	.stat-icon-badge.manapool,
	.stat-icon-badge.cardkingdom,
	.stat-icon-badge.ebay,
	.stat-icon-badge.himarket,
	.stat-icon-badge.hareruya,
	.stat-icon-badge.ruten {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-primary);
	}

	.stat-icon-badge.ebay {
		font-size: 1.05rem;
	}

	.stat-icon-badge.cardmarket {
		background: var(--color-etherium-bg);
		border: 1px solid var(--color-etherium-border);
		color: var(--color-etherium);
	}

	.stat-value {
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
