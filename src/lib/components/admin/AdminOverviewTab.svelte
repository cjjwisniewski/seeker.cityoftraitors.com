<script>
	import Icon from '$lib/components/Icon.svelte';

	export let loading = true;
	export let totalUsers = 0;
	export let totalItems = 0;
	export let totalQueuedMessages = 0;
	export let totalPoisonMessages = 0;
	export let systemStatus = null;
	export let userTables = [];
	export let tierCounts = { all: 0, basic: 0, premium: 0, legacy: 0, banned: 0, paused: 0 };
	export let marketplaceAdoption = [];
	export let formatDuration;
	export let onNavigateTab = () => {};

	function formatCompactCount(n) {
		const v = Number(n || 0);
		if (!Number.isFinite(v)) return '0';
		if (v >= 1000000) return `${(v / 1000000).toFixed(2)}M`;
		if (v >= 10000) return `${(v / 1000).toFixed(0)}K`;
		if (v >= 1000) return `${(v / 1000).toFixed(1)}K`;
		return String(v);
	}

	function formatAgeCompact(isoStr) {
		if (!isoStr) return 'never';
		const t = new Date(isoStr).getTime();
		if (!Number.isFinite(t)) return 'unknown';
		const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
		if (mins < 60) return `${mins}m ago`;
		const hrs = mins / 60;
		if (hrs < 48) return `${hrs.toFixed(1)}h ago`;
		return `${(hrs / 24).toFixed(1)}d ago`;
	}

	$: active7d = userTables.filter((u) => {
		if (!u.lastAccessed) return false;
		const t = new Date(u.lastAccessed).getTime();
		return Number.isFinite(t) && Date.now() - t <= 7 * 86400000;
	}).length;

	$: active30d = userTables.filter((u) => {
		if (!u.lastAccessed) return false;
		const t = new Date(u.lastAccessed).getTime();
		return Number.isFinite(t) && Date.now() - t <= 30 * 86400000;
	}).length;

	$: avgCardsPerUser = totalUsers > 0 ? (totalItems / totalUsers).toFixed(1) : '0';

	$: catalogInfo = systemStatus?.catalog || null;
	$: catalogAgeHours = catalogInfo?.generated_at
		? (Date.now() - new Date(catalogInfo.generated_at).getTime()) / 3600000
		: null;
	$: catalogStale = catalogAgeHours !== null && catalogAgeHours > 36;

	$: cmFleet = systemStatus?.cardmarket_fleet || null;
	$: degradedWorkers = (systemStatus?.workers || []).filter((w) =>
		['offline', 'paused', 'stale'].includes(String(w.status || '').toLowerCase())
	);
	$: failedProbes = (systemStatus?.functions || []).filter((f) => f.status !== 'running');
	$: pausedQueues = (systemStatus?.queues || []).filter((q) => Boolean(q.paused));

	$: needsAttention =
		totalPoisonMessages > 0 ||
		degradedWorkers.length > 0 ||
		failedProbes.length > 0 ||
		pausedQueues.length > 0 ||
		catalogStale;

	$: stateLower = String(systemStatus?.state || 'unknown').toLowerCase();

	$: sortedMarketplaces = [...marketplaceAdoption].sort((a, b) => {
		const estDiff = Number(b.estSeconds || 0) - Number(a.estSeconds || 0);
		if (estDiff !== 0) return estDiff;
		return Number(b.items || 0) - Number(a.items || 0);
	});

	$: maxMkItems = Math.max(1, ...sortedMarketplaces.map((m) => Number(m.items || 0)));

	$: tierPills = [
		{ key: 'legacy', label: 'Legacy', count: tierCounts.legacy, cls: 'tier-legacy' },
		{ key: 'premium', label: 'Premium', count: tierCounts.premium, cls: 'tier-premium' },
		{ key: 'basic', label: 'Basic', count: tierCounts.basic, cls: 'tier-basic' },
		{ key: 'paused', label: 'Paused', count: tierCounts.paused, cls: 'tier-paused' },
		{ key: 'banned', label: 'Banned', count: tierCounts.banned, cls: 'tier-banned' }
	];
</script>

