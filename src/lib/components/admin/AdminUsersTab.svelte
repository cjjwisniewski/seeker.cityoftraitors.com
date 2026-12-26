<script>
	import { getSetIconUrl, handleSetIconError, sanitizeExternalUrl } from '$lib/utils/seekingUtils';
	import {
		formatCents,
		formatLocalDate,
		getAdminInStockOffers,
		getEnabledStoresSummary
	} from '$lib/utils/adminUtils';
	import Icon from '$lib/components/Icon.svelte';
	import TierBadge from '$lib/components/ui/TierBadge.svelte';

	export let loading = true;
	export let error = null;
	export let actionError = null;
	export let userTables = [];
	export let filteredUserTables = [];
	export let userSearchQuery = '';
	export let tierFilter = 'all';
	export let tierCounts = { all: 0, basic: 0, premium: 0, legacy: 0, banned: 0, paused: 0 };
	export let sortBy = 'lastAccessed';
	export let sortDirection = 'desc';
	export let expandedTable = null;
	export let expandedTableData = [];
	export let tableDataLoading = false;
	export let tableDataError = null;
	export let requeuingUser = null;
	export let requeueFeedback = null;
	export let togglingPauseUserId = null;
	export let token = null;

	export let toggleSort;
	export let onExpandTable;
	export let handleRequeueChecks;
	export let openTierModal;
	export let openNotesModal;
	export let toggleScanningPaused;
	export let promptDeleteAccount;

	let failedAvatarIds = new Set();
</script>

