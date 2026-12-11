<script>
	import { onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import { fetchWithAuth } from '$lib/utils/api';
	import '$lib/styles/admin.css';
	import AdminModals from '$lib/components/admin/AdminModals.svelte';
	import AdminOverviewTab from '$lib/components/admin/AdminOverviewTab.svelte';
	import AdminBannerTab from '$lib/components/admin/AdminBannerTab.svelte';
	import AdminHealthTab from '$lib/components/admin/AdminHealthTab.svelte';
	import AdminUsersTab from '$lib/components/admin/AdminUsersTab.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import {
		MARKETPLACE_METRICS,
		formatDuration,
		formatLocalDate,
		isMarketplaceEnabled
	} from '$lib/utils/adminUtils';
	import {
		PUBLIC_GET_USER_TABLES_FUNCTION_URL,
		PUBLIC_GET_SEEKING_LIST_FUNCTION_URL,
		PUBLIC_DELETE_USER_ACCOUNT_FUNCTION_URL,
		PUBLIC_GET_SYSTEM_STATUS_FUNCTION_URL,
		PUBLIC_GET_BANNER_FUNCTION_URL,
		PUBLIC_UPDATE_BANNER_FUNCTION_URL,
		PUBLIC_UPDATE_USER_SETTING_FUNCTION_URL
	} from '$env/static/public';
	import * as publicEnv from '$env/static/public';

	// State variables
	let userTables = [];
	let userSearchQuery = '';
	let tierFilter = 'all'; // 'all', 'basic', 'premium', 'legacy', 'none'
	let sortBy = 'lastAccessed'; // 'username', 'userId', 'itemCount', 'tier', 'lastAccessed'
	let sortDirection = 'desc'; // 'asc', 'desc'
	let expandedTable = null;
	let expandedTableData = [];
	let loading = true; // Loading state for user tables list
	let tableDataLoading = false; // Separate loading state for expanded table data
	let tableDataError = null; // Error display for expanded user table data
	let tableDataRequestId = 0; // Monotonic guard against stale accordion responses
	let statusLoading = true; // Loading state for system status
	let error = null; // Top-level user list load error
	let actionError = null; // Non-fatal error for single-user actions (tier, notes, pause, delete)
	let statusError = null; // Error display for system status
	let systemStatus = null;
	let activeTab = 'overview'; // 'overview' | 'health' | 'users' | 'banner'
	let adminTabReady = false;

	onMount(() => {
		try {
			const saved = localStorage.getItem('seeker_admin_tab');
			if (saved && ['overview', 'health', 'users', 'banner'].includes(saved)) {
				activeTab = saved;
			}
		} catch (e) {
			/* Ignore storage access errors */
		}
		adminTabReady = true;
	});

	$: if (adminTabReady && typeof localStorage !== 'undefined') {
		try {
			localStorage.setItem('seeker_admin_tab', activeTab);
		} catch (e) {
			/* Ignore storage access errors */
		}
	}

	// Tier counts for filter pills
	$: tierCounts = {
		all: userTables.length,
		basic: userTables.filter((t) => (t.membershipTier || 'Basic').toLowerCase() === 'basic').length,
		premium: userTables.filter((t) => (t.membershipTier || '').toLowerCase() === 'premium').length,
		legacy: userTables.filter((t) => (t.membershipTier || '').toLowerCase() === 'legacy').length,
		banned: userTables.filter((t) => (t.membershipTier || '').toLowerCase() === 'banned').length,
		paused: userTables.filter((t) => Boolean(t.scanningPaused)).length
	};

	function toggleSort(field) {
		if (sortBy === field) {
			sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
		} else {
			sortBy = field;
			sortDirection = field === 'username' || field === 'userId' ? 'asc' : 'desc';
		}
	}

	// Reactive variables from auth store
	$: user = $auth.user;
	$: token = $auth.token;
	$: authLoading = $auth.isLoading;
	$: isAuthenticated = $auth.isAuthenticated;

	// Authorization check (strictly exclude demo sessions; trust normalized auth store)
	$: isAdmin = !$auth.isDemo && Boolean(user?.isAdmin);
	$: isAuthorized = isAuthenticated && isAdmin;
	$: showUnauthorized = !authLoading && (!isAuthenticated || !isAdmin);

	// Redirect if unauthorized after loading finishes
	$: if (showUnauthorized) {
		console.warn('Admin Page: User is not authorized.');
	}

	// Filtered & sorted users for admin management
	$: filteredUserTables = userTables
		.filter((table) => {
			if (tierFilter !== 'all') {
				if (tierFilter === 'paused') {
					if (!table.scanningPaused) return false;
				} else {
					const tier = (table.membershipTier || 'basic').toLowerCase();
					if (tierFilter === 'none') {
						if (tier !== 'none' && tier !== '') return false;
					} else if (tier !== tierFilter) {
						return false;
					}
				}
			}
			if (!userSearchQuery.trim()) return true;
			const q = userSearchQuery.toLowerCase();
			return (
				(table.username && table.username.toLowerCase().includes(q)) ||
				(table.globalName && table.globalName.toLowerCase().includes(q)) ||
				(table.userId && table.userId.toLowerCase().includes(q)) ||
				(table.membershipTier && table.membershipTier.toLowerCase().includes(q)) ||
				(table.adminNotes && table.adminNotes.toLowerCase().includes(q))
			);
		})
		.sort((a, b) => {
			let cmp = 0;
			if (sortBy === 'username') {
				const nameA = a.globalName || a.username || '';
				const nameB = b.globalName || b.username || '';
				cmp = nameA.localeCompare(nameB);
			} else if (sortBy === 'userId') {
				cmp = (a.userId || '').localeCompare(b.userId || '');
			} else if (sortBy === 'itemCount') {
				cmp = (a.itemCount || 0) - (b.itemCount || 0);
			} else if (sortBy === 'tier') {
				const rank = { legacy: 3, premium: 2, basic: 1, none: 0, banned: -1 };
				const rankA = rank[(a.membershipTier || '').toLowerCase()] ?? 0;
				const rankB = rank[(b.membershipTier || '').toLowerCase()] ?? 0;
				cmp = rankA - rankB;
			} else if (sortBy === 'lastAccessed') {
				const timeA = a.lastAccessed ? new Date(a.lastAccessed).getTime() : 0;
				const timeB = b.lastAccessed ? new Date(b.lastAccessed).getTime() : 0;
				cmp = timeA - timeB;
			}
			return sortDirection === 'asc' ? cmp : -cmp;
		});

	// --- API Call Functions ---

	async function loadUserTables() {
		if (!isAuthorized) return;
		loading = true;
		error = null;
		actionError = null;
		try {
			const response = await fetchWithAuth(PUBLIC_GET_USER_TABLES_FUNCTION_URL);

			if (!response) {
				error = 'Authentication failed while fetching user tables.';
				console.error(error);
				return;
			}

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(`Failed to load user tables (Status: ${response.status}): ${errorText}`);
			}
			userTables = await response.json();
		} catch (e) {
			error = e.message;
			console.error('Error loading user tables:', e);
		} finally {
			loading = false;
		}
	}

	async function loadTableData(targetUserId) {
		if (!isAuthorized) return;
		const requestId = ++tableDataRequestId;
		tableDataLoading = true;
		tableDataError = null;
		expandedTableData = [];
		try {
			const urlWithQuery = `${PUBLIC_GET_SEEKING_LIST_FUNCTION_URL}?targetUserId=${encodeURIComponent(targetUserId)}`;
			const response = await fetchWithAuth(urlWithQuery);

			if (requestId !== tableDataRequestId || expandedTable !== targetUserId) return;

			if (!response) {
				tableDataError = `Authentication failed while fetching data for user ${targetUserId}.`;
				console.error(tableDataError);
				return;
			}

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(
					`Failed to load seeking list for ${targetUserId} (Status: ${response.status}): ${errorText}`
				);
			}
			const responseData = await response.json();
			if (requestId !== tableDataRequestId || expandedTable !== targetUserId) return;
			expandedTableData = responseData.cards || [];
		} catch (e) {
			if (requestId !== tableDataRequestId || expandedTable !== targetUserId) return;
			console.error(`Error loading table data for ${targetUserId}:`, e);
			tableDataError = e.message;
			expandedTableData = [];
		} finally {
			if (requestId === tableDataRequestId) {
				tableDataLoading = false;
			}
		}
	}

	function handleExpandTable(userId) {
		if (expandedTable === userId) {
			tableDataRequestId++;
			expandedTable = null;
			expandedTableData = [];
			tableDataLoading = false;
			tableDataError = null;
		} else {
			expandedTable = userId;
			loadTableData(userId);
		}
	}

	// Delete confirmation modal state
	let showDeleteModal = false;
	let userToDelete = null;
	let isDeletingUser = false;

	// Requeue stock checks state
	let requeuingUser = null;
	let requeueFeedback = null;

	async function handleRequeueChecks(targetUserId, _username) {
		if (requeuingUser || !isAuthorized) return;
		requeuingUser = targetUserId;
		requeueFeedback = null;
		try {
			const requeueUrl =
				publicEnv.PUBLIC_REQUEUE_USER_STOCK_CHECKS_FUNCTION_URL ||
				'https://seeker.azure-api.net/seeker/requeueUserStockChecks';
			const response = await fetchWithAuth(requeueUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ targetUserId })
			});

			if (!response || !response.ok) {
				const errText = response ? await response.text() : 'Network error';
				throw new Error(errText || 'Failed to requeue stock checks');
			}

			const data = await response.json();
			requeueFeedback = {
				userId: targetUserId,
				text: `Queued ${data.cards_queued ?? 0} cards (${data.total_messages ?? 0} checks) across ${data.marketplaces?.join(', ') || 'all marketplaces'}.`,
				type: 'success'
			};
		} catch (err) {
			requeueFeedback = {
				userId: targetUserId,
				text: err.message || 'Error requeuing checks.',
				type: 'error'
			};
		} finally {
			requeuingUser = null;
			setTimeout(() => {
				if (requeueFeedback && requeueFeedback.userId === targetUserId) {
					requeueFeedback = null;
				}
			}, 6000);
		}
	}

	function promptDeleteAccount(targetUserId) {
		userToDelete = targetUserId;
		showDeleteModal = true;
	}

	function closeDeleteModal() {
		if (isDeletingUser) return;
		showDeleteModal = false;
		userToDelete = null;
	}

	// Tier override modal state & functions
	let showTierModal = false;
	let userToEditTier = null;
	let selectedTier = 'Basic';
	let isUpdatingTier = false;

	function openTierModal(table) {
		userToEditTier = table;
		selectedTier = table.tierOverride ? table.membershipTier || 'Basic' : 'None';
		showTierModal = true;
	}

	function closeTierModal(force = false) {
		if (isUpdatingTier && force !== true) return;
		showTierModal = false;
		userToEditTier = null;
	}

	async function handleSaveTier() {
		if (!userToEditTier || !isAuthorized) return;
		isUpdatingTier = true;
		actionError = null;
		try {
			const response = await fetchWithAuth(PUBLIC_UPDATE_USER_SETTING_FUNCTION_URL, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					targetUserId: userToEditTier.userId,
					settingName: 'membershipTier',
					settingValue: selectedTier
				})
			});
			if (!response || !response.ok) {
				const errText = response ? await response.text() : 'Network error';
				throw new Error(`Failed to update tier: ${errText}`);
			}
			if (selectedTier === 'None') {
				closeTierModal(true);
				await loadUserTables();
			} else {
				userTables = userTables.map((u) => {
					if (u.userId === userToEditTier.userId) {
						return {
							...u,
							membershipTier: selectedTier,
							tierOverride: true
						};
					}
					return u;
				});
				closeTierModal(true);
			}
		} catch (e) {
			console.error('Error updating user tier:', e);
			actionError = e.message;
		} finally {
			isUpdatingTier = false;
		}
	}

	// Admin User Notes state & functions
	let showNotesModal = false;
	let userToEditNotes = null;
	let notesDraft = '';
	let isUpdatingNotes = false;

	function openNotesModal(table) {
		userToEditNotes = table;
		notesDraft = table.adminNotes || '';
		showNotesModal = true;
	}

	function closeNotesModal(force = false) {
		if (isUpdatingNotes && force !== true) return;
		showNotesModal = false;
		userToEditNotes = null;
	}

	async function handleSaveNotes() {
		if (!userToEditNotes || !isAuthorized) return;
		isUpdatingNotes = true;
		actionError = null;
		const trimmedNotes = notesDraft.trim();
		try {
			const response = await fetchWithAuth(PUBLIC_UPDATE_USER_SETTING_FUNCTION_URL, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					targetUserId: userToEditNotes.userId,
					settingName: 'adminNotes',
					settingValue: trimmedNotes
				})
			});
			if (!response || !response.ok) {
				const errText = response ? await response.text() : 'Network error';
				throw new Error(`Failed to update admin notes: ${errText}`);
			}
			userTables = userTables.map((u) =>
				u.userId === userToEditNotes.userId ? { ...u, adminNotes: trimmedNotes } : u
			);
			closeNotesModal(true);
		} catch (e) {
			console.error('Error updating admin notes:', e);
			actionError = e.message;
		} finally {
			isUpdatingNotes = false;
		}
	}

	let togglingPauseUserId = null;

	async function toggleScanningPaused(table) {
		if (!table || !isAuthorized || togglingPauseUserId) return;
		const nextPaused = !table.scanningPaused;
		togglingPauseUserId = table.userId;
		actionError = null;
		try {
			const response = await fetchWithAuth(PUBLIC_UPDATE_USER_SETTING_FUNCTION_URL, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					targetUserId: table.userId,
					settingName: 'scanningPaused',
					settingValue: nextPaused
				})
			});
			if (!response || !response.ok) {
				const errText = response ? await response.text() : 'Network error';
				throw new Error(`Failed to update pause state: ${errText}`);
			}
			userTables = userTables.map((u) =>
				u.userId === table.userId
					? {
							...u,
							scanningPaused: nextPaused,
							scanningPausedAt: nextPaused ? new Date().toISOString() : null,
							inactivityWarningSentAt: nextPaused ? u.inactivityWarningSentAt : null
						}
					: u
			);
		} catch (e) {
			console.error('Error toggling scanningPaused:', e);
			actionError = e.message;
		} finally {
			togglingPauseUserId = null;
		}
	}

	// Poison queue inspect and manage state & functions
	let showPoisonModal = false;
	let activePoisonQueue = null;
	let poisonMessages = [];
	let poisonLoading = false;
	let poisonActionLoading = false;
	let poisonFeedback = null;

	async function openPoisonInspectModal(q, preserveFeedback = false) {
		activePoisonQueue = q;
		showPoisonModal = true;
		poisonLoading = true;
		if (!preserveFeedback) {
			poisonFeedback = null;
		}
		poisonMessages = [];
		try {
			const url = `${PUBLIC_GET_SYSTEM_STATUS_FUNCTION_URL}?action=peek_poison&queue=${encodeURIComponent(q.name)}`;
			const response = await fetchWithAuth(url);
			if (response && response.ok) {
				const data = await response.json();
				poisonMessages = data.messages || [];
			} else {
				const errText = response ? await response.text() : 'Failed to fetch poison queue messages';
				poisonFeedback = { type: 'error', text: errText };
			}
		} catch (e) {
			console.error('Error fetching poison queue:', e);
			poisonFeedback = { type: 'error', text: e.message };
		} finally {
			poisonLoading = false;
		}
	}

	function closePoisonModal() {
		if (poisonActionLoading) return;
		showPoisonModal = false;
		activePoisonQueue = null;
		poisonMessages = [];
		poisonFeedback = null;
	}

	async function handleReplayPoison(queueName) {
		poisonActionLoading = true;
		poisonFeedback = null;
		try {
			const url = `${PUBLIC_GET_SYSTEM_STATUS_FUNCTION_URL}?action=replay_poison&queue=${encodeURIComponent(queueName)}`;
			const response = await fetchWithAuth(url, { method: 'POST' });
			if (response && response.ok) {
				const data = await response.json();
				poisonFeedback = {
					type: 'success',
					text: data.message || 'Messages replayed successfully.'
				};
				await loadSystemStatus();
				if (showPoisonModal && activePoisonQueue) {
					const refreshQ = activePoisonQueue;
					await openPoisonInspectModal(refreshQ, true);
				}
			} else {
				const errText = response ? await response.text() : 'Failed to replay poison messages';
				poisonFeedback = { type: 'error', text: errText };
			}
		} catch (e) {
			console.error('Error replaying poison queue:', e);
			poisonFeedback = { type: 'error', text: e.message };
		} finally {
			poisonActionLoading = false;
		}
	}

	let showClearPoisonModal = false;
	let poisonQueueToClear = null;

	function requestClearPoison(queueName) {
		poisonQueueToClear = queueName;
		showClearPoisonModal = true;
	}

	function closeClearPoisonModal() {
		showClearPoisonModal = false;
		poisonQueueToClear = null;
	}

	async function handleClearPoison(queueName) {
		const targetQueue = queueName || poisonQueueToClear;
		if (!targetQueue) return;
		poisonActionLoading = true;
		poisonFeedback = null;
		try {
			const url = `${PUBLIC_GET_SYSTEM_STATUS_FUNCTION_URL}?action=clear_poison&queue=${encodeURIComponent(targetQueue)}`;
			const response = await fetchWithAuth(url, { method: 'POST' });
			if (response && response.ok) {
				const data = await response.json();
				poisonFeedback = { type: 'success', text: data.message || 'Poison queue cleared.' };
				closeClearPoisonModal();
				await loadSystemStatus();
				if (showPoisonModal && activePoisonQueue) {
					const refreshQ = activePoisonQueue;
					await openPoisonInspectModal(refreshQ, true);
				}
			} else {
				const errText = response ? await response.text() : 'Failed to clear poison queue';
				poisonFeedback = { type: 'error', text: errText };
			}
		} catch (e) {
			console.error('Error clearing poison queue:', e);
			poisonFeedback = { type: 'error', text: e.message };
		} finally {
			poisonActionLoading = false;
		}
	}

	const ADMIN_TABS = ['overview', 'health', 'users', 'banner'];

	function handleAdminTabKeydown(event) {
		const idx = ADMIN_TABS.indexOf(activeTab);
		if (idx === -1) return;
		let nextIdx = idx;
		if (event.key === 'ArrowRight') nextIdx = (idx + 1) % ADMIN_TABS.length;
		else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + ADMIN_TABS.length) % ADMIN_TABS.length;
		else if (event.key === 'Home') nextIdx = 0;
		else if (event.key === 'End') nextIdx = ADMIN_TABS.length - 1;
		else return;
		event.preventDefault();
		activeTab = ADMIN_TABS[nextIdx];
		document.getElementById(`admin-tab-${activeTab}`)?.focus();
	}

	function handleKeydown(event) {
		if (event.key === 'Escape') {
			if (showClearPoisonModal) {
				closeClearPoisonModal();
				return;
			}
			if (showDeleteModal) closeDeleteModal();
			if (showTierModal) closeTierModal();
			if (showNotesModal) closeNotesModal();
			if (showPoisonModal) closePoisonModal();
		}
	}

	async function handleDeleteAccount() {
		if (!userToDelete || !isAuthorized) return;
		const targetUserId = userToDelete;
		isDeletingUser = true;
		actionError = null;
		try {
			const requestBody = { targetUserIdToDelete: targetUserId };
			const response = await fetchWithAuth(PUBLIC_DELETE_USER_ACCOUNT_FUNCTION_URL, {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(requestBody)
			});

			if (!response) {
				actionError = `Authentication failed while attempting to delete user ${targetUserId}.`;
				console.error(actionError);
				return;
			}

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(
					`Failed to delete account ${targetUserId} (Status: ${response.status}): ${errorText}`
				);
			}

			await loadUserTables();
			if (expandedTable === targetUserId) {
				expandedTable = null;
				expandedTableData = [];
			}
		} catch (e) {
			actionError = e.message;
			console.error(`Error deleting account ${targetUserId}:`, e);
		} finally {
			isDeletingUser = false;
			showDeleteModal = false;
			userToDelete = null;
		}
	}

	async function loadSystemStatus() {
		if (!isAuthorized) return;
		statusLoading = true;
		statusError = null;
		try {
			const response = await fetchWithAuth(PUBLIC_GET_SYSTEM_STATUS_FUNCTION_URL);

			if (!response) {
				statusError = 'Authentication failed while fetching system status.';
				console.error(statusError);
				return;
			}

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(`Failed to load system status (Status: ${response.status}): ${errorText}`);
			}
			systemStatus = await response.json();
		} catch (e) {
			statusError = e.message;
			console.error('Error loading system status:', e);
		} finally {
			statusLoading = false;
		}
	}

	// Banner state
	let bannerMessage = '';
	let bannerType = 'info';
	let bannerEnabled = false;
	let bannerSendDm = false;
	let bannerLoading = false;
	let bannerSaving = false;
	let bannerStatusMessage = null;
	let bannerStatusType = 'success';

	async function loadBanner() {
		if (!isAuthorized) return;
		bannerLoading = true;
		try {
			const response = await fetchWithAuth(PUBLIC_GET_BANNER_FUNCTION_URL);
			if (response && response.ok) {
				const data = await response.json();
				bannerMessage = data.message;
				bannerType = data.type;
				bannerEnabled = data.enabled;
			}
		} catch (e) {
			console.error('Error loading banner:', e);
		} finally {
			bannerLoading = false;
		}
	}

	async function saveBanner() {
		if (!isAuthorized) return;
		bannerSaving = true;
		bannerStatusMessage = null;
		try {
			const response = await fetchWithAuth(PUBLIC_UPDATE_BANNER_FUNCTION_URL, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					message: bannerMessage,
					type: bannerType,
					enabled: bannerEnabled,
					send_dm: bannerSendDm
				})
			});
			if (response && response.ok) {
				const resData = await response.json().catch(() => ({}));
				bannerStatusType = 'success';
				let msg = 'Banner settings updated successfully.';
				if (resData.dm_stats && resData.dm_stats.attempted) {
					if (resData.dm_stats.error) {
						msg += ` (DM broadcast failed: ${resData.dm_stats.error})`;
					} else {
						msg += ` (Broadcast DM sent to ${resData.dm_stats.sent} users, ${resData.dm_stats.failed} failed)`;
					}
					bannerSendDm = false;
				}
				bannerStatusMessage = msg;
			} else {
				throw new Error('Failed to update banner');
			}
		} catch (e) {
			bannerStatusType = 'error';
			bannerStatusMessage = 'Error updating banner: ' + e.message;
		} finally {
			bannerSaving = false;
		}
	}

	// Statistics Logic
	$: totalUsers = userTables.length;
	$: totalItems = userTables.reduce((sum, table) => sum + (table.itemCount || 0), 0);
	$: totalQueuedMessages = (systemStatus?.queues || []).reduce(
		(sum, q) => sum + (q.active_messages || 0),
		0
	);
	$: totalPoisonMessages = (systemStatus?.queues || []).reduce(
		(sum, q) => sum + (q.poison_messages || 0),
		0
	);

	$: cardmarketWorkers = (systemStatus?.workers || []).filter(
		(w) => w.id === 'cardmarket' || String(w.id || '').startsWith('cardmarket-')
	);
	$: cardmarketHealthyWorkers = cardmarketWorkers.filter(
		(w) => w.status === 'running' || w.status === 'idle'
	);
	$: cardmarketFleetSph = (() => {
		const fleetSph = Number(systemStatus?.cardmarket_fleet?.total_scans_per_hour);
		if (Number.isFinite(fleetSph) && fleetSph > 0) return fleetSph;
		return cardmarketHealthyWorkers.reduce((sum, w) => {
			const sph = Number(w.scans_per_hour);
			return sum + (Number.isFinite(sph) && sph > 0 ? sph : 0);
		}, 0);
	})();

	$: marketplaceAdoption = MARKETPLACE_METRICS.map((mk) => {
		let users = 0;
		let items = 0;
		for (const table of userTables) {
			if (isMarketplaceEnabled(table, mk.key)) {
				users += 1;
				items += table.itemCount || 0;
			}
		}
		let secPerCard = mk.secPerCard;
		let isLiveRate = false;
		if (mk.key === 'cardmarket' && cardmarketWorkers.length > 0) {
			if (Number.isFinite(cardmarketFleetSph) && cardmarketFleetSph > 0) {
				secPerCard = Math.round(3600 / cardmarketFleetSph);
				isLiveRate = true;
			} else {
				const avgScans = cardmarketHealthyWorkers
					.map((w) => Number(w.avg_scan_duration_s))
					.filter((v) => Number.isFinite(v) && v > 0);
				if (avgScans.length > 0) {
					const meanScan = avgScans.reduce((a, b) => a + b, 0) / avgScans.length;
					secPerCard = Math.round((meanScan + 14) / avgScans.length);
					isLiveRate = true;
				}
			}
		}
		return {
			...mk,
			secPerCard,
			isLiveRate,
			users,
			items,
			estSeconds: items * secPerCard
		};
	});

	// Lifecycle
	let hasLoadedInitialAdminData = false;
	$: if (!authLoading && isAuthorized && !hasLoadedInitialAdminData) {
		hasLoadedInitialAdminData = true;
		loadUserTables();
		loadSystemStatus();
		loadBanner();
	} else if (!authLoading && !isAuthorized) {
		hasLoadedInitialAdminData = false;
		loading = false;
		statusLoading = false;
	}
