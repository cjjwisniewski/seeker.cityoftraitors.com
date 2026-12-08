<script>
	import { focusTrap } from '$lib/actions/focusTrap';
	import { auth } from '$lib/stores/auth';
	import {
		getWebpImageUri,
		formatExactTimestamp,
		formatPrice,
		formatVendorDisplayName,
		formatRelativeTime
	} from '$lib/utils/seekingUtils';
	import Icon from '$lib/components/Icon.svelte';

	export let show = false;
	export let card = null;
	export let nowTick = Date.now();
	export let onClose = () => {};
	export let onEditCard = () => {};

	$: vendorKeys = $auth.user?.isAdmin
		? ['cardtrader', 'tcgplayer', 'manapool', 'cardkingdom', 'cardmarket', 'himarket', 'hareruya']
		: ['cardtrader', 'tcgplayer', 'manapool', 'cardkingdom', 'himarket', 'hareruya'];

	function formatFinish(finish) {
		const f = String(finish || '').toLowerCase();
		if (f === 'foil') return 'Foil';
		if (f === 'etched') return 'Etched';
		return 'Nonfoil';
	}

	function buildSparklineData(history) {
		if (!Array.isArray(history) || history.length < 2) return null;
		const W = 440;
		const H = 88;
		const PAD_X = 6;
		const PAD_Y = 10;
		const allVals = [];
		for (const pt of history) {
			if (pt.nm_cents > 0) allVals.push(pt.nm_cents);
			if (pt.played_cents > 0) allVals.push(pt.played_cents);
		}
		if (allVals.length < 2) return null;
		const minVal = Math.min(...allVals);
		const maxVal = Math.max(...allVals);
		const span = Math.max(1, maxVal - minVal);
		const xFor = (i) =>
			history.length === 1 ? W / 2 : PAD_X + (i / (history.length - 1)) * (W - PAD_X * 2);
		const yFor = (v) => PAD_Y + (1 - (v - minVal) / span) * (H - PAD_Y * 2);

		const nmPts = [];
		const plPts = [];
		history.forEach((pt, idx) => {
			const x = Number(xFor(idx).toFixed(1));
			if (pt.nm_cents > 0) {
				nmPts.push({
					x,
					y: Number(yFor(pt.nm_cents).toFixed(1)),
					cents: pt.nm_cents,
					date: pt.date
				});
			}
			if (pt.played_cents > 0) {
				plPts.push({
					x,
					y: Number(yFor(pt.played_cents).toFixed(1)),
					cents: pt.played_cents,
					date: pt.date
				});
			}
		});

		const toPath = (pts) => pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ');

		return {
			width: W,
			height: H,
			minVal,
			maxVal,
			midY: Number((H / 2).toFixed(1)),
			startDate: history[0].date,
			endDate: history[history.length - 1].date,
			nmPts,
			plPts,
			nmPath: nmPts.length >= 2 ? toPath(nmPts) : '',
			plPath: plPts.length >= 2 ? toPath(plPts) : ''
		};
	}

	$: sparkline = buildSparklineData(card?.historical_pricing?.history);
	$: activeVendors = (() => {
		const lows = card?.historical_pricing?.vendor_lows;
		if (!lows) return [];
		return vendorKeys
			.map((key) => ({ key, data: lows[key] }))
			.filter(({ data }) => data && data.low_cents > 0);
	})();
</script>

