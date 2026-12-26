<script>
	import { getSetIconUrl, handleSetIconError } from '$lib/utils/seekingUtils';
	import {
		formatCents,
		formatLocalDate,
		getAdminInStockOffers,
		getEnabledStoresSummary
	} from '$lib/utils/adminUtils';
	import Icon from '$lib/components/Icon.svelte';

	export let userTable;
	export let cards = [];
	export let loading = false;
	export let error = null;
	export let requeuingUser = null;
	export let togglingPauseUserId = null;
	export let token = null;
	export let openTierModal = null;
	export let openNotesModal = null;
	export let handleRequeueChecks = null;
	export let toggleScanningPaused = null;
	export let promptDeleteAccount = null;

	let cardSearch = '';
	let inStockOnly = false;

	$: storeSummary = getEnabledStoresSummary(userTable);
	$: cardRows = cards.map((card) => ({
		card,
		offers: getAdminInStockOffers(card, userTable)
	}));
	$: inStockCount = cardRows.filter((r) => r.offers.length > 0).length;
	$: outOfStockCount = cardRows.length - inStockCount;
	$: filteredCardRows = cardRows.filter(({ card, offers }) => {
		if (inStockOnly && offers.length === 0) return false;
		const q = cardSearch.trim().toLowerCase();
		if (!q) return true;
		return (
			String(card.name || '')
				.toLowerCase()
				.includes(q) ||
			String(card.set_code || '')
				.toLowerCase()
				.includes(q) ||
			String(card.language || '')
				.toLowerCase()
				.includes(q)
		);
	});
</script>

