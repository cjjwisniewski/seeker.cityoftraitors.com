<script>
	export let statusLoading = true;
	export let statusError = null;
	export let systemStatus = null;
	export let poisonActionLoading = false;
	export let loadSystemStatus;
	export let formatLocalDate;
	export let openPoisonInspectModal;
	export let handleReplayPoison;
	export let requestClearPoison;
</script>

<section class="admin-section">
	<div class="section-title-row">
		<div class="section-title-icon">
			<i class="fa-solid fa-heart-pulse"></i>
		</div>
		<h2>System Status &amp; Microservices</h2>
		<button
			class="header-refresh-btn"
			on:click={loadSystemStatus}
			disabled={statusLoading}
			title="Refresh system status"
		>
			<i class="fa-solid fa-arrows-rotate {statusLoading ? 'fa-spin' : ''}"></i>
		</button>
	</div>

	{#if statusLoading}
		<div class="section-loading">
			<div class="loading-spinner small"></div>
			<span>Querying system status...</span>
		</div>
	{:else if statusError}
		<div class="error-banner">
			<i class="fa-solid fa-triangle-exclamation"></i>
			<span>{statusError}</span>
		</div>
	{:else if systemStatus}
		<div class="status-summary-row">
			<div class="status-chip">
				<span class="chip-label">State</span>
				<span class="status-badge {systemStatus.state?.toLowerCase() || 'unknown'}">
					<span class="dot"></span>
					{systemStatus.state || 'N/A'}
				</span>
			</div>
			<div class="status-chip">
				<span class="chip-label">Availability</span>
				<span class="status-badge {systemStatus.availability?.toLowerCase() || 'unknown'}">
					<span class="dot"></span>
					{systemStatus.availability || 'N/A'}
				</span>
			</div>
			<div class="status-chip">
				<span class="chip-label">Last Checked</span>
				<span class="chip-value">
					<i class="fa-regular fa-clock"></i>
					{formatLocalDate(systemStatus.last_checked)}
				</span>
			</div>
		</div>

		{#if systemStatus.functions && systemStatus.functions.length > 0}
			<div class="subsection">
				<h3 class="subsection-title">Azure Functions</h3>
				<div class="function-grid">
					{#each systemStatus.functions as func}
						{#if func.name !== 'callback'}
							<div class="function-card">
								<div class="func-header">
									<span class="func-name">{func.name}</span>
									<span class="status-badge {func.status}">
										<span class="dot"></span>
										{func.status}
									</span>
								</div>
								<div class="func-details">
									{#if func.response_time}
										<span class="metric-pill">
											<i class="fa-solid fa-stopwatch"></i>
											{func.response_time}
										</span>
									{/if}
									{#if func.status_code}
										<span class="metric-pill">
											<i class="fa-solid fa-signal"></i>
											{func.status_code}
										</span>
									{/if}
									{#if func.error}
										<span class="error-pill">
											<i class="fa-solid fa-triangle-exclamation"></i>
											{func.error}
										</span>
									{/if}
								</div>
							</div>
						{/if}
					{/each}
				</div>
			</div>
		{/if}

		{#if systemStatus.queues && systemStatus.queues.length > 0}
			<div class="subsection">
				<h3 class="subsection-title">Queue Health &amp; Backlog</h3>
				<div class="function-grid">
					{#each systemStatus.queues as q}
						<div class="function-card">
							<div class="func-header">
								<span class="func-name">{q.label || q.name}</span>
								<span class="status-badge {q.poison_messages > 0 ? 'degraded' : 'running'}">
									<span class="dot"></span>
									{q.poison_messages > 0 ? `${q.poison_messages} poison` : 'healthy'}
								</span>
							</div>
							<div class="func-details">
								<span class="metric-pill">
									<i class="fa-solid fa-layer-group"></i>
									Queued: {q.active_messages}
								</span>
								{#if q.poison_messages > 0}
									<span class="error-pill">
										<i class="fa-solid fa-skull-crossbones"></i>
										Poison: {q.poison_messages}
									</span>
								{/if}
							</div>
							<div class="queue-actions-row">
								<button
									type="button"
									class="queue-action-btn inspect-btn"
									on:click={() => openPoisonInspectModal(q)}
									title="Inspect messages in poison queue"
								>
									<i class="fa-solid fa-eye"></i>
									<span>Inspect</span>
								</button>
								{#if q.poison_messages > 0}
									<button
										type="button"
										class="queue-action-btn replay-btn"
										on:click={() => handleReplayPoison(q.name)}
										disabled={poisonActionLoading}
										title="Replay all poison messages back to active queue"
									>
										<i class="fa-solid fa-rotate-left"></i>
										<span>Replay All</span>
									</button>
									<button
										type="button"
										class="queue-action-btn clear-btn"
										on:click={() => requestClearPoison(q.name)}
										disabled={poisonActionLoading}
										title="Permanently purge poison messages"
									>
										<i class="fa-solid fa-trash-can"></i>
										<span>Purge</span>
									</button>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}

		{#if systemStatus.workers && systemStatus.workers.length > 0}
			<div class="subsection">
				<h3 class="subsection-title">Worker Nodes &amp; Scrapers</h3>
				<div class="function-grid">
					{#each systemStatus.workers as worker}
						<div class="function-card">
							<div class="func-header">
								<span class="func-name">{worker.name}</span>
								<span class="status-badge {worker.status?.toLowerCase() || 'unknown'}">
									<span class="dot"></span>
									{worker.status || 'unknown'}
								</span>
							</div>
							<div class="func-details">
								{#if worker.egress_ip}
									<span class="metric-pill" title="VPN Egress Location">
										<i class="fa-solid fa-shield-halved"></i>
										{worker.egress_country ? `${worker.egress_country} • ` : ''}{worker.egress_ip}
									</span>
								{/if}
								<span class="metric-pill" title="Last Heartbeat">
									<i class="fa-regular fa-clock"></i>
									{#if worker.minutes_since_heartbeat !== null && worker.minutes_since_heartbeat !== undefined}
										Heartbeat: {worker.minutes_since_heartbeat}m ago
									{:else if worker.last_heartbeat}
										{formatLocalDate(worker.last_heartbeat)}
									{:else}
										No heartbeat
									{/if}
								</span>
								{#if worker.total_processed !== undefined && worker.total_processed !== null}
									<span class="metric-pill" title="Total processed cards this run">
										<i class="fa-solid fa-check-double"></i>
										Processed: {worker.total_processed}
									</span>
								{/if}
								{#if worker.last_card_name}
									<span class="metric-pill" title="Last processed card">
										<i class="fa-solid fa-bullseye"></i>
										Last: {worker.last_card_name}
									</span>
								{/if}
								{#if worker.active_queue_messages > 0}
									<span class="metric-pill" title="Active messages queued for this worker">
										<i class="fa-solid fa-layer-group"></i>
										Queued: {worker.active_queue_messages}
									</span>
								{/if}
								{#if worker.details}
									<span class="metric-pill" title={worker.details}>
										<i class="fa-solid fa-circle-info"></i>
										{worker.details}
									</span>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	{/if}
</section>

<style>
	.header-refresh-btn {
		width: 32px;
		height: 32px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		color: var(--color-text-secondary);
		cursor: pointer;
		font-size: 0.85rem;
		transition: all var(--transition-fast);
	}

	.header-refresh-btn:hover:not(:disabled) {
		color: var(--color-primary);
		border-color: var(--color-primary);
	}

	.header-refresh-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.status-summary-row {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin-bottom: 1.5rem;
	}

	.status-chip {
		flex: 1 1 200px;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 0.85rem 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.chip-label {
		font-size: 0.75rem;
		text-transform: uppercase;
		color: var(--color-text-secondary);
		font-weight: 700;
		letter-spacing: 0.04em;
	}

	.chip-value {
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--color-text-primary);
		display: flex;
		align-items: center;
		gap: 0.4rem;
	}

	.status-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.25rem 0.65rem;
		border-radius: var(--radius-xs);
		font-size: 0.775rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.03em;
		width: fit-content;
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

	.function-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		gap: 0.85rem;
	}

	.function-card {
		padding: 0.85rem 1rem;
		background: var(--color-bg-secondary);
		border-radius: var(--radius-md);
		border: 1px solid var(--color-border);
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		transition: border-color var(--transition-fast);
	}

	.function-card:hover {
		border-color: var(--color-border-hover);
	}

	.func-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
	}

	.func-name {
		font-family: var(--font-mono);
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--color-text-primary);
		word-break: break-all;
	}

	.func-details {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.metric-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.74rem;
		color: var(--color-text-secondary);
		background: var(--color-bg-hover);
		border: 1px solid var(--color-border);
		padding: 0.15rem 0.5rem;
		border-radius: var(--radius-xs);
	}

	.error-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.74rem;
		color: var(--color-error);
		background: var(--color-error-bg);
		border: 1px solid var(--color-error-border);
		padding: 0.15rem 0.5rem;
		border-radius: var(--radius-xs);
	}

	.queue-actions-row {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin-top: 0.25rem;
		padding-top: 0.4rem;
		border-top: 1px dashed var(--color-border);
	}

	.queue-action-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.75rem;
		font-weight: 500;
		padding: 0.25rem 0.55rem;
		border-radius: var(--radius-sm);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		cursor: pointer;
		transition: all var(--transition-fast);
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
</style>
