<script>
	import { onMount, onDestroy } from 'svelte';
	import { page } from '$app/stores';
	import { auth } from '$lib/stores/auth';
	import { fetchWithAuth } from '$lib/utils/api';
	import { focusTrap } from '$lib/actions/focusTrap';
	import {
		openDemoAlertPreviews,
		demoResetNonce,
		hydrateDemoFromLiveSnapshot
	} from '$lib/demo/demoStore';
	import {
		PUBLIC_GET_SEEKING_LIST_FUNCTION_URL,
		PUBLIC_DELETE_FROM_SEEKING_FUNCTION_URL,
		PUBLIC_UPDATE_SEEKING_CARD_FUNCTION_URL
	} from '$env/static/public';
	import * as publicEnv from '$env/static/public';
	import {
		getCardKey,
		formatRelativeTime,
		formatExactTimestamp,
		getCardCooldownRemainingSec,
		formatCooldownRemaining,
		getStockStatus,
		formatPrice,
		getLowestOffer,
		hasEnabledStock,
		getCardHistoricalBadgeInfo,
		formatCardAsDecklistLine,
		buildSeekingCsvString
	} from '$lib/utils/seekingUtils';
	import HistoricalPriceModal from '$lib/components/seeking/HistoricalPriceModal.svelte';
	import EditCardModal from '$lib/components/seeking/EditCardModal.svelte';
	import DecklistImportModal from '$lib/components/seeking/DecklistImportModal.svelte';
	import BulkActionModals from '$lib/components/seeking/BulkActionModals.svelte';
	import EmptySeekingState from '$lib/components/seeking/EmptySeekingState.svelte';
	import SeekingCardRow from '$lib/components/seeking/SeekingCardRow.svelte';
	import InlineQuickAdd from '$lib/components/seeking/InlineQuickAdd.svelte';

	let cards = [];
	let lastChecked = {
		cardtrader: null,
		tcgplayer: null,
		ebay: null,
		manapool: null,
		cardkingdom: null,
		himarket: null,
		hareruya: null,
		ruten: null,
		cardmarket: null
	};
	let checkingStockCardKeys = new Set();
	let stockCheckToast = null;
	let stockCheckToastTimer = null;
	let nowTick = Date.now();
	let cooldownInterval = null;
	let error = null;
	let loading = true;
	let setCodeToNameMap = {};
	let unsubscribe;
	let isCondensed = false;
	let activeMenuId = null;

	// Modals state
	let showSettingsModal = false;
	let selectedCardForSettings = null;
	let showHistoricalModal = false;
	let selectedCardForHistory = null;
	let showImportModal = false;
	let isImportBusy = false;

	// Multi-select & Bulk action state
	let selectedKeys = new Set();
	let lastSelectedIndex = -1;
	let longPressTimer = null;
	let longPressTriggered = false;
	let touchStartPos = { x: 0, y: 0 };
	const LONG_PRESS_DURATION_MS = 450;
	const TOUCH_MOVE_THRESHOLD_PX = 10;
	let showBulkDeleteModal = false;
	let showBulkPriceCapModal = false;
	let showBulkConditionModal = false;
	let bulkPriceCapInput = '';
	let bulkConditionInput = '';
	let isProcessingBulkAction = false;
	let bulkActionProgress = { current: 0, total: 0 };
	let autoPollTimers = [];

	// Quick filter pills & search state
	let filterInStockOnly = false;
	let filterFoilOnly = false;
	let filterSetCode = '';
	let searchQuery = '';
	let enlargedCardImage = null;
	let activeOtherOffersKey = null;
	let pendingDelete = null; // { card, index, timerId }
	$: previewEmpty = $page.url.searchParams.get('preview') === 'empty';

	// Sorting state
	let sortKey = 'name';
	let sortDirection = 'asc';
	let seekingPrefsReady = false;

	$: if (seekingPrefsReady && typeof localStorage !== 'undefined') {
		try {
			localStorage.setItem(
				'seeker_seeking_prefs',
				JSON.stringify({ sortKey, sortDirection, filterInStockOnly, filterFoilOnly })
			);
		} catch (e) {
			/* Ignore storage access errors */
		}
	}

	// Reactive auth & marketplace flags
	let lastDemoResetNonce = 0;
	let demoResetWatchReady = false;

	$: if (demoResetWatchReady && $auth.isDemo && $demoResetNonce > lastDemoResetNonce) {
		lastDemoResetNonce = $demoResetNonce;
		selectedKeys = new Set();
		fetchSeekingList(false);
	}

	$: isAuthenticated = $auth.isAuthenticated;
	$: authLoading = $auth.isLoading;
	$: accountMinCondition = ($auth.user?.settings?.minCondition || 'ANY').toUpperCase();
	$: membershipTier = $auth.user?.membershipTier || 'Basic';
	$: isLegacy = membershipTier === 'Legacy';
	$: isPremium = membershipTier === 'Premium';
	$: isPremiumOrLegacy = isPremium || isLegacy;
	$: isAdmin = Boolean($auth.user?.isAdmin);
	$: canManualCheckStock = isPremiumOrLegacy || isAdmin;
	$: showCardTrader = $auth.user?.settings?.marketplaceCardtraderEnabled ?? true;
	$: showTCGPlayer = $auth.user?.settings?.marketplaceTcgplayerEnabled ?? true;
	$: showEbay = isPremiumOrLegacy ? ($auth.user?.settings?.marketplaceEbayEnabled ?? false) : false;
	$: showManapool = $auth.user?.settings?.marketplaceManapoolEnabled ?? true;
	$: showCardkingdom = isPremiumOrLegacy
		? ($auth.user?.settings?.marketplaceCardkingdomEnabled ?? false)
		: false;
	$: showHimarket = isPremiumOrLegacy
		? ($auth.user?.settings?.marketplaceHimarketEnabled ?? false)
		: false;
	$: showHareruya = isPremiumOrLegacy
		? ($auth.user?.settings?.marketplaceHareruyaEnabled ?? false)
		: false;
	$: showRuten = isPremiumOrLegacy
		? ($auth.user?.settings?.marketplaceRutenEnabled ?? false)
		: false;
	$: showCardmarket = isAdmin
		? ($auth.user?.settings?.marketplaceCardmarketEnabled ?? false)
		: false;
	$: enabledVendorCount = isCondensed
		? 1
		: [
				showCardTrader,
				showTCGPlayer,
				showManapool,
				showCardkingdom,
				showCardmarket,
				showEbay,
				showHimarket,
				showHareruya,
				showRuten
			].filter(Boolean).length;
	$: tableMinWidthPx = isCondensed ? 650 : 250 + 218 + enabledVendorCount * 97;

	function openHistoricalModal(card) {
		selectedCardForHistory = card;
		showHistoricalModal = true;
	}

	function openSettings(card) {
		selectedCardForSettings = card;
		showSettingsModal = true;
		closeMenu();
	}

	function openImportModal() {
		if (($auth.user?.membershipTier || '').toLowerCase() === 'banned') return;
		showImportModal = true;
	}

	function toggleMenu(id, event) {
		event.stopPropagation();
		activeMenuId = activeMenuId === id ? null : id;
	}

	function closeMenu(e) {
		activeMenuId = null;
		if (activeOtherOffersKey && !e?.target?.closest?.('.best-offer-wrap')) {
			activeOtherOffersKey = null;
		}
	}

	function isInteractiveRowTarget(target) {
		if (!target || typeof target.closest !== 'function') return false;
		return Boolean(
			target.closest('a') ||
				target.closest('button') ||
				target.closest('input') ||
				target.closest('select') ||
				target.closest('.inline-badge-editor') ||
				target.closest('.card-thumbnail') ||
				target.closest('.kebab-dropdown') ||
				target.closest('.other-offers-popover') ||
				target.closest('.row-select-checkbox')
		);
	}

	function toggleCardSelection(card, index = -1, event = null) {
		if (event?.shiftKey && lastSelectedIndex >= 0 && index >= 0) {
			const start = Math.min(lastSelectedIndex, index);
			const end = Math.max(lastSelectedIndex, index);
			const newSelected = new Set(selectedKeys);
			for (let i = start; i <= end; i++) {
				if (sortedCards[i]) {
					newSelected.add(getCardKey(sortedCards[i]));
				}
			}
			selectedKeys = newSelected;
			return;
		}
		const key = getCardKey(card);
		const newSelected = new Set(selectedKeys);
		if (newSelected.has(key)) {
			newSelected.delete(key);
		} else {
			newSelected.add(key);
		}
		selectedKeys = newSelected;
		if (index >= 0) {
			lastSelectedIndex = newSelected.size > 0 ? index : -1;
		}
	}

	function cancelLongPressTimer() {
		if (longPressTimer) {
			clearTimeout(longPressTimer);
			longPressTimer = null;
		}
	}

	function handleRowTouchStart(card, index, event) {
		if (!event.touches || event.touches.length !== 1) return;
		if (isInteractiveRowTarget(event.target)) return;

		const touch = event.touches[0];
		touchStartPos = { x: touch.clientX, y: touch.clientY };
		cancelLongPressTimer();
		longPressTriggered = false;

		longPressTimer = setTimeout(() => {
			longPressTimer = null;
			longPressTriggered = true;
			const key = getCardKey(card);
			const newSelected = new Set(selectedKeys);
			newSelected.add(key);
			selectedKeys = newSelected;
			lastSelectedIndex = index;
			if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
				try {
					navigator.vibrate(15);
				} catch (e) {
					/* Ignore vibration errors on unsupported browsers */
				}
			}
		}, LONG_PRESS_DURATION_MS);
	}

	function handleRowTouchMove(event) {
		if (!longPressTimer || !event.touches || !event.touches[0]) return;
		const touch = event.touches[0];
		const dx = Math.abs(touch.clientX - touchStartPos.x);
		const dy = Math.abs(touch.clientY - touchStartPos.y);
		if (dx > TOUCH_MOVE_THRESHOLD_PX || dy > TOUCH_MOVE_THRESHOLD_PX) {
			cancelLongPressTimer();
		}
	}

	function handleRowTouchEnd() {
		cancelLongPressTimer();
	}

	function handleRowContextMenu(event) {
		if (longPressTriggered || longPressTimer) {
			event.preventDefault();
		}
	}

	function handleRowClick(card, index, event) {
		if (longPressTriggered) {
			longPressTriggered = false;
			event.preventDefault();
			return;
		}

		if (isInteractiveRowTarget(event.target)) {
			return;
		}

		const isMac =
			typeof navigator !== 'undefined' && navigator.platform?.toUpperCase().indexOf('MAC') >= 0;
		const isMultiModifier = isMac ? event.metaKey : event.ctrlKey;

		if (event.shiftKey && lastSelectedIndex >= 0) {
			event.preventDefault();
			const start = Math.min(lastSelectedIndex, index);
			const end = Math.max(lastSelectedIndex, index);
			const newSelected = new Set(selectedKeys);
			for (let i = start; i <= end; i++) {
				if (sortedCards[i]) {
					newSelected.add(getCardKey(sortedCards[i]));
				}
			}
			selectedKeys = newSelected;
		} else if (isMultiModifier) {
			event.preventDefault();
			toggleCardSelection(card, index);
		} else if (selectedKeys.size > 0) {
			event.preventDefault();
			toggleCardSelection(card, index);
		}
	}

	function clearSelection() {
		selectedKeys = new Set();
		lastSelectedIndex = -1;
	}

	function selectAllFiltered() {
		selectedKeys = new Set(sortedCards.map(getCardKey));
	}

	async function handleBulkDelete() {
		if (selectedKeys.size === 0 || isProcessingBulkAction) return;
		isProcessingBulkAction = true;
		error = null;

		const cardsToDelete = filteredCards.filter((c) => selectedKeys.has(getCardKey(c)));
		bulkActionProgress = { current: 0, total: cardsToDelete.length };
		let deletedCount = 0;
		let failedCount = 0;

		for (const card of cardsToDelete) {
			try {
				const requestBody = {
					partitionKey: card.set_code,
					rowKey: `${card.collector_number}_${card.language}_${card.finish}`
				};
				const res = await fetchWithAuth(PUBLIC_DELETE_FROM_SEEKING_FUNCTION_URL, {
					method: 'DELETE',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(requestBody)
				});
				if (!res) {
					// Session expired / 401 redirect triggered by fetchWithAuth — halt loop immediately
					failedCount += cardsToDelete.length - bulkActionProgress.current;
					break;
				}
				if (res.ok) {
					cards = cards.filter((c) => getCardKey(c) !== getCardKey(card));
					deletedCount++;
				} else {
					failedCount++;
					console.error(`Failed to delete card ${card.name}: HTTP ${res.status}`);
				}
			} catch (err) {
				failedCount++;
				console.error(`Failed to delete card ${card.name}:`, err);
			}
			bulkActionProgress.current++;
			bulkActionProgress = { ...bulkActionProgress };
		}

		clearSelection();
		showBulkDeleteModal = false;
		isProcessingBulkAction = false;
		if (failedCount > 0) {
			showStockCheckFeedback(
				'error',
				`Deleted ${deletedCount} card${deletedCount === 1 ? '' : 's'}, but ${failedCount} failed.`
			);
		} else if (deletedCount > 0) {
			showStockCheckFeedback(
				'success',
				`Removed ${deletedCount} card${deletedCount === 1 ? '' : 's'} from your seeking list.`
			);
		}
	}

	async function handleBulkSetPriceCap() {
		if (selectedKeys.size === 0 || isProcessingBulkAction) return;
		isProcessingBulkAction = true;
		error = null;

		const cardsToUpdate = filteredCards.filter((c) => selectedKeys.has(getCardKey(c)));
		bulkActionProgress = { current: 0, total: cardsToUpdate.length };
		let updatedCount = 0;
		let failedCount = 0;

		let parsedCap = null;
		if (bulkPriceCapInput && bulkPriceCapInput.trim() !== '') {
			const floatVal = parseFloat(bulkPriceCapInput);
			if (isNaN(floatVal) || floatVal < 0) {
				error = 'Price cap must be a valid non-negative number.';
				isProcessingBulkAction = false;
				return;
			}
			parsedCap = Math.round(floatVal * 100);
		}

		for (const card of cardsToUpdate) {
			try {
				const requestBody = {
					partitionKey: card.set_code,
					rowKey: `${card.collector_number}_${card.language}_${card.finish}`,
					max_price_cap: parsedCap
				};
				const res = await fetchWithAuth(PUBLIC_UPDATE_SEEKING_CARD_FUNCTION_URL, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(requestBody)
				});
				if (!res) {
					failedCount += cardsToUpdate.length - bulkActionProgress.current;
					break;
				}
				if (res.ok) {
					card.max_price_cap = parsedCap;
					updatedCount++;
				} else {
					failedCount++;
					console.error(`Failed to set price cap for ${card.name}: HTTP ${res.status}`);
				}
			} catch (err) {
				failedCount++;
				console.error(`Failed to set price cap for ${card.name}:`, err);
			}
			bulkActionProgress.current++;
			bulkActionProgress = { ...bulkActionProgress };
		}

		cards = [...cards];
		clearSelection();
		showBulkPriceCapModal = false;
		isProcessingBulkAction = false;
		bulkPriceCapInput = '';
		if (failedCount > 0) {
			showStockCheckFeedback(
				'error',
				`Updated price cap on ${updatedCount} card${updatedCount === 1 ? '' : 's'}, but ${failedCount} failed.`
			);
		} else if (updatedCount > 0) {
			showStockCheckFeedback(
				'success',
				parsedCap === null
					? `Cleared price cap on ${updatedCount} card${updatedCount === 1 ? '' : 's'}.`
					: `Set price cap to $${(parsedCap / 100).toFixed(2)} on ${updatedCount} card${updatedCount === 1 ? '' : 's'}.`
			);
		}
	}

	async function handleBulkSetCondition() {
		if (selectedKeys.size === 0 || isProcessingBulkAction) return;
		isProcessingBulkAction = true;
		error = null;

		const cardsToUpdate = filteredCards.filter((c) => selectedKeys.has(getCardKey(c)));
		bulkActionProgress = { current: 0, total: cardsToUpdate.length };
		let updatedCount = 0;
		let failedCount = 0;
		const nextCond =
			bulkConditionInput && bulkConditionInput.trim() !== '' ? bulkConditionInput.trim() : null;

		for (const card of cardsToUpdate) {
			try {
				const requestBody = {
					partitionKey: card.set_code,
					rowKey: `${card.collector_number}_${card.language}_${card.finish}`,
					min_condition: nextCond
				};
				const res = await fetchWithAuth(PUBLIC_UPDATE_SEEKING_CARD_FUNCTION_URL, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(requestBody)
				});
				if (!res) {
					failedCount += cardsToUpdate.length - bulkActionProgress.current;
					break;
				}
				if (res.ok) {
					card.min_condition = nextCond;
					updatedCount++;
				} else {
					failedCount++;
				}
			} catch (err) {
				failedCount++;
				console.error(`Failed to set min condition for ${card.name}:`, err);
			}
			bulkActionProgress.current++;
			bulkActionProgress = { ...bulkActionProgress };
		}

		cards = [...cards];
		clearSelection();
		showBulkConditionModal = false;
		isProcessingBulkAction = false;
		bulkConditionInput = '';
		if (failedCount > 0) {
			showStockCheckFeedback(
				'error',
				`Updated condition on ${updatedCount} card${updatedCount === 1 ? '' : 's'}, but ${failedCount} failed.`
			);
		} else if (updatedCount > 0) {
			showStockCheckFeedback(
				'success',
				nextCond === null
					? `Cleared condition override on ${updatedCount} card${updatedCount === 1 ? '' : 's'}.`
					: `Set min condition to ${nextCond} on ${updatedCount} card${updatedCount === 1 ? '' : 's'}.`
			);
		}
	}

	async function handleBulkStockCheck() {
		if (selectedKeys.size === 0 || isProcessingBulkAction || !canManualCheckStock) return;
		const eligible = filteredCards.filter((c) => {
			if (!selectedKeys.has(getCardKey(c))) return false;
			return getCardCooldownRemainingSec(c, isAdmin, Date.now()) <= 0;
		});
		if (eligible.length === 0) {
			showStockCheckFeedback(
				'warning',
				'All selected cards are currently on manual check cooldown.'
			);
			return;
		}

		isProcessingBulkAction = true;
		let queuedCount = 0;
		let skippedCount = selectedKeys.size - eligible.length;
		for (const card of eligible) {
			try {
				const ok = await handleManualStockCheck(card);
				if (ok) queuedCount++;
			} catch {
				/* individual errors surfaced by handleManualStockCheck */
			}
		}
		isProcessingBulkAction = false;
		clearSelection();
		if (queuedCount > 0) {
			showStockCheckFeedback(
				'success',
				`Queued stock checks for ${queuedCount} card${queuedCount === 1 ? '' : 's'}${skippedCount > 0 ? ` (${skippedCount} skipped on cooldown)` : ''}.`
			);
		}
	}

	function handleGlobalKeyDown(event) {
		if (event.key === 'Escape') {
			if (openCardMenuKey) {
				openCardMenuKey = null;
			} else if (enlargedCardImage) {
				enlargedCardImage = null;
			} else if (showSettingsModal) {
				showSettingsModal = false;
			} else if (showHistoricalModal) {
				showHistoricalModal = false;
			} else if (showImportModal && !isImportBusy) {
				showImportModal = false;
			} else if (showBulkDeleteModal && !isProcessingBulkAction) {
				showBulkDeleteModal = false;
			} else if (showBulkPriceCapModal && !isProcessingBulkAction) {
				showBulkPriceCapModal = false;
			} else if (showBulkConditionModal && !isProcessingBulkAction) {
				showBulkConditionModal = false;
			} else if (activeOtherOffersKey) {
				activeOtherOffersKey = null;
			} else if (selectedKeys.size > 0) {
				clearSelection();
			}
		}
	}

	function toggleCondensed() {
		isCondensed = !isCondensed;
		if (typeof localStorage !== 'undefined') {
			try {
				localStorage.setItem('seeking-list-condensed', isCondensed.toString());
			} catch {
				/* ignore storage access errors */
			}
		}
	}

	function resetFilters() {
		filterInStockOnly = false;
		filterFoilOnly = false;
		filterSetCode = '';
		searchQuery = '';
	}

	function showStockCheckFeedback(type, message, showDemoPreviewAction = false) {
		stockCheckToast = { type, message, showDemoPreviewAction };
		if (stockCheckToastTimer) clearTimeout(stockCheckToastTimer);
		stockCheckToastTimer = setTimeout(() => {
			stockCheckToast = null;
		}, 4500);
	}

	async function handleManualStockCheck(card) {
		if (!card || !canManualCheckStock) return false;
		const cardKey = getCardKey(card);
		if (checkingStockCardKeys.has(cardKey)) return false;

		const remainingSec = getCardCooldownRemainingSec(card, isAdmin, Date.now());
		if (remainingSec > 0) {
			showStockCheckFeedback(
				'warning',
				`${card.name} was checked recently. Available again in ${formatCooldownRemaining(remainingSec)}.`
			);
			return false;
		}

		checkingStockCardKeys.add(cardKey);
		checkingStockCardKeys = new Set(checkingStockCardKeys);
		closeMenu();

		const payload = {
			action: 'check_stock',
			partitionKey: card.set_code,
			rowKey: `${card.collector_number}_${card.language}_${card.finish}`
		};

		try {
			const dedicatedUrl = publicEnv.PUBLIC_TRIGGER_STOCK_CHECK_FUNCTION_URL;
			let response = null;

			if (dedicatedUrl) {
				response = await fetchWithAuth(dedicatedUrl, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(payload)
				});
				if (!response) return false;
			}

			if (!response || response.status === 404) {
				response = await fetchWithAuth(PUBLIC_UPDATE_SEEKING_CARD_FUNCTION_URL, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(payload)
				});
			}

			if (!response) {
				showStockCheckFeedback('error', 'Authentication failed while queuing stock check.');
				return false;
			}

			let result = null;
			try {
				result = await response.json();
			} catch (e) {
				result = null;
			}

			if (response.status === 429) {
				if (result?.last_manual_check) {
					cards = cards.map((c) =>
						getCardKey(c) === cardKey ? { ...c, last_manual_check: result.last_manual_check } : c
					);
					if (selectedCardForSettings && getCardKey(selectedCardForSettings) === cardKey) {
						selectedCardForSettings = {
							...selectedCardForSettings,
							last_manual_check: result.last_manual_check
						};
					}
				}
				nowTick = Date.now();
				showStockCheckFeedback(
					'warning',
					result?.message || 'This card was checked recently. Please wait before checking again.'
				);
				return false;
			}

			if (!response.ok) {
				throw new Error(
					result?.message || `Failed to queue stock check (Status ${response.status})`
				);
			}

			const checkedIso = result?.last_manual_check || new Date().toISOString();
			cards = cards.map((c) =>
				getCardKey(c) === cardKey ? { ...c, last_manual_check: checkedIso } : c
			);
			if (selectedCardForSettings && getCardKey(selectedCardForSettings) === cardKey) {
				selectedCardForSettings = {
					...selectedCardForSettings,
					last_manual_check: checkedIso
				};
			}
			nowTick = Date.now();
			if ($auth.isDemo) {
				await fetchSeekingList(true);
				showStockCheckFeedback(
					'success',
					`Simulated live stock check completed for ${card.name}.`,
					true
				);
			} else {
				showStockCheckFeedback('success', `Queued live stock check for ${card.name}.`);
				scheduleAutoPoll();
			}
			return true;
		} catch (e) {
			console.error('Error triggering manual stock check:', e);
			showStockCheckFeedback('error', e.message || 'Could not queue stock check.');
			return false;
		} finally {
			checkingStockCardKeys.delete(cardKey);
			checkingStockCardKeys = new Set(checkingStockCardKeys);
		}
	}

	async function fetchScryfallSets() {
		const CACHE_KEY = 'seeker_scryfall_sets_v1';
		const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
		try {
			const rawCached = localStorage.getItem(CACHE_KEY);
			if (rawCached) {
				const parsed = JSON.parse(rawCached);
				if (parsed?.ts && Date.now() - parsed.ts < CACHE_TTL_MS && parsed.map) {
					setCodeToNameMap = parsed.map;
					return;
				}
			}
		} catch {
			/* ignore cache errors */
		}
		try {
			const res = await fetch('https://api.scryfall.com/sets');
			if (res.ok) {
				const data = await res.json();
				const sets = data.data || [];
				setCodeToNameMap = sets.reduce((acc, s) => {
					if (s.code && s.name) {
						acc[s.code.toLowerCase()] = s.name;
					}
					return acc;
				}, {});
				try {
					localStorage.setItem(
						CACHE_KEY,
						JSON.stringify({ ts: Date.now(), map: setCodeToNameMap })
					);
				} catch {
					/* ignore storage quota errors */
				}
			}
		} catch (e) {
			console.error('Error fetching Scryfall sets:', e);
		}
	}

	onMount(() => {
		try {
			const storedCondensed = localStorage.getItem('seeking-list-condensed');
			if (storedCondensed !== null) {
				isCondensed = storedCondensed === 'true';
			}
		} catch {
			/* ignore storage access errors */
		}
		try {
			const rawPrefs = localStorage.getItem('seeker_seeking_prefs');
			if (rawPrefs) {
				const parsed = JSON.parse(rawPrefs);
				if (typeof parsed.sortKey === 'string' && parsed.sortKey) {
					sortKey = parsed.sortKey;
				}
				if (parsed.sortDirection === 'asc' || parsed.sortDirection === 'desc') {
					sortDirection = parsed.sortDirection;
				}
				if (typeof parsed.filterInStockOnly === 'boolean') {
					filterInStockOnly = parsed.filterInStockOnly;
				}
				if (typeof parsed.filterFoilOnly === 'boolean') {
					filterFoilOnly = parsed.filterFoilOnly;
				}
			}
		} catch (e) {
			/* Ignore storage parse errors */
		}
		seekingPrefsReady = true;
		lastDemoResetNonce = $demoResetNonce;
		demoResetWatchReady = true;

		if (typeof window !== 'undefined') {
			window.addEventListener('pagehide', handlePageHide);
		}

		fetchScryfallSets();
		cooldownInterval = setInterval(() => {
			nowTick = Date.now();
		}, 15000);

		let hasFetchedInitialList = false;
		unsubscribe = auth.subscribe((state) => {
			if (!state.isLoading) {
				if (state.isAuthenticated) {
					if (!hasFetchedInitialList) {
						hasFetchedInitialList = true;
						if (state.isDemo) {
							hydrateDemoFromLiveSnapshot().then((updated) => {
								if (updated) fetchSeekingList(true);
							});
						}
						fetchSeekingList();
					}
				} else {
					hasFetchedInitialList = false;
					error = 'Please log in to view your seeking list.';
					loading = false;
				}
			}
		});
	});

	function clearAutoPollTimers() {
		autoPollTimers.forEach((timerId) => clearTimeout(timerId));
		autoPollTimers = [];
	}

	function scheduleAutoPoll() {
		clearAutoPollTimers();
		// Automatically refresh cards at t+6s, t+15s, and t+30s in the background
		const pollDelays = [6000, 15000, 30000];
		pollDelays.forEach((delay) => {
			const timerId = setTimeout(async () => {
				await fetchSeekingList(true);
			}, delay);
			autoPollTimers.push(timerId);
		});
	}

	function handlePageHide() {
		if (pendingDelete) {
			flushPendingDelete({ keepalive: true });
		}
	}

	onDestroy(() => {
		if (typeof window !== 'undefined') {
			window.removeEventListener('pagehide', handlePageHide);
		}
		if (unsubscribe) {
			unsubscribe();
		}
		if (cooldownInterval) {
			clearInterval(cooldownInterval);
		}
		if (stockCheckToastTimer) {
			clearTimeout(stockCheckToastTimer);
		}
		if (longPressTimer) {
			clearTimeout(longPressTimer);
			longPressTimer = null;
		}
		if (copyDecklistTimer) {
			clearTimeout(copyDecklistTimer);
			copyDecklistTimer = null;
		}
		if (pinnedCheckRaf && typeof cancelAnimationFrame !== 'undefined') {
			cancelAnimationFrame(pinnedCheckRaf);
			pinnedCheckRaf = null;
		}
		if (pendingDelete) {
			flushPendingDelete();
		}
		clearAutoPollTimers();
	});

	async function fetchSeekingList(silent = false) {
		if (!silent) {
			loading = true;
		}
		error = null;

		try {
			const response = await fetchWithAuth(PUBLIC_GET_SEEKING_LIST_FUNCTION_URL);

			if (!response) {
				if (!silent) {
					error = 'Authentication failed while fetching seeking list.';
				}
				console.error('Authentication failed while fetching seeking list.');
				return;
			}

			if (!response.ok) {
				let errorBody = await response.text();
				try {
					errorBody = JSON.parse(errorBody);
				} catch (e) {
					/* Ignore */
				}
				console.error('Fetch error response:', errorBody);
				throw new Error(`Failed to fetch seeking list (Status: ${response.status})`);
			}

			const data = await response.json();
			const pendingKey = pendingDelete ? getCardKey(pendingDelete.card) : null;
			cards = pendingKey
				? (data.cards || []).filter((c) => getCardKey(c) !== pendingKey)
				: data.cards || [];
			if (data.lastChecked) {
				lastChecked = {
					cardtrader: data.lastChecked.cardtrader || null,
					tcgplayer: data.lastChecked.tcgplayer || null,
					ebay: data.lastChecked.ebay || null,
					manapool: data.lastChecked.manapool || null,
					cardkingdom: data.lastChecked.cardkingdom || null,
					himarket: data.lastChecked.himarket || null,
					hareruya: data.lastChecked.hareruya || null,
					ruten: data.lastChecked.ruten || null,
					cardmarket: data.lastChecked.cardmarket || null
				};
			}
		} catch (e) {
			if (!silent) {
				error = e.message;
			}
			console.error('Error fetching cards:', e);
		} finally {
			if (!silent) {
				loading = false;
			}
		}
	}

	async function commitCardDelete(card, restoreIndex = -1, { keepalive = false } = {}) {
		error = null;
		try {
			const requestBody = {
				partitionKey: card.set_code,
				rowKey: `${card.collector_number}_${card.language}_${card.finish}`
			};
			const response = await fetchWithAuth(PUBLIC_DELETE_FROM_SEEKING_FUNCTION_URL, {
				method: 'DELETE',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(requestBody),
				...(keepalive ? { keepalive: true } : {})
			});

			if (!response) {
				error = 'Authentication failed while attempting to delete card.';
				restoreDeletedCard(card, restoreIndex);
				return;
			}

			if (!response.ok) {
				const text = await response.text();
				throw new Error(`Failed to delete card (Status: ${response.status}): ${text}`);
			}
		} catch (e) {
			error = `Delete failed: ${e.message}`;
			restoreDeletedCard(card, restoreIndex);
			console.error('Error deleting card:', e);
		}
	}

	function restoreDeletedCard(card, index) {
		const key = getCardKey(card);
		if (cards.some((c) => getCardKey(c) === key)) return;
		const next = [...cards];
		if (index >= 0 && index <= next.length) {
			next.splice(index, 0, card);
		} else {
			next.unshift(card);
		}
		cards = next;
	}

	function flushPendingDelete(options = {}) {
		if (!pendingDelete) return;
		const { card, index, timerId } = pendingDelete;
		clearTimeout(timerId);
		pendingDelete = null;
		commitCardDelete(card, index, options);
	}

	function undoPendingDelete() {
		if (!pendingDelete) return;
		const { card, index, timerId } = pendingDelete;
		clearTimeout(timerId);
		pendingDelete = null;
		restoreDeletedCard(card, index);
		showStockCheckFeedback('success', `Restored ${card.name} to your seeking list.`);
	}

	function handleDelete(card) {
		// Flush any prior pending delete before starting a new 5-second undo window
		if (pendingDelete) {
			flushPendingDelete();
		}
		const targetKey = getCardKey(card);
		const prevIndex = cards.findIndex((c) => getCardKey(c) === targetKey);
		cards = cards.filter((c) => getCardKey(c) !== targetKey);
		if (selectedKeys.has(targetKey)) {
			const nextSel = new Set(selectedKeys);
			nextSel.delete(targetKey);
			selectedKeys = nextSel;
		}
		const timerId = setTimeout(() => {
			flushPendingDelete();
		}, 5000);
		pendingDelete = { card, index: prevIndex, timerId };
		stockCheckToast = {
			type: 'warning',
			message: `Removed ${card.name}.`,
			showUndoDeleteAction: true
		};
		if (stockCheckToastTimer) clearTimeout(stockCheckToastTimer);
		stockCheckToastTimer = setTimeout(() => {
			stockCheckToast = null;
		}, 5200);
	}

	function sortBy(key) {
		if (sortKey === key) {
			sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
		} else {
			sortKey = key;
			sortDirection = 'asc';
		}
	}

	$: availableSetCodes = [...new Set(cards.map((c) => c.set_code.toUpperCase()))].sort();

	$: filteredCards = cards.filter((card) => {
		if (searchQuery) {
			const query = searchQuery.toLowerCase();
			const matchesQuery =
				card.name.toLowerCase().includes(query) ||
				card.set_code.toLowerCase().includes(query) ||
				card.language.toLowerCase().includes(query) ||
				card.finish.toLowerCase().includes(query);
			if (!matchesQuery) return false;
		}

		if (filterSetCode && card.set_code.toUpperCase() !== filterSetCode.toUpperCase()) {
			return false;
		}

		if (filterInStockOnly) {
			const hasStock = hasEnabledStock(
				card,
				showCardTrader,
				showTCGPlayer,
				showEbay,
				showManapool,
				showHimarket,
				showHareruya,
				showRuten,
				showCardmarket,
				showCardkingdom
			);
			if (!hasStock) return false;
		}

		if (filterFoilOnly) {
			const fin = String(card.finish || '').toLowerCase();
			if (fin !== 'foil' && fin !== 'etched') return false;
		}

		return true;
	});

	$: sortedCards = [...filteredCards].sort((a, b) => {
		let aValue = a[sortKey];
		let bValue = b[sortKey];

		if (sortKey === 'best_price') {
			const getBest = (card) =>
				getLowestOffer(
					card,
					showCardTrader,
					showTCGPlayer,
					showEbay,
					showManapool,
					showHimarket,
					showHareruya,
					showRuten,
					showCardmarket,
					showCardkingdom
				)?.minPriceCents ?? null;
			aValue = getBest(a) ?? (sortDirection === 'asc' ? Infinity : -Infinity);
			bValue = getBest(b) ?? (sortDirection === 'asc' ? Infinity : -Infinity);
		} else if (sortKey.includes('_price')) {
			const stockKey = sortKey.replace('_low_price', '_stock');
			const normalizePrice = (card, val) => {
				if (val === null || val === undefined || val <= 0) return null;
				if (stockKey !== sortKey && getStockStatus(card[stockKey]) !== 'available') {
					return null;
				}
				return val;
			};
			aValue = normalizePrice(a, aValue) ?? (sortDirection === 'asc' ? Infinity : -Infinity);
			bValue = normalizePrice(b, bValue) ?? (sortDirection === 'asc' ? Infinity : -Infinity);
		} else if (sortKey.includes('_stock')) {
			const stockOrder = { available: 1, unknown: 0, unavailable: -1 };
			aValue = stockOrder[getStockStatus(aValue)] ?? 0;
			bValue = stockOrder[getStockStatus(bValue)] ?? 0;
		} else if (typeof aValue === 'string' && typeof bValue === 'string') {
			aValue = aValue.toLowerCase();
			bValue = bValue.toLowerCase();
		}

		let comparison = 0;
		if (aValue > bValue) {
			comparison = 1;
		} else if (aValue < bValue) {
			comparison = -1;
		}

		return sortDirection === 'asc' ? comparison : comparison * -1;
	});

	let displayLimit = 100;
	let scrollY = 0;
	$: showBackToTop = scrollY > 400;

	let tableContainerEl;
	let isHeaderPinned = false;
	let pinnedCheckRaf = null;
	let cachedNavHeight = null;

	function checkHeaderPinned() {
		if (!tableContainerEl || typeof window === 'undefined') {
			isHeaderPinned = false;
			return;
		}
		if (pinnedCheckRaf) return;
		pinnedCheckRaf = requestAnimationFrame(() => {
			pinnedCheckRaf = null;
			if (!tableContainerEl) return;
			const rect = tableContainerEl.getBoundingClientRect();
			if (cachedNavHeight === null) {
				const navEl = document.querySelector('nav');
				cachedNavHeight = navEl ? navEl.offsetHeight : 64;
			}
			isHeaderPinned = rect.top <= cachedNavHeight + 1 && rect.bottom > cachedNavHeight;
		});
	}

	$: if (scrollY !== undefined || tableContainerEl) {
		checkHeaderPinned();
	}

	$: if (
		searchQuery ||
		filterInStockOnly ||
		filterFoilOnly ||
		filterSetCode ||
		sortKey ||
		sortDirection
	) {
		displayLimit = 100;
	}

	$: displayedCards = sortedCards.slice(0, displayLimit);

	function loadAllCards() {
		displayLimit = sortedCards.length;
	}

	function setupObserver(node) {
		if (typeof IntersectionObserver === 'undefined') return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries[0].isIntersecting && displayLimit < sortedCards.length) {
					displayLimit = Math.min(displayLimit + 100, sortedCards.length);
				}
			},
			{ rootMargin: '400px' }
		);
		observer.observe(node);
		return {
			destroy() {
				observer.disconnect();
			}
		};
	}

	$: inStockSummary = filteredCards.reduce(
		(acc, card) => {
			const offer = getLowestOffer(
				card,
				showCardTrader,
				showTCGPlayer,
				showEbay,
				showManapool,
				showHimarket,
				showHareruya,
				showRuten,
				showCardmarket,
				showCardkingdom
			);
			if (offer.minPriceCents !== null) {
				acc.inStockCount += 1;
				acc.totalLowestCents += offer.minPriceCents;
				if (card.max_price_cap > 0 && offer.minPriceCents <= card.max_price_cap) {
					acc.underCapCount += 1;
				}
			}
			return acc;
		},
		{ inStockCount: 0, totalLowestCents: 0, underCapCount: 0 }
	);

	$: selectedCostSummary = cards
		.filter((c) => selectedKeys.has(getCardKey(c)))
		.reduce(
			(acc, card) => {
				const offer = getLowestOffer(
					card,
					showCardTrader,
					showTCGPlayer,
					showEbay,
					showManapool,
					showHimarket,
					showHareruya,
					showRuten,
					showCardmarket,
					showCardkingdom
				);
				if (offer.minPriceCents !== null) {
					acc.inStockCount += 1;
					acc.totalLowestCents += offer.minPriceCents;
				}
				return acc;
			},
			{ inStockCount: 0, totalLowestCents: 0 }
		);

	function downloadCSV(customCards = null) {
		const targetCards =
			customCards ||
			(selectedKeys.size > 0
				? sortedCards.filter((c) => selectedKeys.has(getCardKey(c)))
				: sortedCards);

		if (!targetCards || targetCards.length === 0) {
			showStockCheckFeedback('warning', 'No cards to export.');
			return;
		}

		const csvString = buildSeekingCsvString(targetCards);
		const blob = new Blob([csvString], { type: 'text/csv' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = 'seeking_list.csv';
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		URL.revokeObjectURL(url);
		showStockCheckFeedback(
			'success',
			`Exported ${targetCards.length} card${targetCards.length === 1 ? '' : 's'} to CSV`
		);
	}

	let isCopiedDecklist = false;
	let copyDecklistTimer = null;

	async function copyDecklistToClipboard(customCards = null) {
		const targetCards =
			customCards ||
			(selectedKeys.size > 0
				? sortedCards.filter((c) => selectedKeys.has(getCardKey(c)))
				: sortedCards);

		if (!targetCards || targetCards.length === 0) {
			showStockCheckFeedback('warning', 'No cards to copy.');
			return;
		}

		const text = targetCards.map(formatCardAsDecklistLine).filter(Boolean).join('\n');

		let success = false;
		if (navigator?.clipboard?.writeText) {
			try {
				await navigator.clipboard.writeText(text);
				success = true;
			} catch (err) {
				console.warn('navigator.clipboard.writeText failed, falling back:', err);
			}
		}

		if (!success) {
			try {
				const textarea = document.createElement('textarea');
				textarea.value = text;
				textarea.style.position = 'fixed';
				textarea.style.opacity = '0';
				document.body.appendChild(textarea);
				textarea.focus();
				textarea.select();
				success = document.execCommand('copy');
				document.body.removeChild(textarea);
			} catch (fallbackErr) {
				console.error('Fallback clipboard copy failed:', fallbackErr);
			}
		}

		if (success) {
			isCopiedDecklist = true;
			if (copyDecklistTimer) clearTimeout(copyDecklistTimer);
			copyDecklistTimer = setTimeout(() => {
				isCopiedDecklist = false;
			}, 2500);

			showStockCheckFeedback(
				'success',
				`Copied ${targetCards.length} card${targetCards.length === 1 ? '' : 's'} to clipboard as decklist!`
			);
		} else {
			showStockCheckFeedback('error', 'Failed to copy decklist to clipboard.');
		}
	}

	async function handleQuickUpdateCard({ card, patch }) {
		if (!card || !patch) return;
		const cardKey = getCardKey(card);
		const prevCards = cards;
		cards = cards.map((c) => (getCardKey(c) === cardKey ? { ...c, ...patch } : c));

		try {
			const response = await fetchWithAuth(PUBLIC_UPDATE_SEEKING_CARD_FUNCTION_URL, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					partitionKey: card.set_code,
					rowKey: `${card.collector_number}_${card.language}_${card.finish}`,
					...patch
				})
			});
			if (!response || !response.ok) {
				cards = prevCards;
				showStockCheckFeedback('error', `Failed to update "${card.name}".`);
				return;
			}
			showStockCheckFeedback(
				'success',
				`Updated "${card.name}".`,
				$auth.isDemo && 'max_price_cap' in patch && patch.max_price_cap !== null
			);
		} catch (err) {
			cards = prevCards;
			showStockCheckFeedback('error', `Failed to update "${card.name}".`);
		}
	}