</script>

<svelte:head>
	<title>Admin Console - Seeker</title>
</svelte:head>

<svelte:window
	on:keydown={showDeleteModal ||
	showTierModal ||
	showNotesModal ||
	showPoisonModal ||
	showClearPoisonModal
		? handleKeydown
		: null}
/>

{#if authLoading}
	<div class="loading-container">
		<div class="loading-spinner"></div>
		<p>Checking admin authorization...</p>
	</div>
{:else if showUnauthorized}
	<div class="unauthorized-container">
		<div class="unauthorized-icon-badge">
			<Icon name="lock" />
		</div>
		<h2>Restricted Access</h2>
		<p>You do not have administrative privileges to view this console.</p>
		<a href="/" class="return-home-btn">
			<Icon name="arrow-left" />
			<span>Return to Home</span>
		</a>
	</div>
{:else}
	<div class="admin-container">
		<!-- Workspace Toolbar -->
		<div class="workspace-toolbar">
			<div class="toolbar-left">
				<h1 class="admin-badge">
					<Icon name="shield-halved" />
					<span>Admin Console</span>
				</h1>
				{#if user}
					<span class="user-pill" title="Logged in as {user.username}">
						<Icon name="user-cog" />
						<span>{user.username}</span>
					</span>
				{/if}
			</div>

			<div class="toolbar-right">
				{#if systemStatus}
					<div
						class="status-indicator-pill {systemStatus.state?.toLowerCase() === 'degraded'
							? 'degraded'
							: ''}"
						title="System Status: {systemStatus.state || 'Active'}"
					>
						<span
							class="status-dot {systemStatus.state?.toLowerCase() === 'degraded'
								? 'degraded'
								: ''}"
						></span>
						<span
							>{systemStatus.state?.toLowerCase() === 'degraded'
								? 'System Degraded'
								: 'System Healthy'}</span
						>
					</div>
				{/if}
				<div class="card-counter" title="Total registered users">
					<Icon name="users" />
					<span><strong>{totalUsers}</strong> users</span>
				</div>
				<button
					class="toolbar-icon-btn"
					on:click={() => {
						loadUserTables();
						loadSystemStatus();
						loadBanner();
					}}
					title="Refresh All Admin Data"
				>
					<Icon name="refresh" spin={loading || statusLoading || bannerLoading} />
				</button>
			</div>
		</div>

		<!-- Admin Navigation Tabs -->
		<div
			class="admin-tabs"
			role="tablist"
			tabindex="-1"
			aria-label="Admin Console Sections"
			on:keydown={handleAdminTabKeydown}
		>
			<button
				id="admin-tab-overview"
				type="button"
				role="tab"
				aria-selected={activeTab === 'overview'}
				aria-controls="admin-panel-overview"
				tabindex={activeTab === 'overview' ? 0 : -1}
				class="admin-tab"
				class:active={activeTab === 'overview'}
				on:click={() => (activeTab = 'overview')}
			>
				<Icon name="pie-chart" />
				<span>Overview</span>
			</button>
			<button
				id="admin-tab-health"
				type="button"
				role="tab"
				aria-selected={activeTab === 'health'}
				aria-controls="admin-panel-health"
				tabindex={activeTab === 'health' ? 0 : -1}
				class="admin-tab"
				class:active={activeTab === 'health'}
				on:click={() => (activeTab = 'health')}
			>
				<Icon name="activity" />
				<span>System Health</span>
				{#if totalPoisonMessages > 0}
					<span class="tab-badge alert">{totalPoisonMessages}</span>
				{:else if systemStatus?.state?.toLowerCase() === 'degraded'}
					<span class="tab-badge warn">!</span>
				{/if}
			</button>
			<button
				id="admin-tab-users"
				type="button"
				role="tab"
				aria-selected={activeTab === 'users'}
				aria-controls="admin-panel-users"
				tabindex={activeTab === 'users' ? 0 : -1}
				class="admin-tab"
				class:active={activeTab === 'users'}
				on:click={() => (activeTab = 'users')}
			>
				<Icon name="users-cog" />
				<span>Users</span>
				<span class="tab-badge">{totalUsers}</span>
			</button>
			<button
				id="admin-tab-banner"
				type="button"
				role="tab"
				aria-selected={activeTab === 'banner'}
				aria-controls="admin-panel-banner"
				tabindex={activeTab === 'banner' ? 0 : -1}
				class="admin-tab"
				class:active={activeTab === 'banner'}
				on:click={() => (activeTab = 'banner')}
			>
				<Icon name="megaphone" />
				<span>Banner &amp; Broadcast</span>
				{#if bannerEnabled}
					<span class="tab-live-dot" title="Banner is currently live"></span>
				{/if}
			</button>
		</div>

		<div
			class="admin-content"
			role="tabpanel"
			id="admin-panel-{activeTab}"
			aria-labelledby="admin-tab-{activeTab}"
		>
			{#if activeTab === 'overview'}
				<AdminOverviewTab
					{loading}
					{totalUsers}
					{totalItems}
					{totalQueuedMessages}
					{totalPoisonMessages}
					{systemStatus}
					{marketplaceAdoption}
					{formatDuration}
				/>
			{/if}

			{#if activeTab === 'banner'}
				<AdminBannerTab
					{bannerLoading}
					{bannerSaving}
					bind:bannerMessage
					bind:bannerType
					bind:bannerEnabled
					bind:bannerSendDm
					{bannerStatusMessage}
					{bannerStatusType}
					{saveBanner}
				/>
			{/if}

			{#if activeTab === 'health'}
				<AdminHealthTab
					{statusLoading}
					{statusError}
					{systemStatus}
					{poisonActionLoading}
					{loadSystemStatus}
					{formatLocalDate}
					{openPoisonInspectModal}
					{handleReplayPoison}
					{requestClearPoison}
				/>
			{/if}

			{#if activeTab === 'users'}
				<AdminUsersTab
					{loading}
					{error}
					bind:actionError
					{userTables}
					{filteredUserTables}
					bind:userSearchQuery
					bind:tierFilter
					{tierCounts}
					{sortBy}
					{sortDirection}
					{expandedTable}
					{expandedTableData}
					{tableDataLoading}
					{tableDataError}
					{requeuingUser}
					{requeueFeedback}
					{togglingPauseUserId}
					{token}
					{toggleSort}
					onExpandTable={handleExpandTable}
					{handleRequeueChecks}
					{openTierModal}
					{openNotesModal}
					{toggleScanningPaused}
					{promptDeleteAccount}
				/>
			{/if}
		</div>
	</div>

	<AdminModals
		{showDeleteModal}
		{userToDelete}
		{isDeletingUser}
		{closeDeleteModal}
		{handleDeleteAccount}
		{showTierModal}
		{userToEditTier}
		bind:selectedTier
		{isUpdatingTier}
		{closeTierModal}
		{handleSaveTier}
		{showNotesModal}
		{userToEditNotes}
		bind:notesDraft
		{isUpdatingNotes}
		{closeNotesModal}
		{handleSaveNotes}
		{showPoisonModal}
		{activePoisonQueue}
		{poisonFeedback}
		{poisonLoading}
		{poisonMessages}
		{poisonActionLoading}
		{closePoisonModal}
		{requestClearPoison}
		{handleReplayPoison}
		{showClearPoisonModal}
		{poisonQueueToClear}
		{closeClearPoisonModal}
		{handleClearPoison}
	/>
{/if}

<style>
	.loading-container,
	.unauthorized-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 350px;
		text-align: center;
		padding: 3rem 1.5rem;
		gap: 1rem;
	}

	.unauthorized-icon-badge {
		color: var(--color-error);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.75rem;
	}

	.unauthorized-container h2 {
		margin: 0;
		color: var(--color-text-primary);
		font-size: 1.5rem;
		font-weight: 700;
	}

	.unauthorized-container p {
		margin: 0;
		color: var(--color-text-secondary);
		max-width: 400px;
	}

	.return-home-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		margin-top: 1rem;
		padding: 0.6rem 1.15rem;
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		color: var(--color-primary);
		text-decoration: none;
		border-radius: var(--radius-sm);
		font-weight: 600;
		font-size: 0.9rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.return-home-btn:hover {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.admin-container {
		max-width: 1360px;
		margin: 1.75rem auto;
		padding: 0 1.25rem;
		animation: fadeIn 0.35s ease-out;
	}

	/* Workspace Toolbar */
	.workspace-toolbar {
		margin-bottom: 1.5rem;
		padding: 0.7rem 1rem;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-sm);
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		flex-wrap: wrap;
	}

	.toolbar-left,
	.toolbar-right {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.admin-badge {
		margin: 0;
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0 0.85rem;
		height: 36px;
		border-radius: var(--radius-sm);
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		color: var(--color-primary);
		font-size: 0.875rem;
		font-weight: 700;
		letter-spacing: 0.02em;
	}

	.user-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		padding: 0 0.85rem;
		height: 36px;
		border-radius: var(--radius-sm);
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.user-pill :global(.cot-icon) {
		color: var(--color-text-secondary);
	}

	.status-indicator-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		background: var(--color-success-bg);
		border: 1px solid var(--color-success-border);
		color: var(--color-success);
		padding: 0 0.85rem;
		height: 36px;
		border-radius: var(--radius-sm);
		font-size: 0.825rem;
		font-weight: 600;
	}

	.status-dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background-color: var(--color-success);
	}

	.status-indicator-pill.degraded {
		color: var(--color-warning);
		border-color: var(--color-warning-border);
		background: var(--color-warning-bg);
	}

	.status-dot.degraded {
		background-color: var(--color-warning);
	}

	/* Admin Navigation Tabs */
	.admin-tabs {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 0.35rem;
		margin-bottom: 1.4rem;
		border-bottom: 1px solid var(--color-border);
	}

	@media (max-width: 640px) {
		.admin-container {
			margin: 1rem auto;
			padding: 0 0.75rem;
		}

		.admin-tabs {
			flex-wrap: nowrap;
			overflow-x: auto;
			-webkit-overflow-scrolling: touch;
			scrollbar-width: none;
			gap: 0.15rem;
			margin-bottom: 1rem;
		}

		.admin-tabs::-webkit-scrollbar {
			display: none;
		}

		.admin-tab {
			flex-shrink: 0;
			padding: 0.55rem 0.7rem;
			font-size: 0.82rem;
		}
	}

	.admin-tab {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.65rem 1rem;
		border: none;
		border-bottom: 2px solid transparent;
		border-radius: 0;
		background: transparent;
		color: var(--color-text-secondary);
		font-size: 0.9rem;
		font-weight: 500;
		cursor: pointer;
		white-space: nowrap;
		transition:
			color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.admin-tab:hover {
		color: var(--color-text-primary);
		background: transparent;
	}

	.admin-tab.active {
		color: var(--color-primary);
		border-bottom-color: var(--color-primary);
		background: transparent;
		font-weight: 600;
	}

	.tab-badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 20px;
		height: 19px;
		padding: 0 0.45rem;
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.72rem;
		font-weight: 600;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: inherit;
	}

	.admin-tab.active .tab-badge {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-alpha);
		color: var(--color-primary);
	}

	.tab-badge.alert {
		background: var(--color-error-bg);
		border-color: var(--color-error-border);
		color: var(--color-error);
	}

	.tab-badge.warn {
		background: var(--color-warning-bg);
		border-color: var(--color-warning-border);
		color: var(--color-warning);
	}

	.tab-live-dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--color-success);
	}

	.card-counter {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		font-size: 0.825rem;
		color: var(--color-text-secondary);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		padding: 0 0.85rem;
		height: 36px;
		border-radius: var(--radius-sm);
		font-weight: 500;
	}

	.card-counter strong {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		color: var(--color-text-primary);
		font-weight: 700;
	}

	.toolbar-icon-btn {
		width: 36px;
		height: 36px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		color: var(--color-text-secondary);
		cursor: pointer;
		font-size: 0.9rem;
		transition: all var(--transition-fast);
	}

	.toolbar-icon-btn:hover {
		border-color: var(--color-primary);
		color: var(--color-primary);
		background: var(--color-bg-hover);
	}

	/* Content Layout */
	.admin-content {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}

	@media (max-width: 768px) {
		.workspace-toolbar {
			flex-direction: column;
			align-items: stretch;
			gap: 0.55rem;
			padding: 0.65rem 0.75rem;
			margin-bottom: 1rem;
		}

		.toolbar-left,
		.toolbar-right {
			justify-content: space-between;
			width: 100%;
			gap: 0.45rem;
		}

		.admin-badge,
		.user-pill,
		.status-indicator-pill,
		.card-counter {
			height: 32px;
			padding: 0 0.65rem;
			font-size: 0.78rem;
			white-space: nowrap;
		}

		.toolbar-icon-btn {
			width: 32px;
			height: 32px;
			flex-shrink: 0;
			margin-left: auto;
		}
	}
</style>
