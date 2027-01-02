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
		computeAdminStatusCounts,
		computeAdminTierCounts,
		filterAndSortAdminUsers
	} from '$lib/utils/adminListController';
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
	let tierFilter = 'all'; // 'all', 'basic', 'premium', 'legacy', 'banned', 'none'
	let statusFilter = 'all'; // 'all', 'active', 'paused', 'warned', 'overridden'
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

	// Tier & status counts for filter controls
	$: tierCounts = computeAdminTierCounts(userTables);
	$: statusCounts = computeAdminStatusCounts(userTables);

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
	$: filteredUserTables = filterAndSortAdminUsers(
		userTables,
		tierFilter,
		userSearchQuery,
		sortBy,
		sortDirection,
		statusFilter
	);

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
			const collected = [];
			let cursor = null;
			const maxPages = 20;
			const baseSep = PUBLIC_GET_SEEKING_LIST_FUNCTION_URL.includes('?') ? '&' : '?';

			for (let pageNum = 0; pageNum < maxPages; pageNum++) {
				const cursorPart = cursor ? `&cursor=${encodeURIComponent(cursor)}` : '';
				const userParam = encodeURIComponent(targetUserId);
				const urlWithQuery = `${PUBLIC_GET_SEEKING_LIST_FUNCTION_URL}${baseSep}targetUserId=${userParam}&limit=150${cursorPart}`;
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
				if (Array.isArray(responseData.cards)) {
					collected.push(...responseData.cards);
				}
				expandedTableData = [...collected];

				if (!responseData.hasMore || !responseData.nextCursor) {
					break;
				}
				cursor = responseData.nextCursor;
			}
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

	function promptDeleteAccount(targetUser) {
		userToDelete = targetUser;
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
	let catalogRebuildLoading = false;
	let catalogRebuildFeedback = null;
	let queuePauseLoading = null;
	let queuePauseFeedback = null;

	async function handleToggleQueuePause(queue) {
		if (!queue?.name || queuePauseLoading || !isAuthorized) return;
		const nextAction = queue.paused ? 'resume_queue' : 'pause_queue';
		queuePauseLoading = queue.name;
		queuePauseFeedback = null;
		try {
			const url = `${PUBLIC_GET_SYSTEM_STATUS_FUNCTION_URL}?action=${nextAction}&queue=${encodeURIComponent(queue.name)}`;
			const response = await fetchWithAuth(url, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ action: nextAction, queue: queue.name })
			});
			if (response && response.ok) {
				const data = await response.json();
				if (systemStatus?.queues) {
					systemStatus = {
						...systemStatus,
						queues: systemStatus.queues.map((item) => {
							if (item.name !== queue.name) return item;
							const nextPaused = Boolean(data.paused);
							return {
								...item,
								paused: nextPaused,
								paused_at: data.paused_at ?? null,
								paused_by: data.paused_by ?? null,
								pause_reason: data.pause_reason ?? null,
								status: nextPaused
									? 'paused'
									: Number(item.poison_messages || 0) > 0
										? 'warning'
										: 'running'
							};
						})
					};
				}
				queuePauseFeedback = {
					type: 'success',
					text:
						data.message ||
						(data.paused
							? `Paused new additions to ${queue.name}.`
							: `Resumed new additions to ${queue.name}.`)
				};
			} else {
				let errText = 'Failed to update queue pause state.';
				if (response) {
					try {
						const errJson = await response.json();
						errText = errJson.message || errJson.error || errText;
					} catch {
						errText = (await response.text()) || errText;
					}
				}
				queuePauseFeedback = { type: 'error', text: errText };
			}
		} catch (e) {
			console.error('Error toggling queue pause state:', e);
			queuePauseFeedback = {
				type: 'error',
				text: e.message || 'Failed to update queue pause state.'
			};
		} finally {
			queuePauseLoading = null;
			setTimeout(() => {
				if (queuePauseFeedback?.type === 'success') {
					queuePauseFeedback = null;
				}
			}, 6000);
		}
	}

	async function handleRebuildCatalog() {
		if (catalogRebuildLoading) return;
		catalogRebuildLoading = true;
		catalogRebuildFeedback = null;
		try {
			const url = `${PUBLIC_GET_SYSTEM_STATUS_FUNCTION_URL}?action=rebuild_catalog`;
			const response = await fetchWithAuth(url, { method: 'POST' });
			if (response && response.ok) {
				const data = await response.json();
				const rem = Number(data.scryfall_remaining || 0);
				const remNote = rem > 0 ? ` (${rem} Scryfall IDs remaining — click again to finish)` : '';
				catalogRebuildFeedback = {
					type: 'success',
					text:
						`Catalog rebuilt: ${data.total_items} items ` +
						`(CK ${data.ck_included}, HiMarket ${data.hm_included}, ` +
						`+${data.scryfall_added} Scryfall IDs cached)${remNote}.`
				};
			} else {
				const errText = response ? await response.text() : 'Failed to rebuild listing catalog.';
				catalogRebuildFeedback = { type: 'error', text: errText };
			}
		} catch (e) {
			catalogRebuildFeedback = { type: 'error', text: e.message || 'Failed to rebuild catalog.' };
		} finally {
			catalogRebuildLoading = false;
		}
	}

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

	async function handleDeleteAccount() {
		if (!userToDelete || !isAuthorized) return;
		const targetUserId = typeof userToDelete === 'string' ? userToDelete : userToDelete.userId;
		if (!targetUserId) return;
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

	async function clearBanner() {
		bannerEnabled = false;
		bannerMessage = '';
		bannerSendDm = false;
		await saveBanner();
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
	$: totalPausedQueues = (systemStatus?.queues || []).filter((q) => Boolean(q.paused)).length;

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
		<!-- Admin Header Row -->
		<header class="admin-header">
			<h1 class="admin-title">
				<Icon name="shield-halved" />
				<span>Admin Console</span>
			</h1>
			<button
				type="button"
				class="btn btn-secondary btn-sm toolbar-refresh-btn"
				aria-label="Refresh all admin data"
				on:click={() => {
					loadUserTables();
					loadSystemStatus();
					loadBanner();
				}}
				title="Refresh All Admin Data"
			>
				<Icon name="refresh" spin={loading || statusLoading || bannerLoading} />
				<span>Refresh</span>
			</button>
		</header>

		<!-- Admin Navigation Tabs -->
		<div
			class="tab-bar"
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
				class="tab-item"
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
				class="tab-item"
				class:active={activeTab === 'health'}
				on:click={() => (activeTab = 'health')}
			>
				<Icon name="activity" />
				<span>System Health</span>
				{#if totalPoisonMessages > 0}
					<span class="tab-badge alert">{totalPoisonMessages}</span>
				{:else if systemStatus?.state?.toLowerCase() === 'degraded' || totalPausedQueues > 0}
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
				class="tab-item"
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
				class="tab-item"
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
					{userTables}
					{tierCounts}
					{marketplaceAdoption}
					{formatDuration}
					onNavigateTab={(tab, filter) => {
						activeTab = tab;
						if (tab === 'users' && filter) {
							if (filter === 'paused') {
								tierFilter = 'all';
								statusFilter = 'paused';
							} else {
								tierFilter = filter;
								statusFilter = 'all';
							}
						}
					}}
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
					{clearBanner}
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
					{catalogRebuildLoading}
					{catalogRebuildFeedback}
					{handleRebuildCatalog}
					{queuePauseLoading}
					{queuePauseFeedback}
					{handleToggleQueuePause}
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
					bind:statusFilter
					{tierCounts}
					{statusCounts}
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
		max-width: var(--container-workspace, 1540px);
		margin: 1.5rem auto;
		padding: 0 1.25rem;
		animation: fadeIn 0.35s ease-out;
	}

	/* Admin Header Row (clean, no duplicate navbar pills) */
	.admin-header {
		margin-bottom: 1rem;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
	}

	.admin-title {
		margin: 0;
		display: inline-flex;
		align-items: center;
		gap: 0.55rem;
		color: var(--color-text-primary);
		font-size: 1.4rem;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	.admin-title :global(.cot-icon) {
		color: var(--color-primary);
		font-size: 1.2rem;
	}

	.toolbar-refresh-btn {
		height: var(--control-height, 34px);
	}

	@media (max-width: 640px) {
		.admin-container {
			margin: 1rem auto;
			padding: 0 0.75rem;
		}
	}

	.tab-live-dot {
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--color-success);
	}

	/* Content Layout */
	.admin-content {
		display: flex;
		flex-direction: column;
		gap: 2rem;
	}

	@media (max-width: 768px) {
		.admin-title {
			font-size: 1.2rem;
		}
	}
</style>