{#if show && card}
	{@const hp = card.historical_pricing}
	<!-- svelte-ignore a11y-click-events-have-key-events -->
	<!-- svelte-ignore a11y-no-static-element-interactions -->
	<div class="overlay-backdrop" on:click={onClose}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
		<div
			class="modal-content"
			use:focusTrap
			role="dialog"
			aria-modal="true"
			aria-label="Price History"
			on:click|stopPropagation
		>
			<div class="modal-header">
				<div class="header-title-group">
					<h2>Price History</h2>
					{#if hp && !hp.is_calibrated}
						<span class="calibrating-pill">Calibrating</span>
					{/if}
				</div>
				<button type="button" class="close-modal-btn" aria-label="Close modal" on:click={onClose}>
					<Icon name="x" />
				</button>
			</div>

			<div class="modal-body">
				<div class="card-summary">
					<img src={getWebpImageUri(card.image_uri)} alt={card.name} />
					<div class="card-summary-meta">
						<h3>{card.name}</h3>
						<p class="printing-line">
							{card.set_code.toUpperCase()} #{card.collector_number}
							&middot; {card.language.toUpperCase()}
							&middot; {formatFinish(card.finish)}
						</p>
						{#if hp?.first_observed_at}
							<p class="tracked-line">
								Since {formatExactTimestamp(hp.first_observed_at)} &middot; {hp.observation_count ||
									1}
								{hp.observation_count === 1 ? 'check' : 'checks'}
							</p>
						{/if}
					</div>
				</div>

				{#if !hp || (!hp.nm_low_cents && !hp.played_low_cents && !hp.last_seen_cents)}
					<div class="empty-state">
						<p class="empty-title">No price history yet</p>
						<p class="empty-sub">
							Floors are recorded automatically the next time this printing appears in stock.
						</p>
					</div>
				{:else}
					<div class="tiers-grid">
						<div class="tier-cell">
							<span class="tier-label">NM / LP Floor</span>
							{#if hp.nm_low_cents > 0}
								<div class="tier-price-row">
									<span class="tier-price">{formatPrice(hp.nm_low_cents)}</span>
									{#if hp.nm_low_condition}
										<span class="cond-tag">{hp.nm_low_condition}</span>
									{/if}
								</div>
								<div class="tier-detail">
									{formatVendorDisplayName(hp.nm_low_vendor)}
									{#if hp.nm_low_at}
										&middot; {formatRelativeTime(hp.nm_low_at, nowTick) || 'Recently'}
									{/if}
								</div>
								{#if hp.nm_last_seen_cents > 0}
									<div class="tier-last">
										Last {formatPrice(hp.nm_last_seen_cents)} ({formatVendorDisplayName(
											hp.nm_last_seen_vendor
										)}, {formatRelativeTime(hp.nm_last_seen_at, nowTick) || 'Recently'})
									</div>
								{/if}
							{:else}
								<div class="tier-none">No data</div>
							{/if}
						</div>

						<div class="tier-cell">
							<span class="tier-label">Played Floor</span>
							{#if hp.played_low_cents > 0}
								<div class="tier-price-row">
									<span class="tier-price">{formatPrice(hp.played_low_cents)}</span>
									{#if hp.played_low_condition}
										<span class="cond-tag">{hp.played_low_condition}</span>
									{/if}
								</div>
								<div class="tier-detail">
									{formatVendorDisplayName(hp.played_low_vendor)}
									{#if hp.played_low_at}
										&middot; {formatRelativeTime(hp.played_low_at, nowTick) || 'Recently'}
									{/if}
								</div>
								{#if hp.played_last_seen_cents > 0}
									<div class="tier-last">
										Last {formatPrice(hp.played_last_seen_cents)} ({formatVendorDisplayName(
											hp.played_last_seen_vendor
										)}, {formatRelativeTime(hp.played_last_seen_at, nowTick) || 'Recently'})
									</div>
								{/if}
							{:else}
								<div class="tier-none">No data</div>
							{/if}
						</div>
					</div>

					{#if sparkline}
						<div class="section-block">
							<div class="section-header">
								<span class="section-label">Trend</span>
								<div class="sparkline-legend">
									{#if sparkline.nmPts.length >= 2}
										<span class="legend-item nm"><span class="legend-dot"></span>NM/LP</span>
									{/if}
									{#if sparkline.plPts.length >= 2}
										<span class="legend-item pl"><span class="legend-dot"></span>Played</span>
									{/if}
									<span class="legend-range">
										{formatPrice(sparkline.minVal)} &ndash; {formatPrice(sparkline.maxVal)}
									</span>
								</div>
							</div>
							<svg
								class="sparkline-svg"
								viewBox="0 0 {sparkline.width} {sparkline.height}"
								role="img"
								aria-label="Historical floor price trend from {sparkline.startDate} to {sparkline.endDate}"
							>
								<line
									x1="0"
									y1={sparkline.midY}
									x2={sparkline.width}
									y2={sparkline.midY}
									stroke="var(--color-border)"
									stroke-dasharray="3 3"
									stroke-width="1"
								/>
								{#if sparkline.plPath}
									<path
										d={sparkline.plPath}
										fill="none"
										stroke="var(--color-warning)"
										stroke-width="2"
										stroke-linejoin="round"
										stroke-linecap="round"
									/>
								{/if}
								{#if sparkline.nmPath}
									<path
										d={sparkline.nmPath}
										fill="none"
										stroke="var(--color-success)"
										stroke-width="2"
										stroke-linejoin="round"
										stroke-linecap="round"
									/>
								{/if}
								{#each sparkline.plPts as pt}
									<circle cx={pt.x} cy={pt.y} r="2.75" fill="var(--color-warning)">
										<title>{pt.date}: Played {formatPrice(pt.cents)}</title>
									</circle>
								{/each}
								{#each sparkline.nmPts as pt}
									<circle cx={pt.x} cy={pt.y} r="2.75" fill="var(--color-success)">
										<title>{pt.date}: NM/LP {formatPrice(pt.cents)}</title>
									</circle>
								{/each}
							</svg>
							<div class="sparkline-dates">
								<span>{sparkline.startDate}</span>
								<span>{sparkline.endDate}</span>
							</div>
						</div>
					{/if}

					{#if activeVendors.length > 0}
						<div class="section-block">
							<div class="section-header">
								<span class="section-label">By Marketplace</span>
							</div>
							<div class="vendor-list">
								{#each activeVendors as { key, data }}
									<div class="vendor-row">
										<span class="vendor-name">{formatVendorDisplayName(key)}</span>
										<div class="vendor-stats">
											<span class="vendor-floor">
												{formatPrice(data.low_cents)}
												{#if data.low_cond}
													<span class="cond-tag subtle">{data.low_cond}</span>
												{/if}
											</span>
											{#if data.last_cents > 0}
												<span class="vendor-last">
													Last {formatPrice(data.last_cents)} &middot; {formatRelativeTime(
														data.last_at,
														nowTick
													) || 'Recently'}
												</span>
											{/if}
										</div>
									</div>
								{/each}
							</div>
						</div>
					{/if}
				{/if}

				<p class="footnote">Catalog stores only &middot; eBay &amp; Ruten excluded.</p>
			</div>

			<div class="modal-footer">
				<button
					type="button"
					class="modal-btn secondary"
					on:click={() => {
						const target = card;
						onClose();
						onEditCard(target);
					}}
				>
					<Icon name="sliders" />
					<span>Edit Card</span>
				</button>
				<button type="button" class="modal-btn primary" on:click={onClose}>Done</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.overlay-backdrop {
		position: fixed;
		inset: 0;
		background-color: var(--color-backdrop);
		z-index: 1100;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.75rem;
		box-sizing: border-box;
		animation: fadeIn 0.2s ease;
	}

	.modal-content {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		width: 100%;
		max-width: 520px;
		max-height: calc(100vh - 1.5rem);
		overflow-y: auto;
		box-sizing: border-box;
		padding: 1.15rem 1.25rem;
		box-shadow: var(--shadow-lg);
		animation: scaleIn 0.2s ease-out;
	}

	.modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		padding-bottom: 0.75rem;
		margin-bottom: 1rem;
		border-bottom: 1px solid var(--color-border);
	}

	.header-title-group {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
	}

	.header-title-group h2 {
		font-size: 1.05rem;
		font-weight: 700;
		margin: 0;
		color: var(--color-text-primary);
		letter-spacing: -0.01em;
	}

	.calibrating-pill {
		display: inline-flex;
		align-items: center;
		padding: 0.14rem 0.45rem;
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-size: 0.68rem;
		font-weight: 600;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
	}

	.close-modal-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		background: none;
		border: none;
		border-radius: var(--radius-sm);
		color: var(--color-text-muted);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			color var(--transition-fast);
	}

	.close-modal-btn:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.modal-body {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.card-summary {
		display: flex;
		gap: 0.85rem;
		align-items: center;
	}

	.card-summary img {
		width: 48px;
		height: auto;
		border-radius: var(--radius-xs);
		flex-shrink: 0;
	}

	.card-summary-meta {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.card-summary-meta h3 {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
		color: var(--color-text-primary);
		line-height: 1.25;
	}

	.printing-line {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 0.76rem;
		color: var(--color-text-secondary);
	}

	.tracked-line {
		margin: 0;
		font-size: 0.72rem;
		color: var(--color-text-muted);
	}

	.tiers-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.65rem;
	}

	.tier-cell {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0.75rem 0.85rem;
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	.tier-label {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-muted);
	}

	.tier-price-row {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin-top: 0.1rem;
	}

	.tier-price {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 1.25rem;
		font-weight: 700;
		color: var(--color-text-primary);
		line-height: 1.15;
	}

	.cond-tag {
		display: inline-flex;
		align-items: center;
		padding: 0.1rem 0.35rem;
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-size: 0.68rem;
		font-weight: 600;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
	}

	.cond-tag.subtle {
		background: transparent;
		border-color: transparent;
		padding: 0;
		color: var(--color-text-muted);
	}

	.tier-detail {
		font-size: 0.76rem;
		color: var(--color-text-secondary);
	}

	.tier-last {
		font-size: 0.71rem;
		color: var(--color-text-muted);
		font-variant-numeric: tabular-nums;
		margin-top: 0.15rem;
	}

	.tier-none {
		font-size: 0.82rem;
		color: var(--color-text-muted);
		padding: 0.35rem 0;
	}

	.section-block {
		border-top: 1px solid var(--color-border);
		padding-top: 0.85rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.section-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.section-label {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-muted);
	}

	.sparkline-legend {
		display: inline-flex;
		align-items: center;
		gap: 0.65rem;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.72rem;
		color: var(--color-text-secondary);
	}

	.legend-item {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
	}

	.legend-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		display: inline-block;
	}

	.legend-item.nm .legend-dot {
		background: var(--color-success);
	}

	.legend-item.pl .legend-dot {
		background: var(--color-warning);
	}

	.legend-range {
		color: var(--color-text-muted);
	}

	.sparkline-svg {
		width: 100%;
		height: auto;
		max-height: 96px;
		display: block;
		overflow: visible;
	}

	.sparkline-dates {
		display: flex;
		justify-content: space-between;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.7rem;
		color: var(--color-text-muted);
	}

	.vendor-list {
		display: flex;
		flex-direction: column;
	}

	.vendor-row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.75rem;
		padding: 0.42rem 0;
		border-bottom: 1px solid var(--color-border);
		font-size: 0.82rem;
	}

	.vendor-row:last-child {
		border-bottom: none;
		padding-bottom: 0;
	}

	.vendor-name {
		font-weight: 600;
		color: var(--color-text-primary);
		white-space: nowrap;
	}

	.vendor-stats {
		display: flex;
		align-items: baseline;
		justify-content: flex-end;
		gap: 0.6rem;
		flex-wrap: wrap;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		text-align: right;
	}

	.vendor-floor {
		display: inline-flex;
		align-items: baseline;
		gap: 0.3rem;
		font-weight: 700;
		color: var(--color-text-primary);
	}

	.vendor-last {
		font-size: 0.72rem;
		color: var(--color-text-muted);
	}

	.empty-state {
		padding: 1.25rem 0.5rem;
		text-align: center;
		border-top: 1px solid var(--color-border);
	}

	.empty-title {
		margin: 0 0 0.25rem 0;
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.empty-sub {
		margin: 0;
		font-size: 0.8rem;
		color: var(--color-text-muted);
		line-height: 1.4;
	}

	.footnote {
		margin: 0;
		font-size: 0.72rem;
		color: var(--color-text-muted);
	}

	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 0.6rem;
		margin-top: 1.1rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--color-border);
	}

	.modal-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		padding: 0.55rem 1rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		font-size: 0.85rem;
		font-weight: 600;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.modal-btn.primary {
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border: 1px solid var(--color-primary-border);
	}

	.modal-btn.primary:hover:not(:disabled) {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.modal-btn.secondary {
		background: transparent;
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
	}

	.modal-btn.secondary:hover {
		background-color: var(--color-bg-hover);
	}

	@media (max-width: 580px) {
		.modal-content {
			padding: 1rem;
		}

		.tiers-grid {
			grid-template-columns: 1fr;
		}

		.vendor-row {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.15rem;
		}

		.vendor-stats {
			justify-content: flex-start;
			text-align: left;
		}

		.modal-footer {
			margin-top: 1rem;
		}

		.modal-btn {
			flex: 1;
			min-height: 40px;
		}
	}
</style>
