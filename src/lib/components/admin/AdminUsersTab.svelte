<script>
	import { sanitizeExternalUrl } from '$lib/utils/seekingUtils';
	import {
		formatLocalDate,
		formatRelativeTime,
		getEnabledStoresSummary
	} from '$lib/utils/adminUtils';
	import { copyToClipboard } from '$lib/utils/clipboard';
	import { handleMenuKeydown } from '$lib/utils/menuKeyboard';
	import AdminUserDetailPanel from '$lib/components/admin/AdminUserDetailPanel.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import TierBadge from '$lib/components/ui/TierBadge.svelte';

	export let loading = true;
	export let error = null;
	export let actionError = null;
	export let userTables = [];
	export let filteredUserTables = [];
	export let userSearchQuery = '';
	export let tierFilter = 'all';
	export let statusFilter = 'all';
	export let tierCounts = { all: 0, basic: 0, premium: 0, legacy: 0, banned: 0, paused: 0 };
	export let statusCounts = { all: 0, active: 0, paused: 0, warned: 0, overridden: 0 };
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
	let copiedUserId = null;
	let copyTimeoutId = null;

	let openMenuUserId = null;
	let menuPosition = { top: 0, right: 16 };

	$: hasActiveFilters =
		userSearchQuery.trim().length > 0 || tierFilter !== 'all' || statusFilter !== 'all';

	$: openMenuUser = openMenuUserId
		? filteredUserTables.find((u) => u.userId === openMenuUserId) || null
		: null;

	function clearFilters() {
		userSearchQuery = '';
		tierFilter = 'all';
		statusFilter = 'all';
	}

	function handleAvatarError(userId) {
		failedAvatarIds.add(userId);
		failedAvatarIds = new Set(failedAvatarIds);
	}

	function shortUserId(userId) {
		if (!userId) return '—';
		const s = String(userId);
		return s.length > 10 ? `${s.slice(0, 6)}…${s.slice(-4)}` : s;
	}

	function getUserInitial(table) {
		const name = (table.globalName || table.username || '?').trim();
		return name ? name.charAt(0).toUpperCase() : '?';
	}

	function getUserStatus(table) {
		if (table.scanningPaused) return 'paused';
		if (table.inactivityWarningSentAt) return 'warned';
		return 'active';
	}

	async function handleCopyId(userId) {
		if (!userId) return;
		const ok = await copyToClipboard(String(userId));
		if (!ok) return;
		copiedUserId = userId;
		if (copyTimeoutId) clearTimeout(copyTimeoutId);
		copyTimeoutId = setTimeout(() => {
			if (copiedUserId === userId) copiedUserId = null;
		}, 1800);
	}

	function toggleRowMenu(event, userId) {
		event.stopPropagation();
		if (openMenuUserId === userId) {
			openMenuUserId = null;
			return;
		}
		const rect = event.currentTarget.getBoundingClientRect();
		const estimatedMenuHeight = 290;
		const spaceBelow = window.innerHeight - rect.bottom;
		const openUpward = spaceBelow < estimatedMenuHeight && rect.top > estimatedMenuHeight;
		menuPosition = {
			top: openUpward ? Math.max(8, rect.top - estimatedMenuHeight - 6) : rect.bottom + 6,
			right: Math.max(8, window.innerWidth - rect.right)
		};
		openMenuUserId = userId;
	}

	function closeRowMenu() {
		openMenuUserId = null;
	}

	function handleWindowKeydown(event) {
		if (event.key === 'Escape' && openMenuUserId) {
			openMenuUserId = null;
		}
	}

	function handleSortKey(field) {
		toggleSort(field);
	}

	function ariaSortFor(field) {
		if (sortBy !== field) return 'none';
		return sortDirection === 'asc' ? 'ascending' : 'descending';
	}
</script>

<svelte:window
	on:click={closeRowMenu}
	on:keydown={handleWindowKeydown}
	on:scroll={closeRowMenu}
	on:resize={closeRowMenu}
/>