</script>

<svelte:window
	on:click={closeMenu}
	on:keydown={handleGlobalKeyDown}
	on:resize={checkHeaderPinned}
	bind:scrollY
/>

{#if ($auth.user?.membershipTier || '').toLowerCase() === 'banned'}
	<div class="seeking-suspended-banner">
		<i class="fa-solid fa-triangle-exclamation"></i>
		<div class="suspended-banner-content">
			<strong>Account Suspended</strong>
			<span
				>Your account has been suspended by an administrator. Stock checks are disabled and you
				cannot add new cards.</span
			>
		</div>
	</div>
{/if}

<div class="workspace-toolbar">
	<div class="toolbar-left">
		{#if isAuthenticated && !authLoading && !loading}
			<InlineQuickAdd
				disabled={($auth.user?.membershipTier || '').toLowerCase() === 'banned'}
				on:added={(e) => {
					fetchSeekingList(true);
					scheduleAutoPoll();
					showStockCheckFeedback('success', `Added "${e.detail.cardName}" to your seeking list!`);
				}}
			/>
		{/if}

		<div class="search-box">
			<i class="fa-solid fa-magnifying-glass search-icon"></i>
			<input
				type="text"
				bind:value={searchQuery}
				placeholder="Filter cards..."
				class="search-input"
			/>
			{#if searchQuery}
				<button class="clear-btn" on:click={() => (searchQuery = '')} title="Clear filter">
					<i class="fa-solid fa-times"></i>
				</button>
			{/if}
		</div>

		<div class="filter-group">
			<button
				type="button"
				class="filter-pill"
				class:active={filterInStockOnly}
				on:click={() => (filterInStockOnly = !filterInStockOnly)}
			>
				<i class="fa-solid fa-circle-check"></i> In Stock
			</button>
			<button
				type="button"
				class="filter-pill"
				class:active={filterFoilOnly}
				on:click={() => (filterFoilOnly = !filterFoilOnly)}
				title="Show only foil and etched printings"
			>
				<span aria-hidden="true">✦</span> Foil
			</button>
			{#if availableSetCodes.length > 0}
				<select bind:value={filterSetCode} class="set-select" aria-label="Filter by Set">
					<option value="">All Sets ({availableSetCodes.length})</option>
					{#each availableSetCodes as code}
						<option value={code}>{code}</option>
					{/each}
				</select>
			{/if}
			{#if filterInStockOnly || filterFoilOnly || filterSetCode || searchQuery}
				<button
					type="button"
					class="filter-pill reset"
					on:click={resetFilters}
					title="Reset all filters"
				>
					<i class="fa-solid fa-xmark"></i>
				</button>
			{/if}
		</div>
	</div>

	<div class="toolbar-right">
		{#if inStockSummary.inStockCount > 0}
			<button
				type="button"
				class="cost-summary-badge"
				class:active={filterInStockOnly}
				on:click={() => (filterInStockOnly = !filterInStockOnly)}
				title="Estimated lowest total across {inStockSummary.inStockCount} in-stock card(s) in current view. Click to toggle In Stock filter."
			>
				<i class="fa-solid fa-sack-dollar"></i>
				<span>
					Est. <strong>{formatPrice(inStockSummary.totalLowestCents)}</strong>
					<small>
						({inStockSummary.inStockCount} in stock{#if inStockSummary.underCapCount > 0}
							&bull; <span class="under-cap-summary">{inStockSummary.underCapCount} under cap</span
							>{/if})
					</small>
				</span>
			</button>
		{/if}

		<div class="card-counter" title="Total sought cards">
			<i class="fa-solid fa-layer-group"></i>
			<span>
				{#if ($auth.user?.membershipTier || '').toLowerCase() === 'banned'}
					<span class="suspended-tag">Suspended</span>
				{:else if isLegacy}
					<strong>{cards.length}</strong> cards
				{:else if isPremium}
					<strong>{cards.length}</strong> / 150 cards
				{:else}
					<strong>{cards.length}</strong> / 25 cards
				{/if}
			</span>
		</div>

		<div class="view-buttons">
			<button
				type="button"
				class="toolbar-import-btn"
				on:click={openImportModal}
				disabled={($auth.user?.membershipTier || '').toLowerCase() === 'banned'}
				title="Import cards from a Moxfield deck URL or text decklist"
			>
				<i class="fa-solid fa-file-import"></i>
				<span>Import</span>
			</button>
			<button
				type="button"
				class="toolbar-icon-btn"
				on:click={() => copyDecklistToClipboard()}
				class:copied={isCopiedDecklist}
				title={selectedKeys.size > 0
					? `Copy ${selectedKeys.size} selected cards as Decklist (Moxfield / Text format)`
					: sortedCards.length < cards.length
						? `Copy ${sortedCards.length} filtered cards as Decklist (Moxfield / Text format)`
						: 'Copy as Decklist (Moxfield / Text format)'}
			>
				<i class="fa-solid {isCopiedDecklist ? 'fa-check' : 'fa-copy'}"></i>
			</button>
			<button
				type="button"
				class="toolbar-icon-btn"
				on:click={() => downloadCSV()}
				title={selectedKeys.size > 0
					? `Export ${selectedKeys.size} selected cards as CSV`
					: sortedCards.length < cards.length
						? `Export ${sortedCards.length} filtered cards as CSV`
						: 'Export CSV'}
			>
				<i class="fa-solid fa-file-csv"></i>
			</button>
			<button
				type="button"
				on:click={toggleCondensed}
				class="toolbar-icon-btn"
				class:active={isCondensed}
				title={isCondensed
					? 'Switch to expanded view (all stores)'
					: 'Switch to compact view (best price)'}
			>
				<i class="fa-solid {isCondensed ? 'fa-table-columns' : 'fa-compress'}"></i>
			</button>
		</div>
	</div>
</div>

{#if stockCheckToast}
	<div class="stock-check-toast {stockCheckToast.type}" role="status">
		<i
			class="fa-solid {stockCheckToast.type === 'success'
				? 'fa-circle-check'
				: stockCheckToast.type === 'warning'
					? 'fa-clock'
					: 'fa-circle-exclamation'}"
		></i>
		<span>{stockCheckToast.message}</span>
		{#if stockCheckToast.showUndoDeleteAction && pendingDelete}
			<button type="button" class="toast-preview-btn" on:click={undoPendingDelete}>
				<i class="fa-solid fa-rotate-left"></i>
				Undo
			</button>
		{/if}
		{#if $auth.isDemo && stockCheckToast.showDemoPreviewAction}
			<button
				type="button"
				class="toast-preview-btn"
				on:click={() => {
					openDemoAlertPreviews(null);
					stockCheckToast = null;
				}}
			>
				<i class="fa-brands fa-discord"></i>
				Preview Alert
			</button>
		{/if}
		<button
			type="button"
			class="toast-dismiss-btn"
			aria-label="Dismiss notification"
			on:click={() => (stockCheckToast = null)}
		>
			<i class="fa-solid fa-xmark"></i>
		</button>
	</div>
{/if}

{#if enlargedCardImage}
	<!-- svelte-ignore a11y-click-events-have-key-events -->
	<!-- svelte-ignore a11y-no-static-element-interactions -->
	<div class="overlay-backdrop" on:click={() => (enlargedCardImage = null)}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
		<div
			class="lightbox-dialog"
			role="dialog"
			aria-modal="true"
			aria-label="Enlarged card preview"
			tabindex="-1"
			use:focusTrap
			on:click|stopPropagation
		>
			<button
				type="button"
				class="lightbox-close-btn"
				aria-label="Close enlarged card preview"
				on:click={() => (enlargedCardImage = null)}
			>
				<i class="fa-solid fa-xmark"></i>
			</button>
			<img src={enlargedCardImage} alt="Enlarged card" class="enlarged-card" />
		</div>
	</div>
{/if}

{#if authLoading || loading}
	<div class="loading">Loading seeking list...</div>
{:else if error}
	<div class="error">{error}</div>
{:else if !isAuthenticated}
	<div class="empty">Please log in to view your seeking list.</div>
{:else if cards.length === 0 || previewEmpty}
	<EmptySeekingState on:openImport={openImportModal} />
{:else if sortedCards.length === 0}
	<div class="seeking-list">
		<div class="empty-filter-state">
			<div class="empty-filter-icon">
				<i class="fa-solid fa-filter-circle-xmark"></i>
			</div>
			<h3>No matching cards found</h3>
			<p>No cards on your seeking list match your active search or filter settings.</p>
			<button type="button" class="clear-filters-btn" on:click={resetFilters}>
				<i class="fa-solid fa-rotate-left"></i> Reset Filters
			</button>
		</div>
	</div>
{:else}
	<div class="seeking-list">
		<div
			class="table-scroll-container"
			class:is-pinned={isHeaderPinned}
			bind:this={tableContainerEl}
		>
			<table class:is-condensed={isCondensed} style="--table-min-width: {tableMinWidthPx}px;">
				<thead>
					<tr>
						<th
							class="col-card"
							tabindex="0"
							aria-sort={sortKey === 'name'
								? sortDirection === 'asc'
									? 'ascending'
									: 'descending'
								: 'none'}
							on:click={() => sortBy('name')}
							on:keydown={(e) =>
								(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), sortBy('name'))}
							class:active={sortKey === 'name'}
						>
							<span class="th-header-wrap">
								Card
								{#if sortKey === 'name'}
									<i
										class="sort-icon fa-solid {sortDirection === 'asc'
											? 'fa-sort-up'
											: 'fa-sort-down'}"
									></i>
								{/if}
							</span>
						</th>
						<th
							class="col-set"
							tabindex="0"
							aria-sort={sortKey === 'set_code'
								? sortDirection === 'asc'
									? 'ascending'
									: 'descending'
								: 'none'}
							on:click={() => sortBy('set_code')}
							on:keydown={(e) =>
								(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), sortBy('set_code'))}
							class:active={sortKey === 'set_code'}
							title="Set"
						>
							<span class="th-header-wrap">
								Set
								{#if sortKey === 'set_code'}
									<i
										class="sort-icon fa-solid {sortDirection === 'asc'
											? 'fa-sort-up'
											: 'fa-sort-down'}"
									></i>
								{/if}
							</span>
						</th>
						<th
							class="col-lang"
							tabindex="0"
							aria-sort={sortKey === 'language'
								? sortDirection === 'asc'
									? 'ascending'
									: 'descending'
								: 'none'}
							on:click={() => sortBy('language')}
							on:keydown={(e) =>
								(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), sortBy('language'))}
							class:active={sortKey === 'language'}
							title="Language"
						>
							<span class="th-header-wrap">
								Lang
								{#if sortKey === 'language'}
									<i
										class="sort-icon fa-solid {sortDirection === 'asc'
											? 'fa-sort-up'
											: 'fa-sort-down'}"
									></i>
								{/if}
							</span>
						</th>
						<th
							class="col-finish"
							tabindex="0"
							aria-sort={sortKey === 'finish'
								? sortDirection === 'asc'
									? 'ascending'
									: 'descending'
								: 'none'}
							on:click={() => sortBy('finish')}
							on:keydown={(e) =>
								(e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), sortBy('finish'))}
							class:active={sortKey === 'finish'}
							title="Finish"
						>
							<span class="th-header-wrap">
								Finish
								{#if sortKey === 'finish'}
									<i
										class="sort-icon fa-solid {sortDirection === 'asc'
											? 'fa-sort-up'
											: 'fa-sort-down'}"
									></i>
								{/if}
							</span>
						</th>
						{#if isCondensed}
							<th
								class="th-vendor col-vendor col-best-price"
								tabindex="0"
								aria-sort={sortKey === 'best_price'
									? sortDirection === 'asc'
										? 'ascending'
										: 'descending'
									: 'none'}
								on:click={() => sortBy('best_price')}
								on:keydown={(e) =>
									(e.key === 'Enter' || e.key === ' ') &&
									(e.preventDefault(), sortBy('best_price'))}
								class:active={sortKey === 'best_price'}
								title="Sort by lowest price available across all enabled stores"
							>
								<div class="th-vendor-wrap">
									<span class="th-vendor-title">
										Best Price
										{#if sortKey === 'best_price'}
											<i
												class="sort-icon fa-solid {sortDirection === 'asc'
													? 'fa-sort-up'
													: 'fa-sort-down'}"
											></i>
										{/if}
									</span>
								</div>
							</th>
						{:else}
							{#if showCardTrader}
								<th
									class="th-vendor col-vendor"
									tabindex="0"
									aria-sort={sortKey === 'cardtrader_low_price'
										? sortDirection === 'asc'
											? 'ascending'
											: 'descending'
										: 'none'}
									on:click={() => sortBy('cardtrader_low_price')}
									on:keydown={(e) =>
										(e.key === 'Enter' || e.key === ' ') &&
										(e.preventDefault(), sortBy('cardtrader_low_price'))}
									class:active={sortKey === 'cardtrader_low_price'}
									title={lastChecked.cardtrader
										? `CardTrader last checked: ${formatExactTimestamp(lastChecked.cardtrader)}`
										: 'CardTrader stock & lowest price'}
								>
									<div class="th-vendor-wrap">
										<span class="th-vendor-title">
											CardTrader
											{#if sortKey === 'cardtrader_low_price'}
												<i
													class="sort-icon fa-solid {sortDirection === 'asc'
														? 'fa-sort-up'
														: 'fa-sort-down'}"
												></i>
											{/if}
										</span>
										{#if formatRelativeTime(lastChecked.cardtrader, nowTick)}
											<span class="th-last-checked">
												<i class="fa-regular fa-clock"></i>
												{formatRelativeTime(lastChecked.cardtrader, nowTick)}
											</span>
										{/if}
									</div>
								</th>
							{/if}
							{#if showTCGPlayer}
								<th
									class="th-vendor col-vendor"
									tabindex="0"
									aria-sort={sortKey === 'tcgplayer_low_price'
										? sortDirection === 'asc'
											? 'ascending'
											: 'descending'
										: 'none'}
									on:click={() => sortBy('tcgplayer_low_price')}
									on:keydown={(e) =>
										(e.key === 'Enter' || e.key === ' ') &&
										(e.preventDefault(), sortBy('tcgplayer_low_price'))}
									class:active={sortKey === 'tcgplayer_low_price'}
									title={lastChecked.tcgplayer
										? `TCGPlayer last checked: ${formatExactTimestamp(lastChecked.tcgplayer)}`
										: 'TCGPlayer stock & lowest price'}
								>
									<div class="th-vendor-wrap">
										<span class="th-vendor-title">
											TCGPlayer
											{#if sortKey === 'tcgplayer_low_price'}
												<i
													class="sort-icon fa-solid {sortDirection === 'asc'
														? 'fa-sort-up'
														: 'fa-sort-down'}"
												></i>
											{/if}
										</span>
										{#if formatRelativeTime(lastChecked.tcgplayer, nowTick)}
											<span class="th-last-checked">
												<i class="fa-regular fa-clock"></i>
												{formatRelativeTime(lastChecked.tcgplayer, nowTick)}
											</span>
										{/if}
									</div>
								</th>
							{/if}
							{#if showManapool}
								<th
									class="th-vendor col-vendor"
									tabindex="0"
									aria-sort={sortKey === 'manapool_low_price'
										? sortDirection === 'asc'
											? 'ascending'
											: 'descending'
										: 'none'}
									on:click={() => sortBy('manapool_low_price')}
									on:keydown={(e) =>
										(e.key === 'Enter' || e.key === ' ') &&
										(e.preventDefault(), sortBy('manapool_low_price'))}
									class:active={sortKey === 'manapool_low_price'}
									title={lastChecked.manapool
										? `Mana Pool last checked: ${formatExactTimestamp(lastChecked.manapool)}`
										: 'Mana Pool stock & lowest price'}
								>
									<div class="th-vendor-wrap">
										<span class="th-vendor-title">
											Mana Pool
											{#if sortKey === 'manapool_low_price'}
												<i
													class="sort-icon fa-solid {sortDirection === 'asc'
														? 'fa-sort-up'
														: 'fa-sort-down'}"
												></i>
											{/if}
										</span>
										{#if formatRelativeTime(lastChecked.manapool, nowTick)}
											<span class="th-last-checked">
												<i class="fa-regular fa-clock"></i>
												{formatRelativeTime(lastChecked.manapool, nowTick)}
											</span>
										{/if}
									</div>
								</th>
							{/if}
							{#if showCardkingdom}
								<th
									class="th-vendor col-vendor"
									tabindex="0"
									aria-sort={sortKey === 'cardkingdom_low_price'
										? sortDirection === 'asc'
											? 'ascending'
											: 'descending'
										: 'none'}
									on:click={() => sortBy('cardkingdom_low_price')}
									on:keydown={(e) =>
										(e.key === 'Enter' || e.key === ' ') &&
										(e.preventDefault(), sortBy('cardkingdom_low_price'))}
									class:active={sortKey === 'cardkingdom_low_price'}
									title={lastChecked.cardkingdom
										? `Card Kingdom last checked: ${formatExactTimestamp(lastChecked.cardkingdom)}`
										: 'Card Kingdom stock & lowest price'}
								>
									<div class="th-vendor-wrap">
										<span class="th-vendor-title">
											Card Kingdom
											{#if sortKey === 'cardkingdom_low_price'}
												<i
													class="sort-icon fa-solid {sortDirection === 'asc'
														? 'fa-sort-up'
														: 'fa-sort-down'}"
												></i>
											{/if}
										</span>
										{#if formatRelativeTime(lastChecked.cardkingdom, nowTick)}
											<span class="th-last-checked">
												<i class="fa-regular fa-clock"></i>
												{formatRelativeTime(lastChecked.cardkingdom, nowTick)}
											</span>
										{/if}
									</div>
								</th>
							{/if}
							{#if showCardmarket}
								<th
									class="th-vendor col-vendor"
									tabindex="0"
									aria-sort={sortKey === 'cardmarket_low_price'
										? sortDirection === 'asc'
											? 'ascending'
											: 'descending'
										: 'none'}
									on:click={() => sortBy('cardmarket_low_price')}
									on:keydown={(e) =>
										(e.key === 'Enter' || e.key === ' ') &&
										(e.preventDefault(), sortBy('cardmarket_low_price'))}
									class:active={sortKey === 'cardmarket_low_price'}
									title={lastChecked.cardmarket
										? `CardMarket last checked: ${formatExactTimestamp(lastChecked.cardmarket)}`
										: 'CardMarket stock & lowest price'}
								>
									<div class="th-vendor-wrap">
										<span class="th-vendor-title">
											CardMarket
											{#if sortKey === 'cardmarket_low_price'}
												<i
													class="sort-icon fa-solid {sortDirection === 'asc'
														? 'fa-sort-up'
														: 'fa-sort-down'}"
												></i>
											{/if}
										</span>
										{#if formatRelativeTime(lastChecked.cardmarket, nowTick)}
											<span class="th-last-checked">
												<i class="fa-regular fa-clock"></i>
												{formatRelativeTime(lastChecked.cardmarket, nowTick)}
											</span>
										{/if}
									</div>
								</th>
							{/if}
							{#if showEbay}
								<th
									class="th-vendor col-vendor"
									tabindex="0"
									aria-sort={sortKey === 'ebay_low_price'
										? sortDirection === 'asc'
											? 'ascending'
											: 'descending'
										: 'none'}
									on:click={() => sortBy('ebay_low_price')}
									on:keydown={(e) =>
										(e.key === 'Enter' || e.key === ' ') &&
										(e.preventDefault(), sortBy('ebay_low_price'))}
									class:active={sortKey === 'ebay_low_price'}
									title={lastChecked.ebay
										? `eBay last checked: ${formatExactTimestamp(lastChecked.ebay)}`
										: 'eBay stock & lowest price'}
								>
									<div class="th-vendor-wrap">
										<span class="th-vendor-title">
											eBay
											{#if sortKey === 'ebay_low_price'}
												<i
													class="sort-icon fa-solid {sortDirection === 'asc'
														? 'fa-sort-up'
														: 'fa-sort-down'}"
												></i>
											{/if}
										</span>
										{#if formatRelativeTime(lastChecked.ebay, nowTick)}
											<span class="th-last-checked">
												<i class="fa-regular fa-clock"></i>
												{formatRelativeTime(lastChecked.ebay, nowTick)}
											</span>
										{/if}
									</div>
								</th>
							{/if}
							{#if showHimarket}
								<th
									class="th-vendor col-vendor"
									tabindex="0"
									aria-sort={sortKey === 'himarket_low_price'
										? sortDirection === 'asc'
											? 'ascending'
											: 'descending'
										: 'none'}
									on:click={() => sortBy('himarket_low_price')}
									on:keydown={(e) =>
										(e.key === 'Enter' || e.key === ' ') &&
										(e.preventDefault(), sortBy('himarket_low_price'))}
									class:active={sortKey === 'himarket_low_price'}
									title={lastChecked.himarket
										? `HiMarket last checked: ${formatExactTimestamp(lastChecked.himarket)}`
										: 'HiMarket stock & lowest price'}
								>
									<div class="th-vendor-wrap">
										<span class="th-vendor-title">
											HiMarket
											{#if sortKey === 'himarket_low_price'}
												<i
													class="sort-icon fa-solid {sortDirection === 'asc'
														? 'fa-sort-up'
														: 'fa-sort-down'}"
												></i>
											{/if}
										</span>
										{#if formatRelativeTime(lastChecked.himarket, nowTick)}
											<span class="th-last-checked">
												<i class="fa-regular fa-clock"></i>
												{formatRelativeTime(lastChecked.himarket, nowTick)}
											</span>
										{/if}
									</div>
								</th>
							{/if}
							{#if showHareruya}
								<th
									class="th-vendor col-vendor"
									tabindex="0"
									aria-sort={sortKey === 'hareruya_low_price'
										? sortDirection === 'asc'
											? 'ascending'
											: 'descending'
										: 'none'}
									on:click={() => sortBy('hareruya_low_price')}
									on:keydown={(e) =>
										(e.key === 'Enter' || e.key === ' ') &&
										(e.preventDefault(), sortBy('hareruya_low_price'))}
									class:active={sortKey === 'hareruya_low_price'}
									title={lastChecked.hareruya
										? `Hareruya last checked: ${formatExactTimestamp(lastChecked.hareruya)}`
										: 'Hareruya stock & lowest price'}
								>
									<div class="th-vendor-wrap">
										<span class="th-vendor-title">
											Hareruya
											{#if sortKey === 'hareruya_low_price'}
												<i
													class="sort-icon fa-solid {sortDirection === 'asc'
														? 'fa-sort-up'
														: 'fa-sort-down'}"
												></i>
											{/if}
										</span>
										{#if formatRelativeTime(lastChecked.hareruya, nowTick)}
											<span class="th-last-checked">
												<i class="fa-regular fa-clock"></i>
												{formatRelativeTime(lastChecked.hareruya, nowTick)}
											</span>
										{/if}
									</div>
								</th>
							{/if}
							{#if showRuten}
								<th
									class="th-vendor col-vendor"
									tabindex="0"
									aria-sort={sortKey === 'ruten_low_price'
										? sortDirection === 'asc'
											? 'ascending'
											: 'descending'
										: 'none'}
									on:click={() => sortBy('ruten_low_price')}
									on:keydown={(e) =>
										(e.key === 'Enter' || e.key === ' ') &&
										(e.preventDefault(), sortBy('ruten_low_price'))}
									class:active={sortKey === 'ruten_low_price'}
									title={lastChecked.ruten
										? `Ruten last checked: ${formatExactTimestamp(lastChecked.ruten)}`
										: 'Ruten stock & lowest price (ZHT & EN only)'}
								>
									<div class="th-vendor-wrap">
										<span class="th-vendor-title">
											Ruten
											{#if sortKey === 'ruten_low_price'}
												<i
													class="sort-icon fa-solid {sortDirection === 'asc'
														? 'fa-sort-up'
														: 'fa-sort-down'}"
												></i>
											{/if}
										</span>
										{#if formatRelativeTime(lastChecked.ruten, nowTick)}
											<span class="th-last-checked">
												<i class="fa-regular fa-clock"></i>
												{formatRelativeTime(lastChecked.ruten, nowTick)}
											</span>
										{/if}
									</div>
								</th>
							{/if}
						{/if}
						<th class="actions-header col-actions non-sortable-th"></th>
					</tr>
				</thead>
				<tbody>
					{#each displayedCards as card, index (getCardKey(card))}
						{@const cardKey = getCardKey(card)}
						{@const histBadge = getCardHistoricalBadgeInfo(
							card,
							showCardTrader,
							showTCGPlayer,
							showEbay,
							showManapool,
							showHimarket,
							showHareruya,
							showRuten,
							showCardmarket,
							accountMinCondition,
							nowTick,
							showCardkingdom
						)}
						{@const cooldownSec = getCardCooldownRemainingSec(card, isAdmin, nowTick)}
						{@const isCheckingCard = checkingStockCardKeys.has(cardKey)}
						<SeekingCardRow
							{card}
							{index}
							{isCondensed}
							isSelected={selectedKeys.has(cardKey)}
							hasAnySelected={selectedKeys.size > 0}
							isMenuOpen={activeMenuId === cardKey}
							isOtherOffersOpen={activeOtherOffersKey === cardKey}
							isDropUp={index >= displayedCards.length - 2}
							{histBadge}
							{showCardTrader}
							{showTCGPlayer}
							{showEbay}
							{showManapool}
							{showCardkingdom}
							{showHimarket}
							{showHareruya}
							{showRuten}
							{showCardmarket}
							{setCodeToNameMap}
							{canManualCheckStock}
							{isAdmin}
							{isCheckingCard}
							{cooldownSec}
							{isAuthenticated}
							on:rowClick={(e) => handleRowClick(card, index, e.detail)}
							on:rowTouchStart={(e) => handleRowTouchStart(card, index, e.detail)}
							on:rowTouchMove={(e) => handleRowTouchMove(e.detail)}
							on:rowTouchEnd={handleRowTouchEnd}
							on:rowContextMenu={(e) => handleRowContextMenu(e.detail)}
							on:toggleMenu={(e) => toggleMenu(cardKey, e.detail)}
							on:toggleOtherOffers={() =>
								(activeOtherOffersKey = activeOtherOffersKey === cardKey ? null : cardKey)}
							on:closeMenu={closeMenu}
							on:toggleSelect={(e) => toggleCardSelection(card, index, e.detail)}
							on:manualStockCheck={() => handleManualStockCheck(card)}
							on:copyLine={() => copyDecklistToClipboard([card])}
							on:openHistory={() => openHistoricalModal(card)}
							on:openSettings={() => openSettings(card)}
							on:quickUpdate={(e) => handleQuickUpdateCard(e.detail)}
							on:deleteCard={() => handleDelete(card)}
							on:enlargeImage={(e) => (enlargedCardImage = e.detail)}
						/>
					{/each}
				</tbody>
			</table>
			{#if displayedCards.length < sortedCards.length}
				<div class="list-load-trigger" use:setupObserver>
					<span class="load-status-text">
						Showing <strong>{displayedCards.length}</strong> of
						<strong>{sortedCards.length}</strong> cards
					</span>
					<button type="button" class="load-all-btn" on:click={loadAllCards}>
						Load all ({sortedCards.length})
					</button>
				</div>
			{/if}
		</div>
	</div>
{/if}

{#if showBackToTop}
	<button
		type="button"
		class="scroll-top-btn"
		class:has-bulk-bar={selectedKeys.size > 0}
		on:click={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
		title="Scroll to top"
		aria-label="Scroll to top"
	>
		<i class="fa-solid fa-arrow-up"></i>
	</button>
{/if}

<HistoricalPriceModal
	show={showHistoricalModal}
	card={selectedCardForHistory}
	{nowTick}
	onClose={() => (showHistoricalModal = false)}
	onEditCard={(targetCard) => openSettings(targetCard)}
/>

<EditCardModal
	show={showSettingsModal}
	card={selectedCardForSettings}
	{cards}
	{accountMinCondition}
	{canManualCheckStock}
	{isAdmin}
	{checkingStockCardKeys}
	{nowTick}
	onClose={() => (showSettingsModal = false)}
	onCardUpdated={(updatedCards, rekeyed) => {
		cards = updatedCards;
		if (rekeyed && selectedKeys.size > 0) {
			const validKeys = new Set(updatedCards.map((c) => getCardKey(c)));
			const nextSel = new Set([...selectedKeys].filter((k) => validKeys.has(k)));
			if (nextSel.size !== selectedKeys.size) {
				selectedKeys = nextSel;
			}
		}
		if (rekeyed) {
			if ($auth.isDemo) {
				fetchSeekingList(true);
			} else {
				scheduleAutoPoll();
			}
		}
	}}
	onManualStockCheck={(targetCard) => handleManualStockCheck(targetCard)}
/>

<DecklistImportModal
	show={showImportModal}
	{cards}
	{setCodeToNameMap}
	{isPremiumOrLegacy}
	{membershipTier}
	preferredFinish={$auth.user?.settings?.preferredFinish || 'nonfoil'}
	preferredLanguage={$auth.user?.settings?.preferredLanguage || 'en'}
	bind:isBusy={isImportBusy}
	onClose={() => (showImportModal = false)}
	onCardsAdded={(addedCards) => {
		cards = [...cards, ...addedCards];
		scheduleAutoPoll();
	}}
/>

<BulkActionModals
	selectedCount={selectedKeys.size}
	totalFilteredCount={sortedCards.length}
	{selectedCostSummary}
	bind:showBulkPriceCapModal
	bind:showBulkConditionModal
	bind:showBulkDeleteModal
	bind:bulkPriceCapInput
	bind:bulkConditionInput
	{canManualCheckStock}
	{isProcessingBulkAction}
	{bulkActionProgress}
	onCopySelected={() => copyDecklistToClipboard()}
	onExportCsvSelected={() => downloadCSV()}
	onSelectAllFiltered={selectAllFiltered}
	onClearSelection={clearSelection}
	onConfirmBulkPriceCap={handleBulkSetPriceCap}
	onConfirmBulkCondition={handleBulkSetCondition}
	onBulkStockCheck={handleBulkStockCheck}
	onConfirmBulkDelete={handleBulkDelete}
/>

<style>
	.seeking-list {
		margin: 1rem auto 2.5rem auto;
		max-width: 1540px;
		padding: 0 1rem;
		box-sizing: border-box;
		width: 100%;
		animation: fadeIn 0.5s ease-out;
	}

	.seeking-suspended-banner {
		margin: 1.25rem auto 0.5rem auto;
		width: calc(100% - 2rem);
		max-width: calc(1540px - 2rem);
		box-sizing: border-box;
		padding: 0.85rem 1.25rem;
		background: rgba(239, 68, 68, 0.12);
		border: 1px solid rgba(239, 68, 68, 0.35);
		border-radius: var(--radius-md);
		display: flex;
		align-items: center;
		gap: 0.85rem;
		color: var(--color-text-primary);
	}

	.seeking-suspended-banner i {
		font-size: 1.35rem;
		color: #ef4444;
		flex-shrink: 0;
	}

	.suspended-banner-content {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		font-size: 0.875rem;
	}

	.suspended-banner-content strong {
		color: #ef4444;
	}

	.suspended-banner-content span {
		color: var(--color-text-secondary);
	}

	.suspended-tag {
		color: #ef4444;
		font-weight: 700;
	}

	/* Workspace Toolbar */
	.workspace-toolbar {
		position: relative;
		z-index: 120;
		margin: 1rem auto 0.85rem auto;
		width: calc(100% - 2rem);
		max-width: calc(1540px - 2rem);
		box-sizing: border-box;
		padding: 0.6rem 0.9rem;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-sm);
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.toolbar-left {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
		flex: 1;
		min-width: 0;
	}

	.search-box {
		display: flex;
		align-items: center;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0 0.6rem;
		height: 34px;
		gap: 0.45rem;
		box-sizing: border-box;
		transition:
			border-color var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.search-box:focus-within {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.search-icon {
		font-size: 0.82rem;
		color: var(--color-text-muted);
		flex-shrink: 0;
	}

	.search-input {
		background: transparent;
		border: none;
		color: var(--color-text-primary);
		font-size: 0.84rem;
		outline: none;
		width: 150px;
		min-width: 0;
		transition: width var(--transition-normal);
	}

	.search-input:focus {
		width: 195px;
	}

	.clear-btn {
		background: transparent;
		border: none;
		color: var(--color-text-muted);
		cursor: pointer;
		padding: 0.2rem;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.8rem;
	}

	.clear-btn:hover {
		color: var(--color-text-primary);
	}

	.filter-group {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		flex-wrap: wrap;
	}

	.filter-pill {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		padding: 0 0.68rem;
		height: 34px;
		border-radius: var(--radius-sm);
		font-size: 0.8rem;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
		font-weight: 500;
	}

	.filter-pill:hover {
		border-color: var(--color-border-hover);
		color: var(--color-text-primary);
		background: var(--color-bg-hover);
	}

	.filter-pill.active {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.filter-pill.reset {
		background: transparent;
		border: 1px dashed var(--color-border);
		padding: 0 0.55rem;
	}

	.filter-pill.reset:hover {
		border-color: var(--color-error);
		color: var(--color-error);
		background: var(--color-error-bg);
	}

	.set-select {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		padding: 0 0.6rem;
		height: 34px;
		border-radius: var(--radius-sm);
		font-size: 0.8rem;
		cursor: pointer;
		outline: none;
		font-weight: 500;
		transition: border-color var(--transition-fast);
	}

	.set-select:focus {
		border-color: var(--color-primary);
	}

	.toolbar-right {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
		flex-shrink: 0;
	}

	.card-counter {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.8rem;
		color: var(--color-text-muted);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		padding: 0 0.68rem;
		height: 34px;
		border-radius: var(--radius-sm);
		font-weight: 500;
	}

	.card-counter strong {
		color: var(--color-text-primary);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}

	.view-buttons {
		display: flex;
		align-items: center;
		gap: 0.35rem;
	}

	.toolbar-import-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		height: 34px;
		padding: 0 0.72rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-primary);
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.toolbar-import-btn:hover:not(:disabled) {
		background: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.toolbar-import-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.toolbar-icon-btn {
		width: 34px;
		height: 34px;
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
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.toolbar-icon-btn:hover {
		border-color: var(--color-primary);
		color: var(--color-primary);
		background: var(--color-bg-hover);
	}

	.toolbar-icon-btn.active {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary);
		color: var(--color-primary);
	}

	.toolbar-icon-btn.copied {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
		color: var(--color-success);
	}

	.cost-summary-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		height: 34px;
		padding: 0 0.72rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-success-border);
		background: var(--color-success-bg);
		color: var(--color-text-primary);
		font-size: 0.8rem;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.cost-summary-badge i {
		color: var(--color-success);
	}

	.cost-summary-badge strong {
		color: var(--color-success);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-weight: 600;
	}

	.cost-summary-badge small {
		color: var(--color-text-secondary);
		font-size: 0.74rem;
		margin-left: 0.15rem;
	}

	.cost-summary-badge:hover,
	.cost-summary-badge.active {
		border-color: var(--color-success);
		background: var(--color-success-bg);
	}

	@media (max-width: 768px) {
		.seeking-list {
			margin: 0.75rem auto 2rem auto;
			padding: 0 0.75rem;
		}

		.seeking-suspended-banner,
		.workspace-toolbar,
		.stock-check-toast {
			width: calc(100% - 1.5rem);
			max-width: none;
		}

		.workspace-toolbar {
			flex-direction: column;
			align-items: stretch;
			gap: 0.65rem;
			padding: 0.75rem;
			margin: 0.85rem auto 0.75rem auto;
		}

		.toolbar-left {
			flex-direction: column;
			align-items: stretch;
			gap: 0.5rem;
			width: 100%;
		}

		.search-box {
			width: 100%;
		}

		.search-input,
		.search-input:focus {
			width: 100%;
			flex: 1;
		}

		.filter-group {
			display: flex;
			flex-wrap: wrap;
			gap: 0.4rem;
			width: 100%;
		}

		.filter-pill {
			flex: 1 1 auto;
			justify-content: center;
			padding: 0 0.6rem;
			font-size: 0.78rem;
			min-width: 0;
		}

		.set-select {
			flex: 1 1 110px;
			min-width: 0;
			max-width: 100%;
			font-size: 0.78rem;
		}

		.toolbar-right {
			display: flex;
			flex-wrap: wrap;
			justify-content: space-between;
			align-items: center;
			gap: 0.5rem;
			width: 100%;
		}

		.cost-summary-badge {
			flex: 1 1 100%;
			justify-content: center;
			box-sizing: border-box;
		}

		.card-counter {
			font-size: 0.78rem;
			padding: 0 0.65rem;
			height: 34px;
		}

		.view-buttons {
			margin-left: auto;
		}
	}

	.table-scroll-container {
		width: 100%;
		overflow-x: auto;
		overflow-y: clip;
		overflow: auto clip;
		-webkit-overflow-scrolling: touch;
		border-radius: var(--radius-md);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		box-shadow: var(--shadow-sm);
		margin-top: 0.85rem;
		position: relative;
	}

	table {
		width: 100%;
		min-width: 100%;
		border-collapse: separate;
		border-spacing: 0;
		background: transparent;
		border: none;
		margin-top: 0;
		box-shadow: none;
		table-layout: fixed;
	}

	.table-scroll-container.is-pinned {
		border-top-left-radius: 0;
		border-top-right-radius: 0;
	}

	table thead tr:first-child th:first-child {
		border-top-left-radius: 7px;
	}

	table thead tr:first-child th:last-child {
		border-top-right-radius: 7px;
	}

	.table-scroll-container.is-pinned table thead tr:first-child th:first-child,
	.table-scroll-container.is-pinned table thead tr:first-child th:last-child {
		border-top-left-radius: 0;
		border-top-right-radius: 0;
	}

	table tbody tr:last-child td:first-child {
		border-bottom-left-radius: 7px;
	}

	table tbody tr:last-child td:last-child {
		border-bottom-right-radius: 7px;
	}

	.col-card {
		width: 21%;
		min-width: 235px;
		text-align: left;
	}

	table.is-condensed .col-card {
		width: 44%;
	}

	.col-set {
		width: 46px;
		min-width: 44px;
		max-width: 50px;
		text-align: center;
		padding: 0.6rem 0.2rem;
	}

	.col-lang {
		width: 52px;
		min-width: 50px;
		max-width: 58px;
		text-align: center;
		padding: 0.6rem 0.2rem;
	}

	.col-finish {
		width: 76px;
		min-width: 72px;
		max-width: 82px;
		text-align: center;
		padding: 0.6rem 0.2rem;
	}

	.col-vendor {
		min-width: 94px;
		text-align: center;
		padding: 0.55rem 0.25rem;
	}

	.col-vendor.col-best-price {
		min-width: 170px;
		max-width: 250px;
	}

	.col-actions {
		width: 44px;
		min-width: 42px;
		max-width: 48px;
		text-align: center;
		padding: 0.6rem 0.2rem;
	}

	@media (min-width: 769px) {
		table {
			min-width: max(100%, var(--table-min-width, 0px));
		}

		thead th {
			position: sticky;
			top: var(--nav-height, 64px);
			z-index: 60;
			box-shadow: var(--shadow-sm);
		}

		th.th-vendor {
			font-size: 0.64rem;
			letter-spacing: 0.015em;
			padding: 0.55rem 0.15rem;
		}

		th.col-card {
			position: sticky;
			top: var(--nav-height, 64px);
			left: 0;
			z-index: 70;
			background: var(--color-bg-secondary);
		}

		th.col-card.active,
		th.col-card:hover {
			background-color: var(--color-bg-hover);
		}

		td.col-card {
			position: sticky;
			left: 0;
			z-index: 5;
			background: var(--color-bg-elevated);
		}

		tbody tr:hover td.col-card {
			background: var(--color-bg-hover);
		}

		tbody tr.selected td.col-card {
			background:
				linear-gradient(0deg, var(--color-primary-alpha), var(--color-primary-alpha)),
				var(--color-bg-elevated) !important;
		}

		th.col-card::after,
		td.col-card::after {
			content: '';
			position: absolute;
			top: 0;
			right: 0;
			bottom: 0;
			width: 1px;
			background: var(--color-border);
			pointer-events: none;
		}
	}

	th,
	td {
		padding: 0.6rem 0.4rem;
		text-align: center;
		border-bottom: 1px solid var(--color-border);
		transition: background-color var(--transition-fast);
	}

	th {
		background: var(--color-bg-secondary);
		font-family: var(--font-mono);
		font-weight: 600;
		color: var(--color-text-secondary);
		text-align: center;
		cursor: pointer;
		position: relative;
		user-select: none;
		white-space: nowrap;
		text-transform: uppercase;
		font-size: 0.7rem;
		letter-spacing: 0.06em;
	}

	th.non-sortable-th {
		cursor: default;
	}

	th.active {
		color: var(--color-primary);
		background-color: var(--color-bg-hover);
	}

	th:not([class*='disabled-column']):not(.non-sortable-th):hover {
		background-color: var(--color-bg-hover);
	}

	tbody tr:hover td {
		background-color: var(--color-bg-hover);
	}

	tbody tr {
		cursor: pointer;
	}

	tbody tr.selected td {
		background-color: var(--color-primary-alpha) !important;
	}

	tbody tr.selected {
		box-shadow: inset 3px 0 0 var(--color-primary);
	}

	.th-header-wrap {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.25rem;
	}

	.sort-icon {
		font-size: 0.72rem;
		color: var(--color-primary);
		display: inline-block;
		vertical-align: middle;
	}

	.actions-header {
		width: 44px;
	}

	.text-success {
		color: var(--color-success);
	}
	.text-error {
		color: var(--color-error);
	}
	.text-muted {
		color: var(--color-text-muted);
	}

	.loading,
	.error,
	.empty {
		text-align: center;
		padding: 2.5rem;
		color: var(--color-text-secondary);
		background: var(--color-bg-elevated);
		border-radius: var(--radius-md);
		border: 1px solid var(--color-border);
		box-shadow: var(--shadow-sm);
		margin: 2rem auto;
		max-width: 600px;
	}

	.empty-filter-state {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 3rem 1.5rem;
		text-align: center;
		background: var(--color-bg-elevated);
		border: 1px dashed var(--color-border-hover);
		border-radius: var(--radius-md);
		margin: 1.5rem auto;
		max-width: 640px;
		animation: fadeIn 0.25s ease-out;
	}

	.empty-filter-icon {
		font-size: 2.25rem;
		color: var(--color-text-muted);
		margin-bottom: 0.85rem;
	}

	.empty-filter-state h3 {
		font-size: 1.15rem;
		font-weight: 600;
		color: var(--color-text-primary);
		margin: 0 0 0.4rem 0;
	}

	.empty-filter-state p {
		font-size: 0.9rem;
		color: var(--color-text-secondary);
		margin: 0 0 1.25rem 0;
		max-width: 420px;
		line-height: 1.45;
	}

	.clear-filters-btn {
		background: var(--color-primary);
		color: white;
		border: none;
		padding: 0.55rem 1.25rem;
		border-radius: 8px;
		font-size: 0.875rem;
		font-weight: 500;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		transition:
			opacity var(--transition-fast),
			transform var(--transition-fast);
	}

	.clear-filters-btn:hover {
		opacity: 0.9;
		transform: translateY(-1px);
	}

	.error {
		color: var(--color-error);
		border-color: var(--color-error);
	}

	.vendor-link {
		text-decoration: none;
		color: inherit;
		display: inline-block;
	}

	tr.condensed .card-info {
		justify-content: center;
	}

	@media (max-width: 768px) {
		.table-scroll-container {
			background: transparent;
			border: none;
			box-shadow: none;
			overflow-x: visible;
			margin-top: 0.5rem;
			border-radius: 0;
			min-height: auto;
		}

		table {
			background: transparent;
			box-shadow: none;
			border: none;
			border-radius: 0;
			display: block;
			margin-top: 0.5rem;
			width: 100%;
			min-width: 0;
			table-layout: auto;
		}

		thead {
			display: none;
		}

		tbody {
			display: flex;
			flex-direction: column;
			gap: 0.85rem;
			width: 100%;
		}
	}

	.overlay-backdrop {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background-color: rgba(0, 0, 0, 0.85);
		z-index: 1100;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.75rem;
		box-sizing: border-box;
		cursor: zoom-out;
		animation: fadeIn 0.3s ease;
	}

	.lightbox-dialog {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		outline: none;
	}

	.lightbox-close-btn {
		position: absolute;
		top: -0.75rem;
		right: -0.75rem;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		border: 1px solid rgba(255, 255, 255, 0.25);
		background: rgba(15, 23, 42, 0.9);
		color: #ffffff;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		z-index: 1102;
		transition: background-color var(--transition-fast);
	}

	.lightbox-close-btn:hover {
		background: rgba(30, 41, 59, 1);
	}

	.enlarged-card {
		max-width: 90vw;
		max-height: 90vh;
		object-fit: contain;
		border-radius: 4.5% / 3.5%;
		box-shadow: 0 0 20px rgba(0, 0, 0, 0.5);
		z-index: 1101;
		cursor: default;
		animation: scaleIn 0.3s ease;
	}

	.card-thumbnail {
		cursor: zoom-in;
	}

	@keyframes scaleIn {
		from {
			transform: scale(0.9);
			opacity: 0;
		}
		to {
			transform: scale(1);
			opacity: 1;
		}
	}

	.th-vendor-wrap {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 0.12rem;
		line-height: 1.15;
	}

	.th-vendor-title {
		display: inline-flex;
		align-items: center;
		gap: 0.16rem;
	}

	.th-last-checked {
		display: inline-flex;
		align-items: center;
		gap: 0.22rem;
		font-size: 0.66rem;
		font-weight: 500;
		color: var(--color-text-secondary);
		opacity: 0.85;
		text-transform: none;
		letter-spacing: 0;
	}

	.stock-check-toast {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: calc(100% - 2rem);
		max-width: calc(1540px - 2rem);
		box-sizing: border-box;
		margin: 0 auto 0.85rem auto;
		padding: 0.65rem 1rem;
		border-radius: 10px;
		font-size: 0.86rem;
		font-weight: 500;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		box-shadow: var(--shadow-md);
	}

	.stock-check-toast.success {
		border-color: rgba(16, 185, 129, 0.45);
		background: rgba(16, 185, 129, 0.1);
		color: var(--color-text-primary);
	}

	.stock-check-toast.success > i {
		color: #10b981;
	}

	.stock-check-toast.warning {
		border-color: rgba(245, 158, 11, 0.45);
		background: rgba(245, 158, 11, 0.1);
		color: var(--color-text-primary);
	}

	.stock-check-toast.warning > i {
		color: #f59e0b;
	}

	.stock-check-toast.error {
		border-color: rgba(239, 68, 68, 0.45);
		background: rgba(239, 68, 68, 0.1);
		color: var(--color-text-primary);
	}

	.stock-check-toast.error > i {
		color: #ef4444;
	}

	.toast-dismiss-btn {
		margin-left: auto;
		background: transparent;
		border: none;
		color: var(--color-text-secondary);
		cursor: pointer;
		padding: 0.2rem 0.35rem;
		border-radius: 4px;
	}

	.toast-dismiss-btn:hover {
		color: var(--color-text-primary);
	}

	.list-load-trigger {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 1rem;
		padding: 1.1rem;
		color: var(--color-text-secondary);
		font-size: 0.85rem;
		border-top: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		border-bottom-left-radius: 11px;
		border-bottom-right-radius: 11px;
	}

	.load-status-text strong {
		color: var(--color-text-primary);
	}

	.load-all-btn {
		background: var(--color-bg-primary);
		border: 1px solid var(--color-border);
		color: var(--color-primary);
		padding: 0.35rem 0.75rem;
		border-radius: 6px;
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
		transition: all var(--transition-fast);
	}

	.load-all-btn:hover {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: white;
	}

	.scroll-top-btn {
		position: fixed;
		bottom: 1.5rem;
		right: 1.5rem;
		width: 42px;
		height: 42px;
		border-radius: 50%;
		background: var(--color-bg-elevated, #1e1e2d);
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1rem;
		box-shadow: var(--shadow-md);
		cursor: pointer;
		z-index: 850;
		transition: all var(--transition-fast);
		opacity: 0.85;
	}

	.scroll-top-btn:hover {
		opacity: 1;
		transform: translateY(-2px);
		border-color: var(--color-primary);
		color: var(--color-primary);
		box-shadow: var(--shadow-lg);
	}

	.scroll-top-btn.has-bulk-bar {
		bottom: 5.5rem;
	}

	@media (max-width: 768px) {
		.scroll-top-btn {
			bottom: calc(72px + env(safe-area-inset-bottom));
			right: 1rem;
		}
		.scroll-top-btn.has-bulk-bar {
			display: none;
		}
	}

	.under-cap-summary {
		color: #16a34a;
		font-weight: 700;
	}

	.toast-preview-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.25rem 0.6rem;
		border-radius: 6px;
		background: #5865f2;
		color: #fff;
		border: none;
		font-size: 0.78rem;
		font-weight: 600;
		cursor: pointer;
		white-space: nowrap;
	}

	.toast-preview-btn:hover {
		background: #4752c4;
	}

	@media (pointer: coarse), (max-width: 768px) {
		tbody tr {
			-webkit-touch-callout: none;
			user-select: none;
		}
	}
</style>
