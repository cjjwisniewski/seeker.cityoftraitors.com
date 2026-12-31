<script>
	import Icon from '$lib/components/Icon.svelte';

	export let statusLoading = true;
	export let statusError = null;
	export let systemStatus = null;
	export let poisonActionLoading = false;
	export let loadSystemStatus;
	export let formatLocalDate;
	export let openPoisonInspectModal;
	export let handleReplayPoison;
	export let requestClearPoison;
	export let catalogRebuildLoading = false;
	export let catalogRebuildFeedback = null;
	export let handleRebuildCatalog = () => {};
	export let queuePauseLoading = null;
	export let queuePauseFeedback = null;
	export let handleToggleQueuePause = () => {};

	function formatDurationCompact(seconds) {
		const s = Number(seconds);
		if (!Number.isFinite(s) || s < 0) return '0s';
		if (s < 60) return `${s.toFixed(0)}s`;
		if (s < 3600) return `${(s / 60).toFixed(1)}m`;
		return `${(s / 3600).toFixed(2)}h`;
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

	function formatCompactCount(n) {
		const v = Number(n || 0);
		if (!Number.isFinite(v)) return '0';
		if (v >= 1000000) return `${(v / 1000000).toFixed(2)}M`;
		if (v >= 10000) return `${(v / 1000).toFixed(0)}K`;
		if (v >= 1000) return `${(v / 1000).toFixed(1)}K`;
		return String(v);
	}

	function isCardmarketWorker(worker) {
		return worker?.id === 'cardmarket' || String(worker?.id || '').startsWith('cardmarket-');
	}

	$: cardmarketFleet = (() => {
		if (systemStatus?.cardmarket_fleet) return systemStatus.cardmarket_fleet;
		const cmWorkers = (systemStatus?.workers || []).filter(isCardmarketWorker);
		if (cmWorkers.length === 0) return null;
		const healthy = cmWorkers.filter((w) => w.status === 'running' || w.status === 'idle');
		const totalSph = healthy.reduce(
			(sum, w) => sum + (Number(w.scans_per_hour) > 0 ? Number(w.scans_per_hour) : 0),
			0
		);
		const activeQ = Number(cmWorkers[0]?.active_queue_messages || 0);
		return {
			worker_count: cmWorkers.length,
			healthy_workers: healthy.length,
			total_scans_per_hour: Number(totalSph.toFixed(1)),
			total_processed: cmWorkers.reduce((sum, w) => sum + Number(w.total_processed || 0), 0),
			total_attempts: cmWorkers.reduce((sum, w) => sum + Number(w.total_attempts || 0), 0),
			total_scan_time_s: cmWorkers.reduce((sum, w) => sum + Number(w.total_scan_time_s || 0), 0),
			estimated_drain_hours:
				activeQ > 0 && totalSph > 0 ? Number((activeQ / totalSph).toFixed(1)) : null,
			active_queue_messages: activeQ,
			poison_queue_messages: Number(cmWorkers[0]?.poison_queue_messages || 0)
		};
	})();

	$: fleetStatusClass = !cardmarketFleet
		? 'unknown'
		: cardmarketFleet.healthy_workers === cardmarketFleet.worker_count
			? 'running'
			: cardmarketFleet.healthy_workers > 0
				? 'degraded'
				: 'offline';

	$: sortedQueues = [...(systemStatus?.queues || [])].sort((a, b) => {
		const pd = Number(b.poison_messages || 0) - Number(a.poison_messages || 0);
		if (pd !== 0) return pd;
		const pauseDiff = Number(Boolean(b.paused)) - Number(Boolean(a.paused));
		if (pauseDiff !== 0) return pauseDiff;
		const ad = Number(b.active_messages || 0) - Number(a.active_messages || 0);
		if (ad !== 0) return ad;
		return String(a.label || a.name).localeCompare(String(b.label || b.name));
	});

	$: totalActiveQueued = sortedQueues.reduce((s, q) => s + Number(q.active_messages || 0), 0);
	$: totalPoisonQueued = sortedQueues.reduce((s, q) => s + Number(q.poison_messages || 0), 0);
	$: pausedQueues = sortedQueues.filter((q) => Boolean(q.paused));

	$: catalogInfo = systemStatus?.catalog || null;
	$: catalogAgeHours = catalogInfo?.generated_at
		? (Date.now() - new Date(catalogInfo.generated_at).getTime()) / 3600000
		: null;
	$: catalogStale = catalogAgeHours !== null && catalogAgeHours > 36;

	$: attentionItems = (() => {
		if (!systemStatus) return [];
		const items = [];
		if (totalPoisonQueued > 0) {
			items.push({
				level: 'error',
				text: `${totalPoisonQueued} poison queue message${totalPoisonQueued === 1 ? '' : 's'} need inspection or replay.`
			});
		}
		for (const w of systemStatus.workers || []) {
			if (w.status === 'offline' || w.status === 'paused' || w.status === 'stale') {
				items.push({
					level: w.status === 'offline' ? 'error' : 'warning',
					text: `${w.name} is ${w.status}${w.active_queue_messages > 0 ? ` with ${w.active_queue_messages} queued` : ''}.`
				});
			}
		}
		for (const f of systemStatus.functions || []) {
			if (f.status !== 'running') {
				items.push({
					level: 'error',
					text: `Core probe ${f.name} returned ${f.status}${f.error ? ` (${f.error})` : ''}.`
				});
			}
		}
		for (const q of pausedQueues) {
			items.push({
				level: 'warning',
				text: `${q.label || q.name} is paused — new cards are not being queued${q.paused_by ? ` (by ${q.paused_by})` : ''}.`
			});
		}
		if (catalogStale) {
			items.push({
				level: 'warning',
				text: `Listing catalog snapshot is ${catalogAgeHours.toFixed(0)}h old (expected ≤ 24h).`
			});
		}
		return items;
	})();

	$: sourceEntries = Object.entries(catalogInfo?.source_counts || {}).sort((a, b) => b[1] - a[1]);
	$: harvesterEntries = Object.entries(catalogInfo?.harvesters || {});
</script>

<section class="admin-section">
	<div class="section-title-row">
		<div class="section-title-icon">
			<Icon name="activity" />
		</div>
		<h2>Operations &amp; Health</h2>
		<button
			class="header-refresh-btn"
			on:click={loadSystemStatus}
			disabled={statusLoading}
			aria-label="Refresh system status"
			title="Refresh system status"
		>
			<Icon name="refresh" spin={statusLoading} />
		</button>
	</div>

	{#if statusLoading}
		<div class="section-loading">
			<div class="loading-spinner small"></div>
			<span>Querying system status...</span>
		</div>
	{:else if statusError}
		<div class="error-banner">
			<Icon name="alert-triangle" />
			<span>{statusError}</span>
		</div>
	{:else if systemStatus}
		<!-- 1. Executive KPI Strip -->
		<div class="kpi-strip">
			<div class="kpi-card">
				<span class="kpi-label">Platform State</span>
				<span class="status-badge {systemStatus.state?.toLowerCase() || 'unknown'}">
					<span class="dot"></span>
					{systemStatus.state || 'unknown'}
				</span>
				<span class="kpi-sub">Checked {formatAgeCompact(systemStatus.last_checked)}</span>
			</div>

			<div class="kpi-card" class:kpi-alert={totalPoisonQueued > 0}>
				<span class="kpi-label">Queue Backlog</span>
				<span class="kpi-value">{totalActiveQueued.toLocaleString()} <small>queued</small></span>
				<span class="kpi-sub" class:sub-error={totalPoisonQueued > 0}>
					{totalPoisonQueued} poison message{totalPoisonQueued === 1 ? '' : 's'}
				</span>
			</div>

			<div class="kpi-card">
				<span class="kpi-label">Cardmarket Fleet</span>
				{#if cardmarketFleet}
					<span class="status-badge {fleetStatusClass}">
						<span class="dot"></span>
						{cardmarketFleet.healthy_workers}/{cardmarketFleet.worker_count} online
					</span>
					<span class="kpi-sub">
						{Number(cardmarketFleet.total_scans_per_hour || 0).toFixed(
							1
						)}/hr{#if cardmarketFleet.estimated_drain_hours != null}
							· ~{Number(cardmarketFleet.estimated_drain_hours).toFixed(1)}h drain{/if}
					</span>
				{:else}
					<span class="kpi-sub">No fleet data</span>
				{/if}
			</div>

			<div class="kpi-card" class:kpi-warn={catalogStale}>
				<span class="kpi-label">Listing Catalog</span>
				{#if catalogInfo?.available}
					<span class="kpi-value"
						>{formatCompactCount(catalogInfo.total_items)} <small>items</small></span
					>
					<span class="kpi-sub">
						{formatAgeCompact(catalogInfo.generated_at)}{#if catalogInfo.history}
							· {catalogInfo.history.completed_count}/{catalogInfo.history.total_langs} history{/if}
					</span>
				{:else}
					<span class="kpi-sub">No manifest</span>
				{/if}
			</div>
		</div>

		<!-- 2. Attention Needed Banner (only when issues exist) -->
		{#if attentionItems.length > 0}
			<div class="attention-panel" role="status">
				<div class="attention-header">
					<Icon name="alert-triangle" />
					<span>Attention Needed ({attentionItems.length})</span>
				</div>
				<ul class="attention-list">
					{#each attentionItems as item}
						<li class="attention-item {item.level}">{item.text}</li>
					{/each}
				</ul>
			</div>
		{/if}

		<!-- 3. External Workers / Cardmarket Fleet -->
		{#if systemStatus.workers && systemStatus.workers.length > 0}
			<div class="subsection">
				<h3 class="subsection-title">Cardmarket Workers</h3>
				<div class="table-wrap">
					<table class="ops-table">
						<thead>
							<tr>
								<th>Worker</th>
								<th>Status</th>
								<th>VPN</th>
								<th>Heartbeat</th>
								<th class="num">Rate</th>
								<th class="num">Success</th>
								<th class="num">Processed</th>
								<th>Last Card</th>
							</tr>
						</thead>
						<tbody>
							{#each systemStatus.workers as worker (worker.id || worker.name)}
								<tr>
									<td class="mono strong">{worker.name}</td>
									<td>
										<span class="status-badge compact {worker.status?.toLowerCase() || 'unknown'}">
											<span class="dot"></span>
											{worker.status || 'unknown'}
										</span>
									</td>
									<td class="mono muted">
										{#if worker.egress_country}{worker.egress_country} ·
										{/if}{worker.egress_ip || '—'}
									</td>
									<td class="mono muted">
										{#if worker.minutes_since_heartbeat != null}
											{worker.minutes_since_heartbeat}m ago
										{:else if worker.last_heartbeat}
											{formatLocalDate(worker.last_heartbeat)}
										{:else}
											none
										{/if}
									</td>
									<td class="num mono">
										{worker.scans_per_hour > 0
											? `${Number(worker.scans_per_hour).toFixed(1)}/hr`
											: '—'}
									</td>
									<td
										class="num mono"
										class:text-error={worker.success_rate_pct != null &&
											worker.total_attempts > 0 &&
											worker.success_rate_pct < 70}
									>
										{#if worker.total_attempts > 0 && worker.success_rate_pct != null}
											{Number(worker.success_rate_pct).toFixed(0)}%
										{:else}
											—
										{/if}
									</td>
									<td
										class="num mono"
										title="Compute: {formatDurationCompact(worker.total_scan_time_s)}"
									>
										{worker.total_processed ?? 0}{#if worker.total_attempts > 0}<span class="muted"
												>/{worker.total_attempts}</span
											>{/if}
									</td>
									<td class="truncate muted">{worker.last_card_name || worker.details || '—'}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>
		{/if}

		<!-- 4. Listing Catalog & Rolling Harvesters -->
		<div class="subsection">
			<div class="subsection-head">
				<h3 class="subsection-title">Listing Catalog &amp; Harvesters</h3>
				<button
					type="button"
					class="btn btn-primary btn-sm"
					disabled={catalogRebuildLoading}
					on:click={handleRebuildCatalog}
				>
					<Icon name="refresh" spin={catalogRebuildLoading} />
					<span>{catalogRebuildLoading ? 'Rebuilding…' : 'Rebuild Catalog'}</span>
				</button>
			</div>
			{#if catalogRebuildFeedback}
				<div
					class="alert-banner mini"
					class:success={catalogRebuildFeedback.type === 'success'}
					class:error={catalogRebuildFeedback.type === 'error'}
					role="status"
					style="margin-bottom: 0.65rem;"
				>
					<Icon name={catalogRebuildFeedback.type === 'success' ? 'check' : 'alert-triangle'} />
					<span>{catalogRebuildFeedback.text}</span>
				</div>
			{/if}
			{#if catalogInfo?.available}
				<div class="catalog-grid">
					<div class="catalog-card">
						<div class="card-subtitle">
							Source Breakdown ({formatCompactCount(catalogInfo.total_items)} unique)
						</div>
						<div class="pill-wrap">
							{#each sourceEntries as [src, count]}
								<span class="metric-pill">{src}: <strong>{formatCompactCount(count)}</strong></span>
							{/each}
						</div>
					</div>
					<div class="catalog-card">
						<div class="card-subtitle">Harvester &amp; History Progress</div>
						<div class="pill-wrap">
							{#if catalogInfo.history}
								<span class="metric-pill">
									history: <strong
										>{catalogInfo.history.completed_count}/{catalogInfo.history.total_langs} langs</strong
									>
								</span>
							{/if}
							{#each harvesterEntries as [src, st]}
								{#if src === 'hareruya'}
									<span class="metric-pill">
										hareruya ja: <strong>p.{st.ja_next_page}</strong>
									</span>
								{:else}
									<span class="metric-pill">
										{src} (24h): <strong>{st.fresh_sets_24h}/{st.total_sets} sets</strong>
									</span>
								{/if}
							{/each}
						</div>
					</div>
				</div>
			{:else}
				<div class="muted" style="font-size: 0.85rem;">Catalog manifest not available yet.</div>
			{/if}
		</div>

		<!-- 5. Queue Backlog & Poison Controls (Compact Table, Problems First) -->
		{#if sortedQueues.length > 0}
			<div class="subsection">
				<div class="subsection-head">
					<h3 class="subsection-title">Queues &amp; Poison Controls</h3>
					{#if pausedQueues.length > 0}
						<span class="status-badge compact paused">
							<span class="dot"></span>
							{pausedQueues.length} paused
						</span>
					{/if}
				</div>
				{#if queuePauseFeedback}
					<div
						class="alert-banner mini"
						class:success={queuePauseFeedback.type === 'success'}
						class:error={queuePauseFeedback.type === 'error'}
						role="status"
						style="margin-bottom: 0.65rem;"
					>
						<Icon name={queuePauseFeedback.type === 'success' ? 'check' : 'alert-triangle'} />
						<span>{queuePauseFeedback.text}</span>
					</div>
				{/if}
				<div class="table-wrap">
					<table class="ops-table">
						<thead>
							<tr>
								<th>Queue</th>
								<th class="num">Queued</th>
								<th class="num">Poison</th>
								<th>Status</th>
								<th class="actions-col">Actions</th>
							</tr>
						</thead>
						<tbody>
							{#each sortedQueues as q (q.name)}
								<tr class:row-alert={q.poison_messages > 0} class:row-paused={q.paused}>
									<td class="strong">{q.label || q.name}</td>
									<td class="num mono">{q.active_messages}</td>
									<td class="num mono" class:text-error={q.poison_messages > 0}
										>{q.poison_messages}</td
									>
									<td>
										<div class="queue-status-cell">
											{#if q.paused}
												<span
													class="status-badge compact paused"
													title={`New additions paused${q.paused_by ? ` by ${q.paused_by}` : ''}${q.paused_at ? ` at ${formatLocalDate(q.paused_at)}` : ''}${q.pause_reason ? ` — ${q.pause_reason}` : ''}`}
												>
													<span class="dot"></span>
													paused
												</span>
											{/if}
											{#if q.poison_messages > 0}
												<span class="status-badge compact degraded">
													<span class="dot"></span>
													poison
												</span>
											{:else if !q.paused}
												<span class="status-badge compact running">
													<span class="dot"></span>
													ok
												</span>
											{/if}
										</div>
									</td>
									<td class="actions-col">
										{#if q.pausable}
											<button
												type="button"
												class="queue-action-btn {q.paused ? 'resume-btn' : 'pause-btn'}"
												on:click={() => handleToggleQueuePause(q)}
												disabled={queuePauseLoading === q.name}
												title={q.paused
													? 'Resume adding new cards to this queue'
													: 'Pause adding new cards to this queue (existing items keep draining)'}
											>
												<Icon name={q.paused ? 'play' : 'pause'} />
												<span>
													{#if queuePauseLoading === q.name}
														{q.paused ? 'Resuming…' : 'Pausing…'}
													{:else}
														{q.paused ? 'Resume' : 'Pause'}
													{/if}
												</span>
											</button>
										{/if}
										<button
											type="button"
											class="queue-action-btn inspect-btn"
											on:click={() => openPoisonInspectModal(q)}
											title="Inspect poison queue"
										>
											<Icon name="eye" />
											<span>Inspect</span>
										</button>
										{#if q.poison_messages > 0}
											<button
												type="button"
												class="queue-action-btn replay-btn"
												on:click={() => handleReplayPoison(q.name)}
												disabled={poisonActionLoading}
												title="Replay poison messages"
											>
												<Icon name="rotate-ccw" />
												<span>Replay</span>
											</button>
											<button
												type="button"
												class="queue-action-btn clear-btn"
												on:click={() => requestClearPoison(q.name)}
												disabled={poisonActionLoading}
												title="Purge poison messages"
											>
												<Icon name="trash" />
												<span>Purge</span>
											</button>
										{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			</div>
		{/if}

		<!-- 6. Core Endpoint Probes (Compact Strip) -->
		{#if systemStatus.functions && systemStatus.functions.length > 0}
			<div class="subsection">
				<h3 class="subsection-title">Core Service Probes</h3>
				<div class="pill-wrap">
					{#each systemStatus.functions as func (func.name)}
						{#if func.name !== 'callback'}
							<span
								class="probe-pill"
								class:probe-error={func.status !== 'running'}
								title={func.error || `${func.status_code || ''} ${func.response_time || ''}`}
							>
								<span class="probe-dot {func.status}"></span>
								<span class="mono">{func.name}</span>
								{#if func.response_time}
									<span class="muted">{func.response_time}</span>
								{/if}
							</span>
						{/if}
					{/each}
				</div>
			</div>
		{/if}
	{/if}
</section>

<style>
	.header-refresh-btn {
		width: var(--control-height, 34px);
		height: var(--control-height, 34px);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		color: var(--color-text-secondary);
		cursor: pointer;
		font-size: 0.85rem;
		transition:
			color var(--transition-fast),
			border-color var(--transition-fast),
			background-color var(--transition-fast);
	}
	.header-refresh-btn:hover:not(:disabled) {
		color: var(--color-primary);
		border-color: var(--color-primary);
	}
	.header-refresh-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.kpi-strip {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
		gap: 0.85rem 1.25rem;
		padding-bottom: 1rem;
		margin-bottom: 1.25rem;
		border-bottom: 1px solid var(--color-border);
	}
	.kpi-card {
		background: transparent;
		border: none;
		border-radius: 0;
		padding: 0.15rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}
	.kpi-card.kpi-alert {
		border-left: 3px solid var(--color-error);
		padding-left: 0.65rem;
	}
	.kpi-card.kpi-warn {
		border-left: 3px solid var(--color-warning);
		padding-left: 0.65rem;
	}
	.kpi-label {
		font-size: 0.7rem;
		text-transform: uppercase;
		color: var(--color-text-secondary);
		font-weight: 700;
		letter-spacing: 0.05em;
	}
	.kpi-value {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 1.25rem;
		font-weight: 700;
		color: var(--color-text-primary);
		line-height: 1.2;
	}
	.kpi-value small {
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--color-text-secondary);
	}
	.kpi-sub {
		font-size: 0.75rem;
		color: var(--color-text-secondary);
		font-family: var(--font-mono);
	}
	.sub-error,
	.text-error {
		color: var(--color-error);
		font-weight: 600;
	}

	.attention-panel {
		background: var(--color-warning-bg);
		border: 1px solid var(--color-warning-border);
		border-radius: var(--radius-md);
		padding: 0.75rem 1rem;
		margin-bottom: 1.25rem;
	}
	.attention-header {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		font-size: 0.8rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-warning);
		margin-bottom: 0.35rem;
	}
	.attention-list {
		margin: 0;
		padding-left: 1.2rem;
		font-size: 0.83rem;
		color: var(--color-text-primary);
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.attention-item.error {
		color: var(--color-error);
		font-weight: 600;
	}

	.subsection-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		margin-bottom: 0.5rem;
	}
	.subsection-head .subsection-title {
		margin-bottom: 0;
	}

	.table-wrap {
		overflow-x: auto;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-bg-secondary);
	}
	.ops-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.82rem;
	}
	.ops-table th,
	.ops-table td {
		padding: 0.55rem 0.75rem;
		text-align: left;
		border-bottom: 1px solid var(--color-border);
		white-space: nowrap;
	}
	.ops-table tbody tr:last-child td {
		border-bottom: none;
	}
	.ops-table thead th {
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-secondary);
		font-weight: 700;
		background: var(--color-bg-hover);
	}
	.ops-table tr.row-alert {
		background: var(--color-error-bg);
	}
	.ops-table tr.row-paused:not(.row-alert) {
		background: var(--color-warning-bg);
	}
	.queue-status-cell {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
	}
	.ops-table .num {
		text-align: right;
	}
	.ops-table .actions-col {
		text-align: right;
		display: flex;
		justify-content: flex-end;
		gap: 0.35rem;
	}
	.ops-table .truncate {
		max-width: 220px;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.mono {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
	}
	.strong {
		font-weight: 600;
		color: var(--color-text-primary);
	}
	.muted {
		color: var(--color-text-secondary);
	}

	.catalog-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: 0.75rem;
	}
	.catalog-card {
		padding: 0.85rem 1rem;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
	}
	.card-subtitle {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-secondary);
		font-weight: 700;
		margin-bottom: 0.5rem;
	}
	.pill-wrap {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.metric-pill,
	.probe-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.74rem;
		color: var(--color-text-secondary);
		background: var(--color-bg-hover);
		border: 1px solid var(--color-border);
		padding: 0.2rem 0.55rem;
		border-radius: var(--radius-xs);
	}
	.probe-pill.probe-error {
		border-color: var(--color-error-border);
		background: var(--color-error-bg);
		color: var(--color-error);
	}
	.probe-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--color-text-secondary);
	}
	.probe-dot.running {
		background: var(--color-success);
	}
	.probe-dot.error {
		background: var(--color-error);
	}

	.status-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.2rem 0.55rem;
		border-radius: var(--radius-xs);
		font-size: 0.72rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.03em;
		width: fit-content;
	}
	.status-badge.compact {
		padding: 0.12rem 0.45rem;
		font-size: 0.6875rem;
	}
	.status-badge .dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
	}
	.status-badge.running,
	.status-badge.healthy,
	.status-badge.normal {
		background: var(--color-success-bg);
		border: 1px solid var(--color-success-border);
		color: var(--color-success);
	}
	.status-badge.running .dot,
	.status-badge.healthy .dot,
	.status-badge.normal .dot {
		background-color: var(--color-success);
	}
	.status-badge.idle {
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		color: var(--color-primary);
	}
	.status-badge.idle .dot {
		background-color: var(--color-primary);
	}
	.status-badge.limited,
	.status-badge.degraded,
	.status-badge.stale,
	.status-badge.paused {
		background: var(--color-warning-bg);
		border: 1px solid var(--color-warning-border);
		color: var(--color-warning);
	}
	.status-badge.limited .dot,
	.status-badge.degraded .dot,
	.status-badge.stale .dot,
	.status-badge.paused .dot {
		background-color: var(--color-warning);
	}
	.status-badge.stopped,
	.status-badge.error,
	.status-badge.offline {
		background: var(--color-error-bg);
		border: 1px solid var(--color-error-border);
		color: var(--color-error);
	}
	.status-badge.stopped .dot,
	.status-badge.error .dot,
	.status-badge.offline .dot {
		background-color: var(--color-error);
	}

	.queue-action-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.72rem;
		font-weight: 500;
		padding: 0.2rem 0.5rem;
		border-radius: var(--radius-sm);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}
	.queue-action-btn:hover:not(:disabled) {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
		border-color: var(--color-border-hover);
	}
	.queue-action-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	.queue-action-btn.inspect-btn:hover:not(:disabled) {
		color: var(--color-primary);
		border-color: var(--color-primary);
	}
	.queue-action-btn.replay-btn:hover:not(:disabled) {
		color: var(--color-warning);
		border-color: var(--color-warning);
	}
	.queue-action-btn.clear-btn:hover:not(:disabled) {
		color: var(--color-error);
		border-color: var(--color-error);
	}
	.queue-action-btn.pause-btn:hover:not(:disabled) {
		color: var(--color-warning);
		border-color: var(--color-warning);
	}
	.queue-action-btn.resume-btn {
		color: var(--color-success);
		border-color: var(--color-success-border);
		background: var(--color-success-bg);
	}
	.queue-action-btn.resume-btn:hover:not(:disabled) {
		border-color: var(--color-success);
		background: var(--color-success-bg);
	}
</style>