<section class="admin-section users-section">
	<div class="users-panel-header">
		<div class="users-heading">
			<div class="users-title-line">
				<div class="section-title-icon">
					<Icon name="users-cog" />
				</div>
				<h2>User Directory</h2>
				<span class="user-count-badge">
					{filteredUserTables.length} of {userTables.length}
				</span>
			</div>
			<p class="users-subtitle">
				Registered Seeker accounts, membership tiers, scanning state, and tracked lists.
			</p>
		</div>

		<div class="filter-bar">
			<div class="search-wrap">
				<Icon name="search" class="search-icon" />
				<input
					type="search"
					bind:value={userSearchQuery}
					placeholder="Search name, ID, tier, or notes…"
					aria-label="Filter users"
				/>
				{#if userSearchQuery}
					<button
						type="button"
						class="clear-input-btn"
						on:click={() => (userSearchQuery = '')}
						aria-label="Clear search"
						title="Clear search"
					>
						<Icon name="x" />
					</button>
				{/if}
			</div>

			<select class="filter-select" bind:value={tierFilter} aria-label="Filter by membership tier">
				<option value="all">All tiers ({tierCounts.all})</option>
				<option value="legacy">Legacy ({tierCounts.legacy})</option>
				<option value="premium">Premium ({tierCounts.premium})</option>
				<option value="basic">Basic ({tierCounts.basic})</option>
				<option value="banned">Banned ({tierCounts.banned})</option>
				{#if tierFilter === 'none'}
					<option value="none">Unassigned</option>
				{/if}
			</select>

			<select class="filter-select" bind:value={statusFilter} aria-label="Filter by account status">
				<option value="all">All status ({statusCounts.all})</option>
				<option value="active">Active ({statusCounts.active})</option>
				<option value="paused">Paused ({statusCounts.paused})</option>
				<option value="warned">Warned ({statusCounts.warned})</option>
				<option value="overridden">Tier override ({statusCounts.overridden})</option>
			</select>

			{#if hasActiveFilters}
				<button
					type="button"
					class="btn btn-secondary btn-sm clear-filters-btn"
					on:click={clearFilters}
				>
					Clear
				</button>
			{/if}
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
				class="alert-dismiss-btn"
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
		<div class="users-empty-state">
			<Icon name="user-x" />
			{#if userSearchQuery.trim()}
				<p>
					No users match “{userSearchQuery.trim()}”{tierFilter !== 'all' || statusFilter !== 'all'
						? ' with the current filters.'
						: '.'}
				</p>
			{:else if hasActiveFilters}
				<p>No users match the selected tier or status filters.</p>
			{:else}
				<p>No registered users found yet.</p>
			{/if}
			{#if hasActiveFilters}
				<button type="button" class="btn btn-secondary btn-sm" on:click={clearFilters}>
					Clear filters
				</button>
			{/if}
		</div>
	{:else}
		<!-- Desktop Compact Table -->
		<div class="table-wrap desktop-only">
			<table class="data-table">
				<thead>
					<tr>
						<th aria-sort={ariaSortFor('username')}>
							<button
								type="button"
								class="th-sort-btn"
								class:active={sortBy === 'username'}
								on:click={() => handleSortKey('username')}
							>
								<span>User</span>
								{#if sortBy === 'username'}
									<Icon name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'} />
								{/if}
							</button>
						</th>
						<th aria-sort={ariaSortFor('tier')}>
							<button
								type="button"
								class="th-sort-btn"
								class:active={sortBy === 'tier'}
								on:click={() => handleSortKey('tier')}
							>
								<span>Tier</span>
								{#if sortBy === 'tier'}
									<Icon name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'} />
								{/if}
							</button>
						</th>
						<th>Status</th>
						<th>Stores</th>
						<th class="num" aria-sort={ariaSortFor('itemCount')}>
							<button
								type="button"
								class="th-sort-btn align-right"
								class:active={sortBy === 'itemCount'}
								on:click={() => handleSortKey('itemCount')}
							>
								<span>Cards</span>
								{#if sortBy === 'itemCount'}
									<Icon name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'} />
								{/if}
							</button>
						</th>
						<th class="num" aria-sort={ariaSortFor('lastAccessed')}>
							<button
								type="button"
								class="th-sort-btn align-right"
								class:active={sortBy === 'lastAccessed'}
								on:click={() => handleSortKey('lastAccessed')}
							>
								<span>Last Login</span>
								{#if sortBy === 'lastAccessed'}
									<Icon name={sortDirection === 'asc' ? 'arrow-up' : 'arrow-down'} />
								{/if}
							</button>
						</th>
						<th class="actions-col"><span class="sr-only">Actions</span></th>
					</tr>
				</thead>
				<tbody>
					{#each filteredUserTables as table (table.userId)}
						{@const storeSummary = getEnabledStoresSummary(table)}
						{@const safeAvatar = sanitizeExternalUrl(table.avatarUrl)}
						{@const isExpanded = expandedTable === table.userId}
						{@const userStatus = getUserStatus(table)}
						{@const hasFeedback = requeueFeedback && requeueFeedback.userId === table.userId}
						<tr class="user-row" class:is-expanded={isExpanded}>
							<td>
								<div class="user-cell">
									<button
										type="button"
										class="user-expand-btn"
										aria-expanded={isExpanded}
										on:click={() => onExpandTable(table.userId)}
										disabled={!token}
										title={isExpanded ? 'Collapse card list' : 'View user details and card list'}
									>
										{#if safeAvatar && !failedAvatarIds.has(table.userId)}
											<img
												src={safeAvatar}
												alt=""
												class="row-avatar"
												loading="lazy"
												on:error={() => handleAvatarError(table.userId)}
											/>
										{:else}
											<span class="row-avatar-fallback" aria-hidden="true">
												{getUserInitial(table)}
											</span>
										{/if}
										<span class="row-identity">
											<span class="row-name-line">
												<span class="row-name">{table.globalName || table.username}</span>
												{#if table.globalName && table.username && table.globalName !== table.username}
													<span class="row-handle">@{table.username}</span>
												{/if}
												{#if table.adminNotes}
													<span class="note-indicator" title="Note: {table.adminNotes}">
														<Icon name="sticky-note" />
													</span>
												{/if}
											</span>
										</span>
									</button>
									<button
										type="button"
										class="row-id-copy"
										on:click|stopPropagation={() => handleCopyId(table.userId)}
										title={copiedUserId === table.userId
											? 'Copied Discord ID'
											: `Copy Discord ID: ${table.userId}`}
										aria-label="Copy user ID {table.userId}"
									>
										<span>{shortUserId(table.userId)}</span>
										<Icon name={copiedUserId === table.userId ? 'check' : 'copy'} />
									</button>
								</div>
							</td>
							<td>
								<div class="tier-cell">
									<TierBadge tier={table.membershipTier} />
									{#if table.tierOverride}
										<span class="override-tag" title="Tier manually overridden by admin">
											Override
										</span>
									{/if}
								</div>
							</td>
							<td>
								{#if userStatus === 'paused'}
									<span
										class="status-pill paused"
										title="Scanning & digests paused{table.scanningPausedAt
											? ` since ${formatLocalDate(table.scanningPausedAt)}`
											: ''}"
									>
										<Icon name="moon" />
										<span>Paused</span>
									</span>
								{:else if userStatus === 'warned'}
									<span
										class="status-pill warned"
										title="Inactivity warning sent {formatLocalDate(table.inactivityWarningSentAt)}"
									>
										<Icon name="hourglass" />
										<span>Warned</span>
									</span>
								{:else}
									<span class="status-pill active">Active</span>
								{/if}
							</td>
							<td>
								<div class="stores-cell">
									<span
										class="mono stores-ratio"
										title="Enabled stores ({storeSummary.count}/{storeSummary.total}): {storeSummary.names.join(
											', '
										) || 'None'}"
									>
										{storeSummary.count}/{storeSummary.total}
									</span>
									{#if table.minCondition && table.minCondition !== 'ANY'}
										<span
											class="cond-mini-tag"
											title="Default minimum condition: {table.minCondition}+"
										>
											{table.minCondition === 'NM' ? 'NM' : `${table.minCondition}+`}
										</span>
									{/if}
								</div>
							</td>
							<td class="num mono">{table.itemCount ?? 0}</td>
							<td class="num mono muted-cell" title={formatLocalDate(table.lastAccessed)}>
								{formatRelativeTime(table.lastAccessed)}
							</td>
							<td class="actions-col">
								<div class="row-actions">
									<button
										type="button"
										class="row-icon-btn"
										on:click={() => onExpandTable(table.userId)}
										disabled={!token}
										aria-expanded={isExpanded}
										aria-label={isExpanded ? 'Collapse card list' : 'Expand card list'}
										title={isExpanded ? 'Collapse card list' : 'Expand card list'}
									>
										<Icon name={isExpanded ? 'chevron-up' : 'chevron-down'} />
									</button>
									<button
										type="button"
										class="row-icon-btn"
										class:active={openMenuUserId === table.userId}
										on:click={(e) => toggleRowMenu(e, table.userId)}
										disabled={!token}
										aria-haspopup="menu"
										aria-expanded={openMenuUserId === table.userId}
										aria-label="More actions for {table.globalName || table.username}"
										title="More actions"
									>
										{#if requeuingUser === table.userId || togglingPauseUserId === table.userId}
											<Icon name="loader" spin />
										{:else}
											<Icon name="more-vertical" />
										{/if}
									</button>
								</div>
							</td>
						</tr>

						{#if hasFeedback}
							<tr class="feedback-row">
								<td colspan="7">
									<div class="requeue-feedback-banner {requeueFeedback.type}">
										<Icon
											name={requeueFeedback.type === 'success' ? 'check-circle' : 'alert-circle'}
										/>
										<span>{requeueFeedback.text}</span>
									</div>
								</td>
							</tr>
						{/if}

						{#if isExpanded}
							<tr class="detail-row">
								<td colspan="7" class="detail-cell">
									<AdminUserDetailPanel
										userTable={table}
										cards={expandedTableData}
										loading={tableDataLoading}
										error={tableDataError}
										{requeuingUser}
										{togglingPauseUserId}
										{token}
										{openTierModal}
										{openNotesModal}
										{handleRequeueChecks}
										{toggleScanningPaused}
										{promptDeleteAccount}
									/>
								</td>
							</tr>
						{/if}
					{/each}
				</tbody>
			</table>
		</div>

		<!-- Mobile Stacked Directory -->
		<div class="mobile-user-list mobile-only">
			{#each filteredUserTables as table (table.userId)}
				{@const storeSummary = getEnabledStoresSummary(table)}
				{@const safeAvatar = sanitizeExternalUrl(table.avatarUrl)}
				{@const isExpanded = expandedTable === table.userId}
				{@const userStatus = getUserStatus(table)}
				{@const hasFeedback = requeueFeedback && requeueFeedback.userId === table.userId}
				<div class="mobile-user-card" class:is-expanded={isExpanded}>
					<div class="mobile-card-top">
						<button
							type="button"
							class="user-expand-btn"
							aria-expanded={isExpanded}
							on:click={() => onExpandTable(table.userId)}
							disabled={!token}
						>
							{#if safeAvatar && !failedAvatarIds.has(table.userId)}
								<img
									src={safeAvatar}
									alt=""
									class="row-avatar"
									loading="lazy"
									on:error={() => handleAvatarError(table.userId)}
								/>
							{:else}
								<span class="row-avatar-fallback" aria-hidden="true">
									{getUserInitial(table)}
								</span>
							{/if}
							<span class="row-identity">
								<span class="row-name-line">
									<span class="row-name">{table.globalName || table.username}</span>
									{#if table.adminNotes}
										<span class="note-indicator" title="Note: {table.adminNotes}">
											<Icon name="sticky-note" />
										</span>
									{/if}
								</span>
								<span class="mobile-meta-line">
									{table.itemCount ?? 0} cards · {storeSummary.count}/{storeSummary.total} stores ·
									{formatRelativeTime(table.lastAccessed)}
								</span>
							</span>
						</button>
						<div class="row-actions">
							<button
								type="button"
								class="row-icon-btn"
								on:click={() => onExpandTable(table.userId)}
								disabled={!token}
								aria-expanded={isExpanded}
								aria-label={isExpanded ? 'Collapse card list' : 'Expand card list'}
							>
								<Icon name={isExpanded ? 'chevron-up' : 'chevron-down'} />
							</button>
							<button
								type="button"
								class="row-icon-btn"
								on:click={(e) => toggleRowMenu(e, table.userId)}
								disabled={!token}
								aria-haspopup="menu"
								aria-expanded={openMenuUserId === table.userId}
								aria-label="More actions for {table.globalName || table.username}"
							>
								<Icon name="more-vertical" />
							</button>
						</div>
					</div>
					<div class="mobile-badges-row">
						<TierBadge tier={table.membershipTier} />
						{#if table.tierOverride}
							<span class="override-tag">Override</span>
						{/if}
						{#if userStatus === 'paused'}
							<span class="status-pill paused"><Icon name="moon" /> <span>Paused</span></span>
						{:else if userStatus === 'warned'}
							<span class="status-pill warned"><Icon name="hourglass" /> <span>Warned</span></span>
						{:else}
							<span class="status-pill active">Active</span>
						{/if}
						<button
							type="button"
							class="row-id-copy"
							on:click|stopPropagation={() => handleCopyId(table.userId)}
							aria-label="Copy user ID {table.userId}"
						>
							<span>{shortUserId(table.userId)}</span>
							<Icon name={copiedUserId === table.userId ? 'check' : 'copy'} />
						</button>
					</div>

					{#if hasFeedback}
						<div class="requeue-feedback-banner {requeueFeedback.type}">
							<Icon name={requeueFeedback.type === 'success' ? 'check-circle' : 'alert-circle'} />
							<span>{requeueFeedback.text}</span>
						</div>
					{/if}

					{#if isExpanded}
						<AdminUserDetailPanel
							userTable={table}
							cards={expandedTableData}
							loading={tableDataLoading}
							error={tableDataError}
							{requeuingUser}
							{togglingPauseUserId}
							{token}
							{openTierModal}
							{openNotesModal}
							{handleRequeueChecks}
							{toggleScanningPaused}
							{promptDeleteAccount}
						/>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</section>

<!-- Fixed row action menu (escapes table horizontal scroll clipping) -->
{#if openMenuUser}
	<!-- svelte-ignore a11y-click-events-have-key-events a11y-interactive-supports-focus -->
	<div
		class="row-action-menu"
		role="menu"
		tabindex="-1"
		style="top: {menuPosition.top}px; right: {menuPosition.right}px;"
		on:click|stopPropagation
		on:keydown={handleMenuKeydown}
	>
		<button
			type="button"
			class="menu-item"
			role="menuitem"
			on:click={() => {
				onExpandTable(openMenuUser.userId);
				closeRowMenu();
			}}
		>
			<Icon name={expandedTable === openMenuUser.userId ? 'chevron-up' : 'layers'} />
			<span>{expandedTable === openMenuUser.userId ? 'Hide Cards' : 'View Cards'}</span>
		</button>
		<button
			type="button"
			class="menu-item"
			role="menuitem"
			on:click={() => {
				openTierModal(openMenuUser);
				closeRowMenu();
			}}
		>
			<Icon name="edit" />
			<span>Edit Tier</span>
		</button>
		<button
			type="button"
			class="menu-item"
			role="menuitem"
			on:click={() => {
				openNotesModal(openMenuUser);
				closeRowMenu();
			}}
		>
			<Icon name="sticky-note" />
			<span>{openMenuUser.adminNotes ? 'Edit Note' : 'Add Note'}</span>
		</button>
		<button
			type="button"
			class="menu-item"
			role="menuitem"
			on:click={() => {
				handleCopyId(openMenuUser.userId);
				closeRowMenu();
			}}
		>
			<Icon name="copy" />
			<span>Copy Discord ID</span>
		</button>
		<div class="menu-divider" role="separator"></div>
		<button
			type="button"
			class="menu-item"
			role="menuitem"
			disabled={requeuingUser === openMenuUser.userId}
			on:click={() => {
				handleRequeueChecks(openMenuUser.userId, openMenuUser.username);
				closeRowMenu();
			}}
		>
			<Icon name="refresh" />
			<span>Requeue Stock Checks</span>
		</button>
		<button
			type="button"
			class="menu-item"
			role="menuitem"
			disabled={togglingPauseUserId === openMenuUser.userId}
			on:click={() => {
				toggleScanningPaused(openMenuUser);
				closeRowMenu();
			}}
		>
			<Icon name={openMenuUser.scanningPaused ? 'play' : 'pause'} />
			<span>{openMenuUser.scanningPaused ? 'Resume Scanning' : 'Pause Scanning'}</span>
		</button>
		<div class="menu-divider" role="separator"></div>
		<button
			type="button"
			class="menu-item danger"
			role="menuitem"
			on:click={() => {
				promptDeleteAccount(openMenuUser);
				closeRowMenu();
			}}
		>
			<Icon name="trash" />
			<span>Delete Account</span>
		</button>
	</div>
{/if}

<style>
	.users-panel-header {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		padding-bottom: 1rem;
		margin-bottom: 1rem;
		border-bottom: 1px solid var(--color-border);
	}

	.users-heading {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	.users-title-line {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	.users-title-line h2 {
		flex-grow: 0;
	}

	.users-subtitle {
		margin: 0;
		font-size: 0.84rem;
		color: var(--color-text-secondary);
	}

	.user-count-badge {
		display: inline-flex;
		align-items: center;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
		font-family: var(--font-mono);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		padding: 0.18rem 0.55rem;
		border-radius: var(--radius-xs);
		font-size: 0.72rem;
		font-weight: 600;
	}

	.filter-bar {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.search-wrap {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0 0.65rem;
		height: var(--control-height, 34px);
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-muted);
		transition:
			border-color var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.search-wrap:focus-within {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.search-wrap :global(.search-icon) {
		font-size: 0.88rem;
		flex-shrink: 0;
	}

	.search-wrap input {
		border: none;
		background: transparent;
		color: var(--color-text-primary);
		font-size: 0.84rem;
		outline: none;
		width: 220px;
	}

	.clear-input-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		padding: 0.15rem;
		color: var(--color-text-muted);
		cursor: pointer;
	}

	.clear-input-btn:hover {
		color: var(--color-text-primary);
	}

	.filter-select {
		height: var(--control-height, 34px);
		padding: 0 0.65rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.82rem;
		font-weight: 500;
		cursor: pointer;
		outline: none;
		transition: border-color var(--transition-fast);
	}

	.filter-select:focus {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.clear-filters-btn {
		height: var(--control-height, 34px);
	}

	.action-error-banner {
		margin-bottom: 1rem;
		justify-content: space-between;
	}

	.action-error-copy {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}

	.alert-dismiss-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: none;
		border: none;
		color: inherit;
		padding: 0.2rem;
		cursor: pointer;
		opacity: 0.8;
	}

	.alert-dismiss-btn:hover {
		opacity: 1;
	}

	.users-empty-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.65rem;
		padding: 2.5rem 1rem;
		text-align: center;
		color: var(--color-text-muted);
	}

	.users-empty-state :global(.cot-icon) {
		font-size: 1.85rem;
		opacity: 0.55;
	}

	.users-empty-state p {
		margin: 0;
		font-size: 0.9rem;
	}

	/* Table Layout (matches Lattice Pilot Directory) */
	.table-wrap {
		width: 100%;
		overflow-x: auto;
	}

	.data-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.85rem;
	}

	.data-table thead th {
		text-align: left;
		padding: 0.55rem 0.75rem;
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
		border-bottom: 1px solid var(--color-border);
		white-space: nowrap;
	}

	.data-table thead th.num,
	.data-table tbody td.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}

	.th-sort-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		background: none;
		border: none;
		padding: 0;
		font: inherit;
		text-transform: inherit;
		letter-spacing: inherit;
		color: inherit;
		cursor: pointer;
		transition: color var(--transition-fast);
	}

	.th-sort-btn.align-right {
		justify-content: flex-end;
		width: 100%;
	}

	.th-sort-btn:hover,
	.th-sort-btn.active {
		color: var(--color-text-primary);
	}

	.data-table tbody tr.user-row td {
		padding: 0.6rem 0.75rem;
		border-bottom: 1px solid var(--color-border);
		vertical-align: middle;
		transition: background-color var(--transition-fast);
	}

	.data-table tbody tr.user-row:hover td {
		background: var(--color-bg-hover);
	}

	.data-table tbody tr.user-row.is-expanded td {
		background: var(--color-bg-secondary);
		border-bottom-color: transparent;
	}

	.data-table tbody tr.detail-row td.detail-cell {
		padding: 0;
		border-bottom: 1px solid var(--color-border);
	}

	.data-table tbody tr.feedback-row td {
		padding: 0 0.75rem 0.6rem;
		border-bottom: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
	}

	.user-cell {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-width: 0;
	}

	.user-expand-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.65rem;
		background: none;
		border: none;
		padding: 0;
		text-align: left;
		color: inherit;
		cursor: pointer;
		min-width: 0;
		flex: 0 1 auto;
	}

	.user-expand-btn:disabled {
		cursor: default;
	}

	.user-expand-btn:hover:not(:disabled) .row-name {
		color: var(--color-primary);
	}

	.row-avatar,
	.row-avatar-fallback {
		width: 30px;
		height: 30px;
		border-radius: var(--radius-xs);
		flex-shrink: 0;
	}

	.row-avatar {
		object-fit: cover;
		border: 1px solid var(--color-border);
	}

	.row-avatar-fallback {
		background: var(--color-primary);
		color: var(--color-text-on-primary);
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
		font-size: 0.8rem;
	}

	.row-identity {
		display: flex;
		flex-direction: column;
		min-width: 0;
	}

	.row-name-line {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-width: 0;
	}

	.row-name {
		font-weight: 600;
		color: var(--color-text-primary);
		white-space: nowrap;
		transition: color var(--transition-fast);
	}

	.row-handle {
		font-size: 0.78rem;
		color: var(--color-text-muted);
		white-space: nowrap;
	}

	.note-indicator {
		display: inline-flex;
		align-items: center;
		color: var(--color-text-muted);
		font-size: 0.78rem;
		cursor: help;
	}

	.row-id-copy {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		background: none;
		border: none;
		padding: 0.1rem 0.3rem;
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-size: 0.7rem;
		color: var(--color-text-muted);
		cursor: pointer;
		white-space: nowrap;
		flex-shrink: 0;
		transition:
			background-color var(--transition-fast),
			color var(--transition-fast);
	}

	.row-id-copy:hover {
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
	}

	.tier-cell {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		white-space: nowrap;
	}

	.override-tag {
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.1rem 0.38rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
	}

	.status-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.28rem;
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.14rem 0.45rem;
		border-radius: var(--radius-xs);
		white-space: nowrap;
	}

	.status-pill.active {
		color: var(--color-text-secondary);
		background: transparent;
		padding-left: 0;
	}

	.status-pill.active::before {
		content: '';
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--color-success);
		flex-shrink: 0;
	}

	.status-pill.paused {
		background: var(--color-warning-bg);
		border: 1px solid var(--color-warning-border);
		color: var(--color-warning);
	}

	.status-pill.warned {
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		color: var(--color-primary);
	}

	.stores-cell {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		white-space: nowrap;
	}

	.stores-ratio {
		color: var(--color-text-secondary);
		font-size: 0.8rem;
		cursor: help;
	}

	.cond-mini-tag {
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.06rem 0.3rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-muted);
	}

	.mono {
		font-family: var(--font-mono);
	}

	.muted-cell {
		color: var(--color-text-secondary);
		font-size: 0.78rem;
		white-space: nowrap;
	}

	.actions-col {
		width: 72px;
		text-align: right;
	}

	.row-actions {
		display: inline-flex;
		align-items: center;
		gap: 0.25rem;
		justify-content: flex-end;
	}

	.row-icon-btn {
		width: 30px;
		height: 30px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-xs);
		border: 1px solid transparent;
		background: transparent;
		color: var(--color-text-secondary);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.row-icon-btn:hover:not(:disabled),
	.row-icon-btn.active {
		background: var(--color-bg-secondary);
		border-color: var(--color-border);
		color: var(--color-text-primary);
	}

	.row-icon-btn:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.requeue-feedback-banner {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.5rem 0.85rem;
		border-radius: var(--radius-sm);
		font-size: 0.82rem;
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

	/* Floating Action Menu */
	.row-action-menu {
		position: fixed;
		z-index: 1500;
		min-width: 196px;
		padding: 0.35rem;
		border-radius: var(--radius-sm);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		box-shadow: var(--shadow-lg, var(--shadow-md));
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}

	.menu-item {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		width: 100%;
		padding: 0.45rem 0.65rem;
		border: none;
		border-radius: var(--radius-xs);
		background: transparent;
		color: var(--color-text-primary);
		font-size: 0.82rem;
		font-weight: 500;
		text-align: left;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			color var(--transition-fast);
	}

	.menu-item :global(.cot-icon) {
		color: var(--color-text-secondary);
		font-size: 0.9rem;
		flex-shrink: 0;
	}

	.menu-item:hover:not(:disabled) {
		background: var(--color-bg-hover);
	}

	.menu-item:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.menu-item.danger {
		color: var(--color-error);
	}

	.menu-item.danger :global(.cot-icon) {
		color: var(--color-error);
	}

	.menu-item.danger:hover:not(:disabled) {
		background: var(--color-error-bg);
	}

	.menu-divider {
		height: 1px;
		margin: 0.25rem 0.4rem;
		background: var(--color-border);
	}

	/* Responsive Visibility */
	.mobile-only {
		display: none;
	}

	.sr-only {
		position: absolute;
		width: 1px;
		height: 1px;
		padding: 0;
		margin: -1px;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	@media (max-width: 768px) {
		.desktop-only {
			display: none;
		}

		.mobile-only {
			display: flex;
			flex-direction: column;
			gap: 0.65rem;
		}

		.filter-bar {
			width: 100%;
		}

		.search-wrap {
			flex: 1 1 100%;
		}

		.search-wrap input {
			width: 100%;
		}

		.filter-select {
			flex: 1 1 calc(50% - 0.25rem);
			min-width: 0;
		}

		.mobile-user-card {
			border: 1px solid var(--color-border);
			border-radius: var(--radius-sm);
			background: var(--color-bg-secondary);
			overflow: hidden;
		}

		.mobile-user-card.is-expanded {
			border-color: var(--color-primary-border);
		}

		.mobile-card-top {
			display: flex;
			align-items: center;
			justify-content: space-between;
			gap: 0.5rem;
			padding: 0.7rem 0.75rem 0.4rem;
		}

		.mobile-card-top .user-expand-btn {
			flex: 1 1 auto;
		}

		.mobile-meta-line {
			font-size: 0.74rem;
			color: var(--color-text-muted);
			font-variant-numeric: tabular-nums;
		}

		.mobile-badges-row {
			display: flex;
			align-items: center;
			flex-wrap: wrap;
			gap: 0.4rem;
			padding: 0 0.75rem 0.7rem;
		}
	}
</style>
