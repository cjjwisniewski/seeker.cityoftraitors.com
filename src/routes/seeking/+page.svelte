<script>
	import { onMount, onDestroy } from 'svelte';
	import { page } from '$app/stores';
	import { auth } from '$lib/stores/auth';
	import { fetchJsonWithAuth, fetchWithAuth } from '$lib/utils/api';
	import { copyToClipboard } from '$lib/utils/clipboard';
	import { demoResetNonce } from '$lib/demo/demoConstants';
	import {
		PUBLIC_GET_SEEKING_LIST_FUNCTION_URL,
		PUBLIC_DELETE_FROM_SEEKING_FUNCTION_URL,
		PUBLIC_UPDATE_SEEKING_CARD_FUNCTION_URL
	} from '$env/static/public';
	import * as publicEnv from '$env/static/public';
	import {
		getCardKey,
		getCardCooldownRemainingSec,
		formatCooldownRemaining,
		getStockStatus,
		getLowestOffer,
		hasEnabledStock,
		getCardHistoricalBadgeInfo,
		formatCardAsDecklistLine,
		buildSeekingCsvString,
		parseDollarsToCents
	} from '$lib/utils/seekingUtils';
	import SuspendedBanner from '$lib/components/ui/SuspendedBanner.svelte';
	import HistoricalPriceModal from '$lib/components/seeking/HistoricalPriceModal.svelte';
	import EditCardModal from '$lib/components/seeking/EditCardModal.svelte';
	import DecklistImportModal from '$lib/components/seeking/DecklistImportModal.svelte';
	import BulkActionModals from '$lib/components/seeking/BulkActionModals.svelte';
	import EmptySeekingState from '$lib/components/seeking/EmptySeekingState.svelte';
	import SeekingCardRow from '$lib/components/seeking/SeekingCardRow.svelte';
	import SeekingToolbar from '$lib/components/seeking/SeekingToolbar.svelte';
	import SeekingTableHeader from '$lib/components/seeking/SeekingTableHeader.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import CardLightboxModal from '$lib/components/seeking/CardLightboxModal.svelte';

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
	let loadingMoreBatches = false;
	let seekingFetchSeq = 0;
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
	$: showCardmarket = isPremiumOrLegacy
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

		const parsedCap = parseDollarsToCents(bulkPriceCapInput);
		if (Number.isNaN(parsedCap)) {
			error = 'Price cap must be a valid non-negative number.';
			isProcessingBulkAction = false;
			return;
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
			if (activeMenuId) {
				activeMenuId = null;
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
							void import('$lib/demo/demoStore').then(({ hydrateDemoFromLiveSnapshot }) => {
								hydrateDemoFromLiveSnapshot().then((updated) => {
									if (updated) fetchSeekingList(true);
								});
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
				if (typeof document !== 'undefined' && document.hidden) return;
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
		seekingFetchSeq += 1;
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

	function buildSeekingListUrl(pageSize, cursor = null) {
		const sep = PUBLIC_GET_SEEKING_LIST_FUNCTION_URL.includes('?') ? '&' : '?';
		let url = `${PUBLIC_GET_SEEKING_LIST_FUNCTION_URL}${sep}pageSize=${pageSize}`;
		if (cursor) {
			url += `&cursor=${encodeURIComponent(cursor)}`;
		}
		return url;
	}

	async function fetchSeekingList(silent = false) {
		const seq = ++seekingFetchSeq;
		if (!silent) {
			loading = true;
		}
		loadingMoreBatches = false;
		error = null;

		try {
			const response = await fetchWithAuth(buildSeekingListUrl(150));

			if (seq !== seekingFetchSeq) return;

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
			if (seq !== seekingFetchSeq) return;

			const pendingKey = pendingDelete ? getCardKey(pendingDelete.card) : null;
			const firstPage = pendingKey
				? (data.cards || []).filter((c) => getCardKey(c) !== pendingKey)
				: data.cards || [];
			if (!silent) {
				cards = firstPage;
			}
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

			// Render first batch immediately, then fetch remaining pages in the background
			if (!silent) {
				loading = false;
			}

			let nextCursor = data.hasMore && data.nextCursor ? data.nextCursor : null;
			if (nextCursor) {
				loadingMoreBatches = !silent;
				const seenKeys = new Set(firstPage.map((c) => getCardKey(c)));
				let silentBuffer = silent ? [...firstPage] : null;
				let batchFailed = false;

				while (nextCursor && seq === seekingFetchSeq) {
					const batchRes = await fetchWithAuth(buildSeekingListUrl(200, nextCursor));
					if (seq !== seekingFetchSeq) break;
					if (!batchRes || !batchRes.ok) {
						batchFailed = true;
						break;
					}
					const batchData = await batchRes.json();
					if (seq !== seekingFetchSeq) break;

					const currentPendingKey = pendingDelete ? getCardKey(pendingDelete.card) : null;
					const incoming = (batchData.cards || []).filter((c) => {
						const k = getCardKey(c);
						if (k === currentPendingKey || seenKeys.has(k)) return false;
						seenKeys.add(k);
						return true;
					});

					if (incoming.length > 0) {
						if (silent && silentBuffer) {
							silentBuffer = [...silentBuffer, ...incoming];
						} else {
							// Merge into live `cards` by key so in-flight edits/deletes/adds are not clobbered
							const liveKeys = new Set(cards.map((c) => getCardKey(c)));
							const newOnly = incoming.filter((c) => !liveKeys.has(getCardKey(c)));
							if (newOnly.length > 0) {
								cards = [...cards, ...newOnly];
							}
						}
					}

					nextCursor = batchData.hasMore && batchData.nextCursor ? batchData.nextCursor : null;
				}
				if (seq === seekingFetchSeq) {
					if (silent && silentBuffer && !batchFailed) {
						const currentPendingKey = pendingDelete ? getCardKey(pendingDelete.card) : null;
						cards = currentPendingKey
							? silentBuffer.filter((c) => getCardKey(c) !== currentPendingKey)
							: silentBuffer;
					} else if (batchFailed && !silent) {
						error = 'Some cards could not be loaded. Refresh to try again.';
					}
					loadingMoreBatches = false;
				}
			} else if (silent) {
				cards = firstPage;
			}
		} catch (e) {
			if (seq !== seekingFetchSeq) return;
			if (!silent) {
				error = e.message;
			}
			console.error('Error fetching cards:', e);
		} finally {
			if (seq === seekingFetchSeq) {
				if (!silent) {
					loading = false;
				}
				loadingMoreBatches = false;
			}
		}
	}

	async function commitCardDelete(card, restoreIndex = -1, { keepalive = false } = {}) {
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
				showStockCheckFeedback('error', 'Authentication failed while attempting to delete card.');
				restoreDeletedCard(card, restoreIndex);
				return;
			}

			if (!response.ok) {
				const text = await response.text();
				throw new Error(`Failed to delete card (Status: ${response.status}): ${text}`);
			}
		} catch (e) {
			showStockCheckFeedback('error', `Delete failed: ${e.message}`);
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
		const success = await copyToClipboard(text);

		if (success) {
			isCopiedDecklist = true;
			if (copyDecklistTimer) clearTimeout(copyDecklistTimer);
			copyDecklistTimer = setTimeout(() => {
				isCopiedDecklist = false;
			}, 2500);

			showStockCheckFeedback(
				'success',
				`Copied ${targetCards.length} card${targetCards.length === 1 ? '' : 's'} to clipboard as decklist.`
			);
		} else {
			showStockCheckFeedback('error', 'Failed to copy decklist to clipboard.');
		}
	}

	async function handleQuickUpdateCard({ card, patch }) {
		if (!card || !patch) return;
		const cardKey = getCardKey(card);
		const prevCard = cards.find((c) => getCardKey(c) === cardKey);
		cards = cards.map((c) => (getCardKey(c) === cardKey ? { ...c, ...patch } : c));

		try {
			const result = await fetchJsonWithAuth(PUBLIC_UPDATE_SEEKING_CARD_FUNCTION_URL, {
				method: 'POST',
				body: {
					partitionKey: card.set_code,
					rowKey: `${card.collector_number}_${card.language}_${card.finish}`,
					...patch
				}
			});
			if (!result || !result.ok) {
				if (prevCard) {
					cards = cards.map((c) => (getCardKey(c) === cardKey ? prevCard : c));
				}
				showStockCheckFeedback('error', `Failed to update "${card.name}".`);
				return;
			}
			showStockCheckFeedback(
				'success',
				`Updated "${card.name}".`,
				$auth.isDemo && 'max_price_cap' in patch && patch.max_price_cap !== null
			);
		} catch (err) {
			if (prevCard) {
				cards = cards.map((c) => (getCardKey(c) === cardKey ? prevCard : c));
			}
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
	<SuspendedBanner
		variant="seeking"
		message="Your account has been suspended by an administrator. Stock checks are disabled and you cannot add new cards."
	/>
{/if}

<SeekingToolbar
	{isAuthenticated}
	{authLoading}
	{loading}
	isBanned={($auth.user?.membershipTier || '').toLowerCase() === 'banned'}
	bind:searchQuery
	bind:filterInStockOnly
	bind:filterFoilOnly
	bind:filterSetCode
	{availableSetCodes}
	{inStockSummary}
	totalCardsCount={cards.length}
	sortedCardsCount={sortedCards.length}
	selectedCount={selectedKeys.size}
	{isLegacy}
	{isPremium}
	{isCopiedDecklist}
	{isCondensed}
	on:added={(e) => {
		fetchSeekingList(true);
		scheduleAutoPoll();
		showStockCheckFeedback('success', `Added "${e.detail.cardName}" to your seeking list.`);
	}}
	on:resetFilters={resetFilters}
	on:openImport={openImportModal}
	on:copyDecklist={() => copyDecklistToClipboard()}
	on:downloadCsv={() => downloadCSV()}
	on:toggleCondensed={toggleCondensed}
/>

{#if stockCheckToast}
	<div class="stock-check-toast {stockCheckToast.type}" role="status">
		<Icon
			name={stockCheckToast.type === 'success'
				? 'check-circle'
				: stockCheckToast.type === 'warning'
					? 'clock'
					: 'alert-circle'}
			class="toast-status-icon"
		/>
		<span>{stockCheckToast.message}</span>
		{#if stockCheckToast.showUndoDeleteAction && pendingDelete}
			<button type="button" class="toast-preview-btn" on:click={undoPendingDelete}>
				<Icon name="rotate-ccw" />
				Undo
			</button>
		{/if}
		{#if $auth.isDemo && stockCheckToast.showDemoPreviewAction}
			<button
				type="button"
				class="toast-preview-btn"
				on:click={() => {
					void import('$lib/demo/demoStore').then(({ openDemoAlertPreviews }) => {
						openDemoAlertPreviews(null);
					});
					stockCheckToast = null;
				}}
			>
				<Icon name="discord" />
				Preview Alert
			</button>
		{/if}
		<button
			type="button"
			class="toast-dismiss-btn"
			aria-label="Dismiss notification"
			on:click={() => (stockCheckToast = null)}
		>
			<Icon name="x" />
		</button>
	</div>
{/if}

<CardLightboxModal bind:enlargedCardImage />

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
				<Icon name="filter-x" />
			</div>
			<h3>No matching cards found</h3>
			<p>No cards on your seeking list match your active search or filter settings.</p>
			<button type="button" class="clear-filters-btn" on:click={resetFilters}>
				<Icon name="rotate-ccw" /> Reset Filters
			</button>
		</div>
	</div>
{:else}
	<div class="seeking-list">
		{#if loadingMoreBatches}
			<div class="batch-loading-bar" role="status" aria-live="polite">
				<span class="loading-spinner small"></span>
				<span>Loading remaining cards ({cards.length} loaded)...</span>
			</div>
		{/if}
		<div
			class="table-scroll-container"
			class:is-condensed={isCondensed}
			class:is-pinned={isHeaderPinned}
			bind:this={tableContainerEl}
		>
			<table class:is-condensed={isCondensed} style="--table-min-width: {tableMinWidthPx}px;">
				<SeekingTableHeader
					{sortKey}
					{sortDirection}
					{sortBy}
					{isCondensed}
					{isHeaderPinned}
					{lastChecked}
					{nowTick}
					{showCardTrader}
					{showTCGPlayer}
					{showManapool}
					{showCardkingdom}
					{showCardmarket}
					{showEbay}
					{showHimarket}
					{showHareruya}
					{showRuten}
				/>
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
		<Icon name="arrow-up" />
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

	.batch-loading-bar {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.6rem;
		padding: 0.35rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		font-size: 0.8rem;
		font-weight: 500;
	}

	@media (max-width: 768px) {
		.seeking-list {
			margin: 0.75rem auto 2rem auto;
			padding: 0 0.75rem;
		}

		.stock-check-toast {
			width: calc(100% - 1.5rem);
			max-width: none;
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

	@media (min-width: 769px) {
		.table-scroll-container.is-condensed {
			max-width: 880px;
			margin-left: auto;
			margin-right: auto;
		}

		table {
			min-width: max(100%, var(--table-min-width, 0px));
		}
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
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border: 1px solid var(--color-primary-border);
		padding: 0.55rem 1.25rem;
		border-radius: var(--radius-sm);
		font-size: 0.875rem;
		font-weight: 600;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.clear-filters-btn:hover {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.error {
		color: var(--color-error);
		border-color: var(--color-error);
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

		tbody {
			display: flex;
			flex-direction: column;
			gap: 0.85rem;
			width: 100%;
		}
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
		border-radius: var(--radius-md);
		font-size: 0.86rem;
		font-weight: 500;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		box-shadow: var(--shadow-md);
	}

	.stock-check-toast.success {
		border-color: var(--color-success-border);
		background: var(--color-success-bg);
		color: var(--color-text-primary);
	}

	.stock-check-toast.success :global(.toast-status-icon) {
		color: var(--color-success);
	}

	.stock-check-toast.warning {
		border-color: var(--color-warning-border);
		background: var(--color-warning-bg);
		color: var(--color-text-primary);
	}

	.stock-check-toast.warning :global(.toast-status-icon) {
		color: var(--color-warning);
	}

	.stock-check-toast.error {
		border-color: var(--color-error-border);
		background: var(--color-error-bg);
		color: var(--color-text-primary);
	}

	.stock-check-toast.error :global(.toast-status-icon) {
		color: var(--color-error);
	}

	.toast-dismiss-btn {
		margin-left: auto;
		background: transparent;
		border: none;
		color: var(--color-text-secondary);
		cursor: pointer;
		padding: 0.2rem 0.35rem;
		border-radius: var(--radius-xs);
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
		border-bottom-left-radius: var(--radius-md);
		border-bottom-right-radius: var(--radius-md);
	}

	.load-status-text strong {
		color: var(--color-text-primary);
	}

	.load-all-btn {
		background: var(--color-bg-primary);
		border: 1px solid var(--color-border);
		color: var(--color-primary);
		padding: 0.35rem 0.75rem;
		border-radius: var(--radius-sm);
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
		transition: all var(--transition-fast);
	}

	.load-all-btn:hover {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.scroll-top-btn {
		position: fixed;
		bottom: 1.5rem;
		right: 1.5rem;
		width: 42px;
		height: 42px;
		border-radius: var(--radius-md);
		background: var(--color-bg-elevated);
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
		opacity: 0.9;
	}

	.scroll-top-btn:hover {
		opacity: 1;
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

	.toast-preview-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.25rem 0.6rem;
		border-radius: var(--radius-sm);
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border: 1px solid var(--color-primary-border);
		font-size: 0.78rem;
		font-weight: 600;
		cursor: pointer;
		white-space: nowrap;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.toast-preview-btn:hover {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	@media (pointer: coarse), (max-width: 768px) {
		tbody :global(tr) {
			-webkit-touch-callout: none;
			user-select: none;
		}
	}
</style>