<div class="user-table-wrapper">
	<!-- Account Summary & Labeled Actions Strip -->
	<div class="drawer-meta-strip">
		<div class="drawer-meta-facts">
			<span class="drawer-fact">
				<span class="fact-label">Stores:</span>
				<span class="fact-value">
					{storeSummary.names.length > 0 ? storeSummary.names.join(', ') : 'None enabled'}
				</span>
			</span>
			<span class="drawer-fact">
				<span class="fact-label">Default Condition:</span>
				<span class="fact-value mono">
					{userTable.minCondition && userTable.minCondition !== 'ANY'
						? userTable.minCondition === 'NM'
							? 'NM'
							: `${userTable.minCondition}+`
						: 'ANY'}
				</span>
			</span>
			<span class="drawer-fact">
				<span class="fact-label">Last Login:</span>
				<span class="fact-value mono">{formatLocalDate(userTable.lastAccessed)}</span>
			</span>
		</div>

		<div class="drawer-actions">
			{#if openTierModal}
				<button
					type="button"
					class="btn btn-secondary btn-sm"
					on:click={() => openTierModal(userTable)}
				>
					<Icon name="edit" />
					<span>Edit Tier</span>
				</button>
			{/if}
			{#if openNotesModal}
				<button
					type="button"
					class="btn btn-secondary btn-sm"
					on:click={() => openNotesModal(userTable)}
				>
					<Icon name="sticky-note" />
					<span>{userTable.adminNotes ? 'Edit Note' : 'Add Note'}</span>
				</button>
			{/if}
			{#if handleRequeueChecks}
				<button
					type="button"
					class="btn btn-secondary btn-sm"
					disabled={!token || requeuingUser === userTable.userId}
					on:click={() => handleRequeueChecks(userTable.userId, userTable.username)}
				>
					<Icon
						name={requeuingUser === userTable.userId ? 'loader' : 'refresh'}
						spin={requeuingUser === userTable.userId}
					/>
					<span>Requeue</span>
				</button>
			{/if}
			{#if toggleScanningPaused}
				<button
					type="button"
					class="btn btn-secondary btn-sm"
					disabled={!token || togglingPauseUserId === userTable.userId}
					on:click={() => toggleScanningPaused(userTable)}
				>
					<Icon
						name={togglingPauseUserId === userTable.userId
							? 'loader'
							: userTable.scanningPaused
								? 'play'
								: 'pause'}
						spin={togglingPauseUserId === userTable.userId}
					/>
					<span>{userTable.scanningPaused ? 'Resume' : 'Pause'}</span>
				</button>
			{/if}
			{#if promptDeleteAccount}
				<button
					type="button"
					class="btn btn-danger btn-sm"
					disabled={!token}
					on:click={() => promptDeleteAccount(userTable)}
				>
					<Icon name="trash" />
					<span>Delete</span>
				</button>
			{/if}
		</div>
	</div>

	{#if userTable.adminNotes}
		<div class="drawer-note-box">
			<Icon name="sticky-note" />
			<span class="drawer-note-label">Admin note:</span>
			<span class="drawer-note-text">{userTable.adminNotes}</span>
		</div>
	{/if}

	{#if loading}
		<div class="section-loading">
			<div class="loading-spinner small"></div>
			<span>Loading seeking list...</span>
		</div>
	{:else if error}
		<div class="alert-banner error mini">
			<Icon name="alert-triangle" />
			<span>{error}</span>
		</div>
	{:else if cards.length === 0}
		<div class="empty-table-state">
			<Icon name="package" />
			<p>No cards found in this user's seeking list.</p>
		</div>
	{:else}
		<div class="cards-toolbar">
			<div class="cards-stats">
				<span class="cards-stat in-stock">{inStockCount} in stock</span>
				<span class="cards-stat-sep">·</span>
				<span class="cards-stat oos">{outOfStockCount} out of stock</span>
			</div>
			<div class="cards-filter-controls">
				<button
					type="button"
					class="stock-toggle-pill"
					class:active={inStockOnly}
					on:click={() => (inStockOnly = !inStockOnly)}
				>
					In stock only
				</button>
				{#if cards.length > 5}
					<div class="card-search-wrap">
						<Icon name="search" />
						<input
							type="search"
							bind:value={cardSearch}
							placeholder="Filter cards…"
							aria-label="Filter user cards"
						/>
					</div>
				{/if}
			</div>
		</div>

		{#if filteredCardRows.length === 0}
			<div class="empty-table-state compact">
				<p>No cards match the current filter.</p>
			</div>
		{:else}
			<div class="admin-seeking-wrap">
				<table class="modern-table">
					<thead>
						<tr>
							<th class="col-name">Card</th>
							<th class="col-printing">Printing</th>
							<th class="col-offers">In-Stock Offers</th>
						</tr>
					</thead>
					<tbody>
						{#each filteredCardRows as { card, offers }}
							<tr class:has-stock={offers.length > 0}>
								<td class="col-name" data-label="Card">
									<div class="admin-card-name-wrap">
										<span class="card-name-text">{card.name}</span>
										{#if card.max_price_cap > 0 || card.min_condition || (userTable.minCondition && userTable.minCondition !== 'ANY')}
											<div class="admin-card-tags">
												{#if card.max_price_cap > 0}
													<span
														class="admin-cap-tag"
														title="Max Price Cap: {formatCents(card.max_price_cap)}"
													>
														MAX {formatCents(card.max_price_cap)}
													</span>
												{/if}
												{#if card.min_condition && card.min_condition !== 'ANY'}
													<span
														class="cond-req-pill cond-{card.min_condition.toLowerCase()}"
														title="Card Condition Override: {card.min_condition}+"
													>
														{card.min_condition === 'NM' ? 'NM ONLY' : `MIN ${card.min_condition}+`}
													</span>
												{:else if card.min_condition === 'ANY'}
													<span
														class="cond-req-pill cond-any"
														title="Card Condition Override: Any Condition">ANY COND</span
													>
												{:else if userTable.minCondition && userTable.minCondition !== 'ANY'}
													<span
														class="cond-req-pill inherited cond-{userTable.minCondition.toLowerCase()}"
														title="Inherited Account Condition: {userTable.minCondition}+"
													>
														{userTable.minCondition === 'NM'
															? 'NM (Acct)'
															: `${userTable.minCondition}+ (Acct)`}
													</span>
												{/if}
											</div>
										{/if}
									</div>
								</td>
								<td class="col-printing" data-label="Printing">
									<div class="printing-cell">
										<span class="set-cell">
											<img
												class="set-icon"
												src={getSetIconUrl(card.set_code)}
												alt=""
												loading="lazy"
												on:error={handleSetIconError}
											/>
											<span class="set-code">{card.set_code?.toUpperCase()}</span>
											{#if card.collector_number}
												<span class="collector-number">#{card.collector_number}</span>
											{/if}
										</span>
										<span class="lang-pill">{card.language?.toUpperCase()}</span>
										{#if (card.finish || '').toLowerCase() === 'etched'}
											<span class="finish-pill foil">Etched</span>
										{:else if (card.finish || '').toLowerCase() === 'foil'}
											<span class="finish-pill foil">Foil</span>
										{:else}
											<span class="finish-pill nonfoil">Nonfoil</span>
										{/if}
									</div>
								</td>
								<td class="col-offers" data-label="In-Stock Offers">
									{#if offers.length > 0}
										<div class="offers-wrap">
											{#each offers as offer, idx (offer.key)}
												<span class="offer-chip" class:best-offer={idx === 0} title={offer.title}>
													<span class="offer-store">{offer.label}</span>
													<span class="offer-price">{offer.priceFormatted}</span>
													{#if offer.condition}
														<span class="cond-pill">{offer.condition}</span>
													{/if}
												</span>
											{/each}
										</div>
									{:else}
										<span class="stock-oos-label">Out of stock</span>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	{/if}
</div>

<style>
	.user-table-wrapper {
		border-top: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		padding: 1rem 1.15rem 1.2rem;
		overflow: hidden;
	}

	.drawer-meta-strip {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem 1.25rem;
		flex-wrap: wrap;
		padding-bottom: 0.85rem;
		margin-bottom: 0.85rem;
		border-bottom: 1px solid var(--color-border);
	}

	.drawer-meta-facts {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem 1.15rem;
		font-size: 0.8rem;
	}

	.drawer-fact {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
	}

	.fact-label {
		color: var(--color-text-muted);
		font-weight: 500;
	}

	.fact-value {
		color: var(--color-text-primary);
		font-weight: 500;
	}

	.fact-value.mono {
		font-family: var(--font-mono);
		font-size: 0.75rem;
	}

	.drawer-actions {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.drawer-note-box {
		display: flex;
		align-items: flex-start;
		gap: 0.45rem;
		padding: 0.55rem 0.75rem;
		margin-bottom: 0.85rem;
		border-radius: var(--radius-sm);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		font-size: 0.82rem;
		line-height: 1.4;
	}

	.drawer-note-box :global(.cot-icon) {
		color: var(--color-text-muted);
		margin-top: 0.12rem;
		flex-shrink: 0;
	}

	.drawer-note-label {
		font-weight: 600;
		color: var(--color-text-primary);
		white-space: nowrap;
	}

	.drawer-note-text {
		word-break: break-word;
	}

	.cards-toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.65rem;
		flex-wrap: wrap;
		margin-bottom: 0.65rem;
	}

	.cards-stats {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-family: var(--font-mono);
		font-size: 0.74rem;
		font-variant-numeric: tabular-nums;
	}

	.cards-stat.in-stock {
		color: var(--color-success);
		font-weight: 600;
	}

	.cards-stat.oos {
		color: var(--color-text-muted);
	}

	.cards-stat-sep {
		color: var(--color-border-hover);
	}

	.cards-filter-controls {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.stock-toggle-pill {
		height: 30px;
		padding: 0 0.65rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-elevated);
		color: var(--color-text-secondary);
		font-size: 0.76rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.stock-toggle-pill:hover {
		color: var(--color-text-primary);
		border-color: var(--color-border-hover);
	}

	.stock-toggle-pill.active {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
		color: var(--color-success);
	}

	.card-search-wrap {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		height: 30px;
		padding: 0 0.55rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-elevated);
		color: var(--color-text-muted);
	}

	.card-search-wrap:focus-within {
		border-color: var(--color-primary);
	}

	.card-search-wrap input {
		border: none;
		background: transparent;
		color: var(--color-text-primary);
		font-size: 0.78rem;
		outline: none;
		width: 145px;
	}

	.admin-seeking-wrap {
		width: 100%;
		max-width: 100%;
	}

	.modern-table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 0;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		overflow: hidden;
		font-size: 0.84rem;
		table-layout: auto;
	}

	.modern-table th {
		background: var(--color-bg-elevated);
		padding: 0.55rem 0.8rem;
		text-align: left;
		font-family: var(--font-mono);
		font-weight: 600;
		color: var(--color-text-secondary);
		font-size: 0.6875rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		border-bottom: 1px solid var(--color-border);
		white-space: nowrap;
	}

	.modern-table td {
		padding: 0.58rem 0.8rem;
		border-bottom: 1px solid var(--color-border);
		color: var(--color-text-primary);
		vertical-align: middle;
		background: var(--color-bg-elevated);
		transition: background-color var(--transition-fast);
	}

	.modern-table tbody tr.has-stock td {
		background:
			linear-gradient(0deg, var(--color-success-tint), var(--color-success-tint)),
			var(--color-bg-elevated);
	}

	.modern-table tbody tr.has-stock td:first-child {
		box-shadow: inset 3px 0 0 var(--color-success-border);
	}

	.modern-table tbody tr:hover td {
		background: var(--color-bg-hover);
	}

	.modern-table tbody tr:last-child td {
		border-bottom: none;
	}

	.modern-table .col-name {
		width: 30%;
	}

	.modern-table .col-printing {
		width: 26%;
	}

	.modern-table .col-offers {
		width: 44%;
	}

	.card-name-text {
		font-weight: 600;
		color: var(--color-text-primary);
		line-height: 1.3;
	}

	.printing-cell {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.set-cell {
		display: inline-flex;
		align-items: center;
		gap: 0.32rem;
	}

	.set-icon {
		height: 1.25em;
		width: 1.25em;
		vertical-align: middle;
	}

	.set-code {
		font-family: var(--font-mono);
		font-weight: 600;
		font-size: 0.75rem;
		color: var(--color-text-secondary);
	}

	.collector-number {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.74rem;
		color: var(--color-text-muted);
	}

	.lang-pill {
		display: inline-block;
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.1rem 0.36rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
	}

	.finish-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.7rem;
		font-weight: 600;
		padding: 0.1rem 0.4rem;
		border-radius: var(--radius-xs);
		white-space: nowrap;
	}

	.finish-pill.foil {
		background: var(--color-etherium-bg);
		border: 1px solid var(--color-etherium-border);
		color: var(--color-etherium);
	}

	.finish-pill.nonfoil {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
	}

	.offers-wrap {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.35rem;
	}

	.offer-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.32rem;
		padding: 0.18rem 0.48rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		font-size: 0.73rem;
		line-height: 1.2;
		white-space: nowrap;
	}

	.offer-chip.best-offer {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
	}

	.offer-store {
		color: var(--color-text-secondary);
		font-weight: 600;
	}

	.offer-chip.best-offer .offer-store {
		color: var(--color-text-primary);
	}

	.offer-price {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.offer-chip.best-offer .offer-price {
		color: var(--color-success);
	}

	.cond-pill {
		display: inline-flex;
		align-items: center;
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.04rem 0.28rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		letter-spacing: 0.03em;
	}

	.offer-chip.best-offer .cond-pill {
		border-color: var(--color-success-border);
		color: var(--color-success);
	}

	.admin-card-name-wrap {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.admin-card-tags {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.28rem;
	}

	.admin-cap-tag {
		display: inline-flex;
		align-items: center;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.08rem 0.36rem;
		border-radius: var(--radius-xs);
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		color: var(--color-primary);
		white-space: nowrap;
	}

	.stock-oos-label {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		color: var(--color-text-muted);
		opacity: 0.75;
	}

	.cond-req-pill {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.08rem 0.36rem;
		border-radius: var(--radius-xs);
		letter-spacing: 0.03em;
		text-transform: uppercase;
		white-space: nowrap;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border-hover);
		color: var(--color-text-secondary);
	}

	.cond-req-pill.inherited {
		opacity: 0.82;
		font-style: italic;
	}

	.empty-table-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.6rem;
		padding: 2rem 1rem;
		text-align: center;
		color: var(--color-text-muted);
	}

	.empty-table-state.compact {
		padding: 1.25rem 1rem;
	}

	.empty-table-state :global(.cot-icon) {
		font-size: 1.75rem;
		opacity: 0.55;
	}

	.empty-table-state p {
		margin: 0;
		font-size: 0.9rem;
	}

	@media (max-width: 768px) {
		.user-table-wrapper {
			padding: 0.75rem;
		}

		.drawer-meta-strip {
			flex-direction: column;
			align-items: flex-start;
		}

		.modern-table thead {
			display: none;
		}

		.modern-table,
		.modern-table tbody,
		.modern-table tr,
		.modern-table td {
			display: block;
			width: 100%;
		}

		.modern-table {
			border: none;
			background: transparent;
		}

		.modern-table tr {
			margin-bottom: 0.6rem;
			border: 1px solid var(--color-border);
			border-radius: var(--radius-sm);
			overflow: hidden;
		}

		.modern-table tr:last-child {
			margin-bottom: 0;
		}

		.modern-table td {
			padding: 0.45rem 0.75rem;
			border-bottom: 1px solid var(--color-border-light);
		}

		.modern-table td:last-child {
			border-bottom: none;
		}

		.modern-table .col-name,
		.modern-table .col-printing,
		.modern-table .col-offers {
			width: 100%;
		}
	}
</style>