<section class="admin-section">
	<div class="section-title-row">
		<div class="section-title-icon">
			<Icon name="pie-chart" />
		</div>
		<h2>Platform Overview</h2>
	</div>

	{#if loading}
		<div class="section-loading">
			<div class="loading-spinner small"></div>
			<span>Calculating platform metrics...</span>
		</div>
	{:else}
		{#if needsAttention}
			<div class="attention-strip" role="status">
				<div class="attention-copy">
					<Icon name="alert-triangle" />
					<span>
						{#if totalPoisonMessages > 0}
							{totalPoisonMessages} poison queue message{totalPoisonMessages === 1 ? '' : 's'}
						{:else if degradedWorkers.length > 0}
							{degradedWorkers.length} worker{degradedWorkers.length === 1 ? '' : 's'} degraded
						{:else if failedProbes.length > 0}
							{failedProbes.length} core probe{failedProbes.length === 1 ? '' : 's'} failing
						{:else if pausedQueues.length > 0}
							{pausedQueues.length} queue{pausedQueues.length === 1 ? '' : 's'} paused
						{:else if catalogStale}
							Listing catalog is {catalogAgeHours.toFixed(0)}h old
						{/if}
					</span>
				</div>
				<button type="button" class="jump-btn" on:click={() => onNavigateTab('health')}>
					<span>Open System Health</span>
					<Icon name="arrow-right" />
				</button>
			</div>
		{/if}

		<!-- Executive KPI Strip -->
		<div class="kpi-grid">
			<div class="stat-card">
				<div class="stat-card-header">
					<span class="stat-title">Users</span>
					<Icon name="users" class="stat-icon" />
				</div>
				<div class="stat-value">{totalUsers}</div>
				<div class="stat-sub">{active7d} active 7d &bull; {active30d} active 30d</div>
			</div>

			<div class="stat-card">
				<div class="stat-card-header">
					<span class="stat-title">Tracked Cards</span>
					<Icon name="layers" class="stat-icon" />
				</div>
				<div class="stat-value">{totalItems.toLocaleString()}</div>
				<div class="stat-sub">Avg {avgCardsPerUser} cards per user</div>
			</div>

			<div class="stat-card" class:warn-card={catalogStale}>
				<div class="stat-card-header">
					<span class="stat-title">Listing Catalog</span>
					<Icon name="tag" class="stat-icon" />
				</div>
				<div class="stat-value">
					{catalogInfo?.available ? formatCompactCount(catalogInfo.total_items) : '—'}
				</div>
				<div class="stat-sub">
					{#if catalogInfo?.available}
						{formatAgeCompact(catalogInfo.generated_at)}{#if catalogInfo.history}
							&bull; {catalogInfo.history.completed_count}/{catalogInfo.history.total_langs} history{/if}
					{:else}
						Manifest unavailable
					{/if}
				</div>
			</div>

			<button
				type="button"
				class="stat-card interactive"
				class:alert-card={totalPoisonMessages > 0 || stateLower === 'error'}
				class:warn-card={stateLower === 'degraded' && totalPoisonMessages === 0}
				on:click={() => onNavigateTab('health')}
			>
				<div class="stat-card-header">
					<span class="stat-title">Platform Health</span>
					<Icon
						name={totalPoisonMessages > 0 || stateLower === 'error'
							? 'alert-triangle'
							: 'shield-halved'}
						class="stat-icon {totalPoisonMessages > 0 || stateLower === 'error'
							? 'poison'
							: 'health'}"
					/>
				</div>
				<div class="stat-value state-text">
					{stateLower === 'running'
						? 'Healthy'
						: stateLower === 'degraded'
							? 'Degraded'
							: stateLower === 'error'
								? 'Error'
								: 'Unknown'}
				</div>
				<div class="stat-sub">
					{totalQueuedMessages} queued &bull; {totalPoisonMessages} poison{#if cmFleet}
						&bull; {cmFleet.healthy_workers}/{cmFleet.worker_count} CM{/if}
				</div>
			</button>
		</div>

		<!-- Clickable Tier & Status Breakdown -->
		<div class="subsection">
			<div class="subsection-header-row">
				<h3 class="subsection-title">Audience Breakdown</h3>
				<span class="subsection-hint">Click a segment to filter Users</span>
			</div>
			<div class="tier-strip">
				{#each tierPills as seg (seg.key)}
					<button
						type="button"
						class="tier-seg-card {seg.cls}"
						on:click={() => onNavigateTab('users', seg.key)}
					>
						<span class="tier-seg-label">{seg.label}</span>
						<span class="tier-seg-count">{seg.count}</span>
					</button>
				{/each}
			</div>
		</div>

		<!-- Marketplace Adoption & Scan Bottlenecks Table -->
		<div class="subsection">
			<div class="subsection-header-row">
				<h3 class="subsection-title">Marketplace Load &amp; Scan Estimates</h3>
				<span class="subsection-hint">Sorted by estimated cycle time</span>
			</div>
			<div class="table-wrap">
				<table class="ov-table">
					<thead>
						<tr>
							<th>Marketplace</th>
							<th class="num">Users</th>
							<th class="num">Cards</th>
							<th class="bar-col">Load</th>
							<th class="num">Rate</th>
							<th class="num">Est. Time</th>
						</tr>
					</thead>
					<tbody>
						{#each sortedMarketplaces as mk (mk.key)}
							<tr>
								<td>
									<div class="mk-cell">
										<Icon name={mk.iconClass} class="mk-icon {mk.badgeClass}" />
										<span class="mk-name">{mk.label}</span>
									</div>
								</td>
								<td class="num mono">{mk.users}</td>
								<td class="num mono">{mk.items}</td>
								<td class="bar-col">
									<div class="load-track" aria-hidden="true">
										<div
											class="load-fill {mk.badgeClass}"
											style="width: {Math.max(
												mk.items > 0 ? 4 : 0,
												Math.round((Number(mk.items || 0) / maxMkItems) * 100)
											)}%"
										></div>
									</div>
								</td>
								<td
									class="num mono muted"
									title={mk.isLiveRate ? 'Live worker telemetry' : 'Static baseline estimate'}
								>
									{mk.secPerCard}s{mk.isLiveRate ? '*' : ''}
								</td>
								<td class="num mono strong">{formatDuration(mk.estSeconds)}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{/if}
</section>

<style>
	.attention-strip {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
		padding: 0.75rem 1rem;
		margin-bottom: 1.25rem;
		background: var(--color-warning-bg);
		border: 1px solid var(--color-warning-border);
		border-radius: var(--radius-md);
		color: var(--color-text-primary);
		font-size: 0.86rem;
		font-weight: 600;
	}
	.attention-copy {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--color-warning);
	}
	.jump-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.32rem 0.7rem;
		border-radius: var(--radius-sm);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
		font-size: 0.78rem;
		font-weight: 600;
		cursor: pointer;
	}
	.jump-btn:hover {
		border-color: var(--color-primary);
		color: var(--color-primary);
	}

	.kpi-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(205px, 1fr));
		gap: 0.85rem;
		margin-bottom: 1.5rem;
	}

	.stat-card {
		padding: 1.05rem 1.15rem;
		background: var(--color-bg-secondary);
		border-radius: var(--radius-md);
		border: 1px solid var(--color-border);
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		text-align: left;
	}
	.stat-card.interactive {
		cursor: pointer;
		transition: border-color var(--transition-fast);
	}
	.stat-card.interactive:hover {
		border-color: var(--color-primary);
	}
	.stat-card.alert-card {
		border-color: var(--color-error-border);
		background: var(--color-error-bg);
	}
	.stat-card.warn-card {
		border-color: var(--color-warning-border);
		background: var(--color-warning-bg);
	}

	.stat-card-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	.stat-title {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		text-transform: uppercase;
		color: var(--color-text-secondary);
		font-weight: 700;
		letter-spacing: 0.05em;
	}
	.stat-card-header :global(.stat-icon) {
		font-size: 0.95rem;
		color: var(--color-text-muted);
	}
	.stat-card-header :global(.stat-icon.health) {
		color: var(--color-success);
	}
	.stat-card-header :global(.stat-icon.poison) {
		color: var(--color-error);
	}
	.stat-value {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 1.65rem;
		font-weight: 700;
		color: var(--color-text-primary);
		letter-spacing: -0.02em;
	}
	.stat-value.state-text {
		font-size: 1.35rem;
	}
	.stat-sub {
		font-size: 0.75rem;
		color: var(--color-text-secondary);
		font-family: var(--font-mono);
	}

	.subsection-header-row {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.75rem;
		flex-wrap: wrap;
	}
	.subsection-hint {
		font-size: 0.76rem;
		color: var(--color-text-muted);
		font-weight: 500;
	}

	.tier-strip {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
		gap: 0.65rem;
	}
	.tier-seg-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0.65rem 0.85rem;
		border-radius: var(--radius-md);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		cursor: pointer;
		transition: border-color var(--transition-fast);
	}
	.tier-seg-card:hover {
		border-color: var(--color-primary);
	}
	.tier-seg-label {
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--color-text-secondary);
	}
	.tier-seg-count {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 1rem;
		font-weight: 700;
		color: var(--color-text-primary);
	}
	.tier-seg-card.tier-legacy .tier-seg-count {
		color: var(--color-etherium);
	}
	.tier-seg-card.tier-banned .tier-seg-count {
		color: var(--color-error);
	}
	.tier-seg-card.tier-paused .tier-seg-count {
		color: var(--color-warning);
	}

	.table-wrap {
		overflow-x: auto;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-bg-secondary);
	}
	.ov-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.84rem;
	}
	.ov-table th,
	.ov-table td {
		padding: 0.58rem 0.8rem;
		text-align: left;
		border-bottom: 1px solid var(--color-border);
		white-space: nowrap;
	}
	.ov-table tbody tr:last-child td {
		border-bottom: none;
	}
	.ov-table thead th {
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-secondary);
		font-weight: 700;
		background: var(--color-bg-hover);
	}
	.ov-table .num {
		text-align: right;
	}
	.ov-table .bar-col {
		width: 140px;
	}
	.mk-cell {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.mk-cell :global(.mk-icon) {
		font-size: 0.9rem;
		color: var(--color-primary);
		flex-shrink: 0;
	}
	.mk-cell :global(.mk-icon.cardmarket) {
		color: var(--color-etherium);
	}
	.mk-name {
		font-weight: 600;
		color: var(--color-text-primary);
	}
	.load-track {
		height: 6px;
		border-radius: var(--radius-xs);
		background: var(--color-bg-hover);
		overflow: hidden;
	}
	.load-fill {
		height: 100%;
		border-radius: var(--radius-xs);
		background: var(--color-primary);
	}
	.load-fill.cardmarket {
		background: var(--color-etherium);
	}
	.mono {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	.strong {
		font-weight: 700;
		color: var(--color-text-primary);
	}
	.muted {
		color: var(--color-text-secondary);
	}
</style>