<section class="admin-section">
	<div class="section-title-row">
		<div class="section-title-icon">
			<Icon name="users-cog" />
		</div>
		<h2>User Management</h2>
		<span class="user-count-badge">
			{filteredUserTables.length} of {userTables.length}
			{userTables.length === 1 ? 'user' : 'users'}
		</span>
	</div>

	<!-- User Filter & Sort Toolbar -->
	<div class="user-toolbar-card">
		<div class="toolbar-top-row">
			<div class="search-input-wrapper">
				<Icon name="search" class="search-icon" />
				<input
					type="text"
					bind:value={userSearchQuery}
					placeholder="Filter by username, user ID, tier, or notes..."
					aria-label="Filter users"
					class="user-search-input"
				/>
				{#if userSearchQuery}
					<button
						class="clear-search-btn"
						on:click={() => (userSearchQuery = '')}
						aria-label="Clear search"
						title="Clear search"
					>
						<Icon name="x" />
					</button>
				{/if}
			</div>

			<!-- Sort Controls -->
			<div class="sort-controls-wrapper">
				<span class="sort-label"><Icon name="sort-desc" /> Sort:</span>
				<button
					type="button"
					class="sort-pill"
					class:active={sortBy === 'username'}
					on:click={() => toggleSort('username')}
					title="Sort by Username"
				>
					<span>User</span>
					{#if sortBy === 'username'}
						<Icon name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'} />
					{/if}
				</button>
				<button
					type="button"
					class="sort-pill"
					class:active={sortBy === 'itemCount'}
					on:click={() => toggleSort('itemCount')}
					title="Sort by Card Count"
				>
					<span>Cards</span>
					{#if sortBy === 'itemCount'}
						<Icon name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'} />
					{/if}
				</button>
				<button
					type="button"
					class="sort-pill"
					class:active={sortBy === 'tier'}
					on:click={() => toggleSort('tier')}
					title="Sort by Tier"
				>
					<span>Tier</span>
					{#if sortBy === 'tier'}
						<Icon name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'} />
					{/if}
				</button>
				<button
					type="button"
					class="sort-pill"
					class:active={sortBy === 'lastAccessed'}
					on:click={() => toggleSort('lastAccessed')}
					title="Sort by Last Activity"
				>
					<span>Activity</span>
					{#if sortBy === 'lastAccessed'}
						<Icon name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'} />
					{/if}
				</button>
			</div>
		</div>

		<!-- Tier Filter Pills -->
		<div class="tier-pills-row">
			<span class="filter-pills-label"><Icon name="filter" /> Tier:</span>
			<button
				type="button"
				class="tier-filter-pill"
				class:active={tierFilter === 'all'}
				on:click={() => (tierFilter = 'all')}
			>
				All ({tierCounts.all})
			</button>
			<button
				type="button"
				class="tier-filter-pill tier-basic"
				class:active={tierFilter === 'basic'}
				on:click={() => (tierFilter = 'basic')}
			>
				Basic ({tierCounts.basic})
			</button>
			<button
				type="button"
				class="tier-filter-pill tier-premium"
				class:active={tierFilter === 'premium'}
				on:click={() => (tierFilter = 'premium')}
			>
				Premium ({tierCounts.premium})
			</button>
			<button
				type="button"
				class="tier-filter-pill tier-legacy"
				class:active={tierFilter === 'legacy'}
				on:click={() => (tierFilter = 'legacy')}
			>
				Legacy ({tierCounts.legacy})
			</button>
			<button
				type="button"
				class="tier-filter-pill tier-banned"
				class:active={tierFilter === 'banned'}
				on:click={() => (tierFilter = 'banned')}
			>
				Banned ({tierCounts.banned})
			</button>
			<button
				type="button"
				class="tier-filter-pill tier-paused"
				class:active={tierFilter === 'paused'}
				on:click={() => (tierFilter = 'paused')}
			>
				Paused ({tierCounts.paused})
			</button>
		</div>
	</div>

	{#if actionError}
		<div class="alert-banner error action-error-banner" role="alert">
			<div class="action-error-copy">
				<Icon name="alert-triangle" />
				<span>{actionError}</span>
			</div>
			<button
				type="button"
				class="modal-close-icon-btn"
				on:click={() => (actionError = null)}
				aria-label="Dismiss error"
				title="Dismiss"
			>
				<Icon name="x" />
			</button>
		</div>
	{/if}

	{#if loading}
		<div class="section-loading">
			<div class="loading-spinner small"></div>
			<span>Loading registered user directories...</span>
		</div>
	{:else if error}
		<div class="error-banner">
			<Icon name="alert-triangle" />
			<span>{error}</span>
		</div>
	{:else if filteredUserTables.length === 0}
		<div class="empty-state">
			<Icon name="user-x" />
			<p>No user accounts found matching "{userSearchQuery}".</p>
		</div>
	{:else}
		<div class="user-accordion-list">
			{#each filteredUserTables as table (table.userId)}
				{@const storeSummary = getEnabledStoresSummary(table)}
				<div class="user-card {expandedTable === table.userId ? 'is-expanded' : ''}">
					<div class="user-card-header">
						<div class="user-main-info">
							<div class="user-avatar-badge">
								{#if sanitizeExternalUrl(table.avatarUrl) && !failedAvatarIds.has(table.userId)}
									<img
										src={sanitizeExternalUrl(table.avatarUrl)}
										alt={table.username}
										class="user-avatar-img"
										loading="lazy"
										on:error={() => {
											failedAvatarIds.add(table.userId);
											failedAvatarIds = new Set(failedAvatarIds);
										}}
									/>
								{:else}
									<Icon name="user" />
								{/if}
							</div>
							<div class="user-titles">
								<div class="user-name-line">
									<span class="user-name">{table.globalName || table.username}</span>
									{#if table.globalName && table.username && table.globalName !== table.username}
										<span class="user-handle">@{table.username}</span>
									{/if}
									<TierBadge tier={table.membershipTier} />
									{#if table.tierOverride}
										<span class="override-pill" title="Tier manually overridden by administrator">
											<Icon name="user-edit" /> Override
										</span>
									{/if}
									<button
										type="button"
										class="edit-tier-pill-btn"
										on:click|stopPropagation={() => openTierModal(table)}
										title="Change or override membership tier"
									>
										<Icon name="edit" />
										<span>Edit Tier</span>
									</button>
									<button
										type="button"
										class="edit-note-pill-btn"
										class:has-note={Boolean(table.adminNotes)}
										on:click|stopPropagation={() => openNotesModal(table)}
										title={table.adminNotes ? 'Edit admin note' : 'Add admin note'}
									>
										<Icon name="sticky-note" />
										<span>{table.adminNotes ? 'Edit Note' : 'Add Note'}</span>
									</button>
									{#if table.scanningPaused}
										<span
											class="paused-status-pill"
											title="Scanning & digests paused{table.scanningPausedAt
												? ` since ${formatLocalDate(table.scanningPausedAt)}`
												: ''}"
										>
											<Icon name="moon" /> Paused
										</span>
									{:else if table.inactivityWarningSentAt}
										<span
											class="warned-status-pill"
											title="Inactivity warning DM sent on {formatLocalDate(
												table.inactivityWarningSentAt
											)}"
										>
											<Icon name="hourglass" /> Warned
										</span>
									{/if}
								</div>
								<div class="user-meta-column">
									<div class="user-meta-line">
										<span class="user-id-chip" title="User ID: {table.userId}">
											<Icon name="id-card" />
											{table.userId}
										</span>
										<div class="user-marketplaces-row">
											<span
												class="mk-icon-badge"
												title="Enabled stores ({storeSummary.count}/{storeSummary.total}): {storeSummary.names.join(
													', '
												) || 'None'}"
											>
												{storeSummary.count}/{storeSummary.total} stores
											</span>
											{#if table.minCondition && table.minCondition !== 'ANY'}
												<span
													class="user-cond-badge"
													title="Account Default Minimum Condition: {table.minCondition}+"
												>
													<Icon name="award" />
													{table.minCondition === 'NM' ? 'NM' : `${table.minCondition}+`}
												</span>
											{:else if table.minCondition === 'ANY'}
												<span
													class="user-cond-badge any"
													title="Account Default Minimum Condition: Any Condition"
												>
													<Icon name="award" /> ANY
												</span>
											{/if}
										</div>
									</div>
									<div class="user-meta-subline">
										<span class="user-activity-timestamp">
											<Icon name="clock" />
											Last Login: {formatLocalDate(table.lastAccessed)}
										</span>
									</div>
									{#if table.adminNotes}
										<div class="admin-note-preview" title="Admin Note (click Edit Note to modify)">
											<Icon name="sticky-note" />
											<span>{table.adminNotes}</span>
										</div>
									{/if}
								</div>
							</div>
						</div>

						<div class="user-actions">
							<span
								class="item-count-chip"
								title="{table.itemCount} {table.itemCount === 1 ? 'card' : 'cards'} tracked"
								aria-label="{table.itemCount} {table.itemCount === 1 ? 'card' : 'cards'} tracked"
							>
								<Icon name="layers" />
								{table.itemCount}
							</span>
							<button
								class="requeue-user-btn"
								on:click={() => handleRequeueChecks(table.userId, table.username)}
								disabled={!token || requeuingUser === table.userId}
								title="Requeue all stock checks for this user"
								aria-label="Requeue all stock checks for this user"
							>
								{#if requeuingUser === table.userId}
									<Icon name="loader" spin />
								{:else}
									<Icon name="send" />
								{/if}
							</button>
							<button
								class="expand-btn"
								on:click={() => onExpandTable(table.userId)}
								disabled={!token}
								title={expandedTable === table.userId ? 'Collapse card list' : 'Expand card list'}
								aria-label={expandedTable === table.userId
									? 'Collapse card list'
									: 'Expand card list'}
							>
								<Icon name={expandedTable === table.userId ? 'chevron-up' : 'chevron-down'} />
							</button>
							<button
								type="button"
								class="pause-user-btn"
								class:is-paused={Boolean(table.scanningPaused)}
								on:click|stopPropagation={() => toggleScanningPaused(table)}
								disabled={!token || togglingPauseUserId === table.userId}
								title={table.scanningPaused
									? 'Resume automated scanning & digests'
									: 'Pause automated scanning & digests'}
								aria-label={table.scanningPaused
									? 'Resume automated scanning & digests'
									: 'Pause automated scanning & digests'}
							>
								<Icon
									name={togglingPauseUserId === table.userId
										? 'loader'
										: table.scanningPaused
											? 'play'
											: 'pause'}
									spin={togglingPauseUserId === table.userId}
								/>
							</button>
							<button
								class="delete-user-btn"
								on:click={() => promptDeleteAccount(table.userId)}
								disabled={!token}
								title="Delete user account and all wishlist data"
								aria-label="Delete user account and all wishlist data"
							>
								<Icon name="trash" />
							</button>
						</div>
					</div>

					{#if requeueFeedback && requeueFeedback.userId === table.userId}
						<div class="requeue-feedback-banner {requeueFeedback.type}">
							<Icon name={requeueFeedback.type === 'success' ? 'check-circle' : 'alert-circle'} />
							<span>{requeueFeedback.text}</span>
						</div>
					{/if}

					<!-- Expanded Seeking Table -->
					{#if expandedTable === table.userId}
						<div class="user-table-wrapper">
							{#if tableDataLoading}
								<div class="section-loading">
									<div class="loading-spinner small"></div>
									<span>Loading seeking list...</span>
								</div>
							{:else if tableDataError && expandedTable === table.userId}
								<div class="error-banner">
									<Icon name="alert-triangle" />
									<span>{tableDataError}</span>
								</div>
							{:else if expandedTableData.length === 0}
								<div class="empty-table-state">
									<Icon name="package" />
									<p>No cards found in this user's seeking list.</p>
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
											{#each expandedTableData as card}
												{@const offers = getAdminInStockOffers(card, table)}
												<tr class:has-stock={offers.length > 0}>
													<td class="col-name" data-label="Card">
														<div class="admin-card-name-wrap">
															<span class="card-name-text">{card.name}</span>
															{#if card.max_price_cap > 0 || card.min_condition || (table.minCondition && table.minCondition !== 'ANY')}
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
																			{card.min_condition === 'NM'
																				? 'NM ONLY'
																				: `MIN ${card.min_condition}+`}
																		</span>
																	{:else if card.min_condition === 'ANY'}
																		<span
																			class="cond-req-pill cond-any"
																			title="Card Condition Override: Any Condition">ANY COND</span
																		>
																	{:else if table.minCondition && table.minCondition !== 'ANY'}
																		<span
																			class="cond-req-pill inherited cond-{table.minCondition.toLowerCase()}"
																			title="Inherited Account Condition: {table.minCondition}+"
																		>
																			{table.minCondition === 'NM'
																				? 'NM (Acct)'
																				: `${table.minCondition}+ (Acct)`}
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
																	<span
																		class="offer-chip"
																		class:best-offer={idx === 0}
																		title={offer.title}
																	>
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
						</div>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</section>

<style>
	.user-count-badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		text-align: center;
		white-space: nowrap;
		flex-shrink: 0;
		font-variant-numeric: tabular-nums;
		line-height: 1.2;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		padding: 0.25rem 0.65rem;
		border-radius: var(--radius-xs);
		font-size: 0.8rem;
		font-weight: 600;
	}

	.search-input-wrapper {
		position: relative;
		display: flex;
		align-items: center;
		width: 100%;
		min-width: 0;
		max-width: 480px;
		box-sizing: border-box;
	}

	.search-input-wrapper :global(.search-icon) {
		position: absolute;
		left: 0.85rem;
		color: var(--color-text-muted);
		font-size: 0.9rem;
		pointer-events: none;
	}

	.user-search-input {
		width: 100%;
		min-width: 0;
		box-sizing: border-box;
		padding: 0.65rem 2.25rem 0.65rem 2.4rem;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		color: var(--color-text-primary);
		font-size: 0.9rem;
		outline: none;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.user-search-input:focus {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.clear-search-btn {
		position: absolute;
		right: 0.75rem;
		background: none;
		border: none;
		color: var(--color-text-muted);
		cursor: pointer;
		padding: 0.2rem;
		font-size: 0.85rem;
	}

	.clear-search-btn:hover {
		color: var(--color-text-primary);
	}

	.user-toolbar-card {
		background: transparent;
		border: none;
		border-bottom: 1px solid var(--color-border);
		border-radius: 0;
		padding: 0 0 1rem;
		margin-bottom: 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.toolbar-top-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.action-error-banner {
		margin-bottom: 1rem;
		justify-content: space-between;
	}

	.action-error-copy {
		display: flex;
		align-items: center;
		gap: 0.65rem;
	}

	.toolbar-top-row .search-input-wrapper {
		flex: 1 1 200px;
		min-width: 0;
		max-width: 450px;
	}

	.sort-controls-wrapper {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		flex-wrap: wrap;
	}

	.sort-label,
	.filter-pills-label {
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--color-text-muted);
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		margin-right: 0.2rem;
	}

	.sort-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.8rem;
		padding: 0.35rem 0.65rem;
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

	.sort-pill:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.sort-pill.active {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
		color: var(--color-primary);
		font-weight: 600;
	}

	.tier-pills-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
		padding-top: 0.65rem;
		border-top: 1px solid var(--color-border);
	}

	.tier-filter-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.8rem;
		padding: 0.3rem 0.75rem;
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

	.tier-filter-pill:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.tier-filter-pill.active {
		font-weight: 600;
	}

	.tier-filter-pill.active:not(.tier-basic):not(.tier-premium):not(.tier-legacy) {
		background: var(--color-text-primary);
		border-color: var(--color-text-primary);
		color: var(--color-bg-primary);
	}

	.tier-filter-pill.tier-basic.active {
		background: var(--color-bg-hover);
		border-color: var(--color-border-hover);
		color: var(--color-text-primary);
	}

	.tier-filter-pill.tier-premium.active {
		background: var(--color-etherium-bg);
		border-color: var(--color-etherium-border);
		color: var(--color-etherium);
	}

	.tier-filter-pill.tier-legacy.active {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
		color: var(--color-primary);
	}

	.tier-filter-pill.tier-banned.active {
		background: var(--color-error-bg);
		border-color: var(--color-error-border);
		color: var(--color-error);
	}

	.user-accordion-list {
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
	}

	.user-card {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		overflow: hidden;
		transition:
			border-color var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.user-card:hover {
		border-color: var(--color-border-hover);
	}

	.user-card.is-expanded {
		border-color: var(--color-primary-border);
		box-shadow: var(--shadow-md);
	}

	.user-card-header {
		padding: 1rem 1.25rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.user-main-info {
		display: flex;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
		flex-grow: 1;
	}

	.user-avatar-badge {
		width: 40px;
		height: 40px;
		border-radius: var(--radius-sm);
		background: var(--color-bg-hover);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.1rem;
		flex-shrink: 0;
		overflow: hidden;
		position: relative;
	}

	.user-avatar-img {
		width: 100%;
		height: 100%;
		border-radius: var(--radius-sm);
		object-fit: cover;
	}

	.user-titles {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
	}

	.user-name-line {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
	}

	.override-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.72rem;
		font-weight: 600;
		padding: 0.15rem 0.5rem;
		border-radius: var(--radius-xs);
		background: var(--color-warning-bg);
		border: 1px solid var(--color-warning-border);
		color: var(--color-warning);
	}

	.edit-tier-pill-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.72rem;
		font-weight: 500;
		padding: 0.15rem 0.5rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-hover);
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

	.edit-tier-pill-btn:hover {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary);
		color: var(--color-primary);
	}

	.user-name {
		font-size: 1rem;
		font-weight: 700;
		color: var(--color-text-primary);
	}

	.user-handle {
		font-size: 0.825rem;
		font-weight: 500;
		color: var(--color-text-secondary);
	}

	.user-id-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-family: var(--font-mono);
		font-size: 0.75rem;
		color: var(--color-text-muted);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		padding: 0.12rem 0.5rem;
		border-radius: var(--radius-sm);
	}

	.user-meta-column {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		margin-top: 0.2rem;
	}

	.user-meta-line {
		font-size: 0.8rem;
		color: var(--color-text-secondary);
		display: flex;
		align-items: center;
		gap: 0.65rem;
		flex-wrap: wrap;
	}

	.user-meta-subline {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.user-marketplaces-row {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		flex-wrap: wrap;
	}

	.mk-icon-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.1rem 0.4rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		cursor: help;
		transition: border-color var(--transition-fast);
		line-height: 1.2;
	}

	.mk-icon-badge:hover {
		border-color: var(--color-primary);
		color: var(--color-text-primary);
	}

	.user-cond-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.1rem 0.4rem;
		border-radius: var(--radius-xs);
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		color: var(--color-primary);
		cursor: help;
		line-height: 1.2;
	}

	.user-cond-badge.any {
		background: var(--color-bg-secondary);
		border-color: var(--color-border);
		color: var(--color-text-secondary);
	}

	.user-activity-timestamp {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.775rem;
		color: var(--color-text-muted);
	}

	.user-actions {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
	}

	.item-count-chip {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		height: 34px;
		box-sizing: border-box;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		padding: 0 0.6rem;
		border-radius: var(--radius-sm);
		font-size: 0.825rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
		color: var(--color-text-primary);
		white-space: nowrap;
	}

	.item-count-chip :global(.cot-icon) {
		color: var(--color-text-secondary);
	}

	.expand-btn {
		width: 34px;
		height: 34px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		border-radius: var(--radius-sm);
		font-size: 0.85rem;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.expand-btn:hover:not(:disabled) {
		border-color: var(--color-primary);
		color: var(--color-primary);
		background: var(--color-bg-hover);
	}

	.requeue-user-btn {
		width: 34px;
		height: 34px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--color-success-bg);
		border: 1px solid var(--color-success-border);
		color: var(--color-success);
		border-radius: var(--radius-sm);
		font-size: 0.85rem;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.requeue-user-btn:hover:not(:disabled) {
		background: var(--color-success);
		color: var(--color-text-on-success);
	}

	.requeue-feedback-banner {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.6rem 1rem;
		margin: 0.5rem 1rem;
		border-radius: var(--radius-md);
		font-size: 0.825rem;
		font-weight: 500;
	}

	.requeue-feedback-banner.success {
		background: var(--color-success-bg);
		border: 1px solid var(--color-success-border);
		color: var(--color-success);
	}

	.requeue-feedback-banner.error {
		background: var(--color-error-bg);
		border: 1px solid var(--color-error-border);
		color: var(--color-error);
	}

	.pause-user-btn {
		width: 34px;
		height: 34px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--color-warning-bg);
		border: 1px solid var(--color-warning-border);
		color: var(--color-warning);
		border-radius: var(--radius-sm);
		cursor: pointer;
		font-size: 0.85rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.pause-user-btn:hover:not(:disabled) {
		background: var(--color-warning);
		color: var(--color-text-on-warning);
	}

	.pause-user-btn.is-paused {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
		color: var(--color-success);
	}

	.pause-user-btn.is-paused:hover:not(:disabled) {
		background: var(--color-success);
		color: var(--color-text-on-success);
	}

	.pause-user-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.delete-user-btn {
		width: 34px;
		height: 34px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--color-error-bg);
		border: 1px solid var(--color-error-border);
		color: var(--color-error);
		border-radius: var(--radius-sm);
		cursor: pointer;
		font-size: 0.85rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.delete-user-btn:hover:not(:disabled) {
		background: var(--color-error);
		color: var(--color-text-on-error);
	}

	/* Expanded Table Container */
	.user-table-wrapper {
		border-top: 1px solid var(--color-border);
		background: var(--color-bg-elevated);
		padding: 1.25rem;
		overflow: hidden;
	}

	.admin-seeking-wrap {
		width: 100%;
		max-width: 100%;
	}

	.modern-table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 0;
		border-radius: var(--radius-md);
		border: 1px solid var(--color-border);
		overflow: hidden;
		font-size: 0.85rem;
		table-layout: auto;
	}

	.modern-table th {
		background: var(--color-bg-secondary);
		padding: 0.6rem 0.85rem;
		text-align: left;
		font-family: var(--font-mono);
		font-weight: 600;
		color: var(--color-text-secondary);
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		border-bottom: 1px solid var(--color-border);
		white-space: nowrap;
	}

	.modern-table td {
		padding: 0.65rem 0.85rem;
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
		opacity: 0.7;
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

	.empty-state,
	.empty-table-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.75rem;
		padding: 2.5rem 1rem;
		text-align: center;
		color: var(--color-text-muted);
	}

	.empty-state :global(.cot-icon),
	.empty-table-state :global(.cot-icon) {
		font-size: 2rem;
		opacity: 0.5;
	}

	.empty-state p,
	.empty-table-state p {
		margin: 0;
		font-size: 0.95rem;
	}

	.modal-close-icon-btn {
		background: none;
		border: none;
		color: var(--color-text-secondary);
		font-size: 1.25rem;
		cursor: pointer;
		padding: 0.4rem;
		border-radius: var(--radius-sm);
		display: flex;
		align-items: center;
		justify-content: center;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.modal-close-icon-btn:hover {
		color: var(--color-text-primary);
		background: var(--color-bg-hover);
	}

	.edit-note-pill-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.18rem 0.5rem;
		border-radius: var(--radius-xs);
		font-size: 0.72rem;
		font-weight: 600;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.edit-note-pill-btn:hover,
	.edit-note-pill-btn.has-note {
		border-color: var(--color-etherium-border);
		color: var(--color-etherium);
		background: var(--color-etherium-bg);
	}

	.admin-note-preview {
		display: inline-flex;
		align-items: flex-start;
		gap: 0.4rem;
		margin-top: 0.3rem;
		padding: 0.35rem 0.6rem;
		border-radius: var(--radius-sm);
		background: var(--color-warning-bg);
		border: 1px solid var(--color-warning-border);
		color: var(--color-text-secondary);
		font-size: 0.78rem;
		line-height: 1.35;
		max-width: 100%;
		word-break: break-word;
	}

	.admin-note-preview :global(.cot-icon) {
		color: var(--color-warning);
		margin-top: 0.15rem;
		flex-shrink: 0;
	}

	.paused-status-pill,
	.warned-status-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.28rem;
		padding: 0.16rem 0.45rem;
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
	}

	.paused-status-pill {
		background: var(--color-warning-bg);
		border: 1px solid var(--color-warning-border);
		color: var(--color-warning);
	}

	.warned-status-pill {
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		color: var(--color-primary);
	}

	@media (max-width: 768px) {
		.user-toolbar-card {
			padding: 0 0 0.85rem;
			box-sizing: border-box;
		}

		.toolbar-top-row {
			flex-direction: column;
			align-items: stretch;
			gap: 0.75rem;
		}

		.toolbar-top-row .search-input-wrapper {
			flex: none;
			width: 100%;
			max-width: 100%;
		}

		.user-card-header {
			flex-direction: column;
			align-items: flex-start;
		}

		.user-actions {
			width: 100%;
			justify-content: flex-end;
			flex-wrap: nowrap;
			gap: 0.35rem;
		}

		.user-actions button {
			flex-shrink: 0;
		}

		.item-count-chip {
			margin-right: auto;
			padding: 0 0.48rem;
			gap: 0.28rem;
		}

		.user-table-wrapper {
			padding: 0.75rem 0.5rem;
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
			margin-bottom: 0.65rem;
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
