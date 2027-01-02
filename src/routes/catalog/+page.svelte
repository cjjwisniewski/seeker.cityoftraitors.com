<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { onDestroy, onMount } from 'svelte';
	import { env as publicEnv } from '$env/dynamic/public';
	import Icon from '$lib/components/Icon.svelte';
	import CatalogTable from '$lib/components/catalog/CatalogTable.svelte';
	import CatalogToolbar from '$lib/components/catalog/CatalogToolbar.svelte';
	import CardLightboxModal from '$lib/components/seeking/CardLightboxModal.svelte';
	import HistoricalPriceModal from '$lib/components/seeking/HistoricalPriceModal.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';
	import ScrollToTop from '$lib/components/ui/ScrollToTop.svelte';
	import { auth } from '$lib/stores/auth';
	import { demoResetNonce } from '$lib/demo/demoConstants';
	import { fetchJsonWithAuth, fetchWithAuth } from '$lib/utils/api';
	import {
		CATALOG_LANGUAGE_ORDER,
		CatalogApiError,
		clearCatalogCache,
		getCatalogItemHistory,
		getCatalogLanguage,
		getCatalogManifest,
		isValidCatalogLanguage
	} from '$lib/utils/catalogApi';
	import {
		filterAndSortCatalogItems,
		getCatalogHistoricalBadge,
		getCatalogItemKey,
		getEffectiveLowestOffer,
		normalizeCatalogConditionFilter,
		type CatalogConditionFilter,
		type CatalogFinishFilter,
		type CatalogHistoricalPricing,
		type CatalogItem,
		type CatalogLanguageSummary,
		type CatalogManifest,
		type CatalogMarketplaceFilter,
		type CatalogSortKey
	} from '$lib/utils/catalogFilters';
	import { getLanguageName } from '$lib/utils/languageUtils';
	import { formatVendorDisplayName } from '$lib/utils/marketplaces';
	import { buildCatalogSeekPayload, resolveCatalogScryfallCard } from '$lib/utils/catalogSeek';

	const PAGE_STEP = 100;
	const getSeekingListUrl =
		publicEnv.PUBLIC_GET_SEEKING_LIST_FUNCTION_URL?.trim() ||
		'https://seeker.azure-api.net/seeker/getSeekingList';
	const addToSeekingUrl =
		publicEnv.PUBLIC_ADD_TO_SEEKING_FUNCTION_URL?.trim() ||
		'https://seeker.azure-api.net/seeker/addToSeeking';

	let manifest: CatalogManifest | null = null;
	let manifestLoading = true;
	let manifestError: string | null = null;
	let catalogNotReady = false;

	let selectedLang = 'ja';
	let langLoading = false;
	let langError: string | null = null;
	let langGeneratedAt: string | null = null;
	let rawItems: CatalogItem[] = [];
	let langNewCount = 0;

	let searchQuery = '';
	let debouncedSearchQuery = '';
	let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;
	$: {
		const nextQuery = searchQuery;
		if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
		if (!nextQuery) {
			debouncedSearchQuery = '';
		} else {
			searchDebounceTimer = setTimeout(() => {
				debouncedSearchQuery = nextQuery;
			}, 200);
		}
	}
	let marketplaceFilter: CatalogMarketplaceFilter = 'all';
	let finishFilter: CatalogFinishFilter = 'all';
	let conditionFilter: CatalogConditionFilter = 'ANY';
	let newOnly = false;
	let atLowOnly = false;
	let sortBy: CatalogSortKey = 'new_first';

	let showHistoryModal = false;
	let historyModalItem: CatalogItem | null = null;
	let historyModalData: CatalogHistoricalPricing | null = null;
	let historyModalLoading = false;
	let historyModalError: string | null = null;
	let historyLoadSeq = 0;

	let visibleCount = PAGE_STEP;
	let scrollY = 0;
	let sentinelEl: HTMLDivElement | null = null;
	let observer: IntersectionObserver | null = null;

	$: showBackToTop = scrollY > 400;

	let seekingKeys = new Set<string>();
	let loadedSeekingForToken: string | null = null;
	let addingKey: string | null = null;
	let feedback: { kind: 'success' | 'error'; message: string } | null = null;
	let feedbackTimer: ReturnType<typeof setTimeout> | null = null;
	let loadedCatalogForToken: string | null = null;
	let initializedConditionForSession: string | null = null;
	let showLoginPrompt = false;
	let lastDemoResetNonce = $demoResetNonce;

	$: if (browser && $auth.isDemo && $demoResetNonce !== lastDemoResetNonce) {
		lastDemoResetNonce = $demoResetNonce;
		loadedSeekingForToken = null;
		seekingKeys = new Set();
		clearCatalogCache();
		if (canAccessCatalog) {
			void loadManifestAndInitialLanguage();
		}
	}

	$: canAccessCatalog =
		$auth.isDemo ||
		($auth.isAuthenticated &&
			(['premium', 'legacy'].includes(String($auth.user?.membershipTier || '').toLowerCase()) ||
				Boolean($auth.user?.isAdmin)));

	$: if (browser && !$auth.isLoading) {
		const sessionKey = $auth.isDemo ? '__demo__' : $auth.token || '';
		const settingsReady = $auth.isDemo || $auth.user?.settings !== undefined;
		if (sessionKey && settingsReady && sessionKey !== initializedConditionForSession) {
			initializedConditionForSession = sessionKey;
			conditionFilter = normalizeCatalogConditionFilter($auth.user?.settings?.minCondition);
		} else if (!sessionKey && initializedConditionForSession !== null) {
			initializedConditionForSession = null;
			conditionFilter = 'ANY';
		}
	}

	$: if (browser && !$auth.isLoading) {
		const sessionKey = $auth.isDemo ? '__demo__' : $auth.token || '';
		if (canAccessCatalog && sessionKey && sessionKey !== loadedCatalogForToken) {
			loadedCatalogForToken = sessionKey;
			void loadManifestAndInitialLanguage();
		} else if (!canAccessCatalog && loadedCatalogForToken !== null) {
			loadedCatalogForToken = null;
			manifest = null;
			rawItems = [];
			clearCatalogCache();
		}
	}
	let enlargedCardImage: string | null = null;
	let failedImageKeys = new Set<string>();
	let loadSeq = 0;

	function markImageFailed(key: string) {
		if (failedImageKeys.has(key)) return;
		const next = new Set(failedImageKeys);
		next.add(key);
		failedImageKeys = next;
	}

	$: summaryByCode = new Map<string, CatalogLanguageSummary>(
		(manifest?.languages || []).map((entry) => [entry.code, entry])
	);
	$: totalNewLabel = manifest ? manifest.total_new_items.toLocaleString() : '0';
	$: updatedLabel = formatTimestamp(langGeneratedAt || manifest?.generated_at);
	$: availableSources = manifest?.sources?.length ? manifest.sources : ['cardkingdom', 'himarket'];
	$: sourcesLabel = availableSources.map((s) => formatVendorDisplayName(s)).join(' · ');
	$: langAtLowCount = (() => {
		let count = 0;
		const effOpts = { marketplace: marketplaceFilter, minCondition: conditionFilter };
		for (let i = 0; i < rawItems.length; i++) {
			const it = rawItems[i];
			if (!it.hist) continue;
			const eff = getEffectiveLowestOffer(it, effOpts);
			if (getCatalogHistoricalBadge(it, eff, conditionFilter)?.isAtLow) count++;
		}
		return count;
	})();
	$: filteredItems = filterAndSortCatalogItems(rawItems, {
		search: debouncedSearchQuery,
		marketplace: marketplaceFilter,
		finish: finishFilter,
		minCondition: conditionFilter,
		newOnly,
		atLowOnly,
		sort: sortBy
	});
	$: visibleItems = filteredItems.slice(0, visibleCount);
	$: hasMore = visibleCount < filteredItems.length;
	$: activeFilters =
		Boolean(searchQuery.trim()) ||
		marketplaceFilter !== 'all' ||
		finishFilter !== 'all' ||
		conditionFilter !== 'ANY' ||
		newOnly ||
		atLowOnly;

	// Reset visible window whenever filters or language change
	$: {
		void selectedLang;
		void searchQuery;
		void marketplaceFilter;
		void finishFilter;
		void conditionFilter;
		void newOnly;
		void atLowOnly;
		void sortBy;
		visibleCount = PAGE_STEP;
	}

	// Cross-reference user's seeking list when authenticated or in Demo Mode
	$: if (browser && $auth.isAuthenticated && !$auth.isLoading) {
		const key = $auth.isDemo ? '__demo__' : $auth.token || '';
		if (key && key !== loadedSeekingForToken) {
			loadedSeekingForToken = key;
			void loadSeekingKeys();
		}
	}

	$: if (browser && !$auth.isAuthenticated && !$auth.isLoading && loadedSeekingForToken !== null) {
		loadedSeekingForToken = null;
		seekingKeys = new Set();
	}

	function setFeedback(kind: 'success' | 'error', message: string) {
		feedback = { kind, message };
		if (feedbackTimer) clearTimeout(feedbackTimer);
		feedbackTimer = setTimeout(() => {
			feedback = null;
		}, 4500);
	}

	function formatTimestamp(iso: string | null | undefined): string {
		if (!iso) return '—';
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return '—';
		return d.toLocaleString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function clearFilters() {
		searchQuery = '';
		marketplaceFilter = 'all';
		finishFilter = 'all';
		conditionFilter = 'ANY';
		newOnly = false;
		atLowOnly = false;
	}

	async function openHistoryModal(item: CatalogItem) {
		const seq = ++historyLoadSeq;
		historyModalItem = item;
		historyModalData = null;
		historyModalError = null;
		historyModalLoading = true;
		showHistoryModal = true;
		try {
			const data = $auth.isDemo
				? (await import('$lib/demo/demoCatalog')).getDemoCatalogItemHistory(item)
				: await getCatalogItemHistory(item, $auth.token);
			if (seq !== historyLoadSeq) return;
			historyModalData = data;
		} catch (err) {
			if (seq !== historyLoadSeq) return;
			if (err instanceof CatalogApiError && err.status === 401 && !$auth.isDemo) {
				auth.clearAuthData();
				historyModalError = 'Your session has expired. Please sign in again.';
			} else {
				historyModalError =
					err instanceof Error ? err.message : 'Failed to load price history for this card.';
			}
		} finally {
			if (seq === historyLoadSeq) historyModalLoading = false;
		}
	}

	function closeHistoryModal() {
		historyLoadSeq++;
		showHistoryModal = false;
		historyModalItem = null;
		historyModalData = null;
		historyModalError = null;
		historyModalLoading = false;
	}

	function toggleColumnSort(column: 'name' | 'set' | 'offers' | 'price') {
		if (column === 'name') {
			sortBy = sortBy === 'name_asc' ? 'name_desc' : 'name_asc';
		} else if (column === 'set') {
			sortBy = sortBy === 'set_asc' ? 'set_desc' : 'set_asc';
		} else if (column === 'offers') {
			sortBy = sortBy === 'offers_desc' ? 'offers_asc' : 'offers_desc';
		} else {
			sortBy = sortBy === 'price_asc' ? 'price_desc' : 'price_asc';
		}
	}

	function loadMore() {
		visibleCount = Math.min(filteredItems.length, visibleCount + PAGE_STEP);
	}

	function setupObserver() {
		if (!browser || typeof IntersectionObserver === 'undefined') return;
		if (observer) observer.disconnect();
		observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((e) => e.isIntersecting) && hasMore) {
					loadMore();
				}
			},
			{ rootMargin: '240px' }
		);
		if (sentinelEl) observer.observe(sentinelEl);
	}

	$: if (observer && sentinelEl) {
		observer.disconnect();
		observer.observe(sentinelEl);
	}

	async function loadSeekingKeys() {
		try {
			const keys = new Set<string>();
			let cursor: string | null = null;
			for (let pageIdx = 0; pageIdx < 10; pageIdx++) {
				const sep = getSeekingListUrl.includes('?') ? '&' : '?';
				let url = `${getSeekingListUrl}${sep}pageSize=500`;
				if (cursor) url += `&cursor=${encodeURIComponent(cursor)}`;
				const res = await fetchWithAuth(url);
				if (!res || !res.ok) break;
				const data = await res.json();
				const list = Array.isArray(data?.cards) ? data.cards : [];
				for (const c of list) {
					if (c?.set_code && c?.language && c?.finish) {
						keys.add(
							getCatalogItemKey({
								set_code: c.set_code,
								collector_number: String(c.collector_number || 'N/A'),
								language: c.language,
								finish: c.finish
							})
						);
					}
				}
				cursor = data?.nextCursor || null;
				if (!cursor) break;
			}
			seekingKeys = keys;
		} catch {
			/* Cross-reference badges are non-blocking */
		}
	}

	async function loadLanguage(lang: string, forceRefresh = false) {
		const seq = ++loadSeq;
		selectedLang = lang;
		langLoading = true;
		langError = null;

		if (browser) {
			const nextUrl = new URL(window.location.href);
			nextUrl.searchParams.set('lang', lang);
			void goto(`${nextUrl.pathname}${nextUrl.search}`, {
				replaceState: true,
				noScroll: true,
				keepFocus: true
			});
		}

		try {
			const data = $auth.isDemo
				? (await import('$lib/demo/demoCatalog')).getDemoCatalogLanguage(lang)
				: await getCatalogLanguage(lang, forceRefresh, $auth.token);
			if (seq !== loadSeq) return;
			failedImageKeys = new Set();
			rawItems = Array.isArray(data?.items) ? data.items : [];
			langGeneratedAt = data?.generated_at || manifest?.generated_at || null;
			langNewCount = Number(data?.new_items || 0);
		} catch (err) {
			if (seq !== loadSeq) return;
			rawItems = [];
			langNewCount = 0;
			if (err instanceof CatalogApiError && err.status === 404) {
				langError = 'No catalog snapshot found for this language yet.';
			} else if (err instanceof CatalogApiError && err.status === 401 && !$auth.isDemo) {
				auth.clearAuthData();
				langError = 'Your session has expired. Please sign in again.';
			} else {
				langError = err instanceof Error ? err.message : 'Failed to load catalog listings.';
			}
		} finally {
			if (seq === loadSeq) langLoading = false;
		}
	}

	async function loadManifestAndInitialLanguage(forceRefresh = false) {
		manifestLoading = true;
		manifestError = null;
		catalogNotReady = false;
		try {
			const m = $auth.isDemo
				? (await import('$lib/demo/demoCatalog')).DEMO_CATALOG_MANIFEST
				: await getCatalogManifest(forceRefresh, $auth.token);
			manifest = m;
			const paramLang = browser ? $page.url.searchParams.get('lang') : null;
			let target =
				paramLang && isValidCatalogLanguage(paramLang)
					? paramLang.toLowerCase()
					: CATALOG_LANGUAGE_ORDER[0];
			if (!paramLang) {
				const firstWithItems = m.languages.find((l) => l.total_items > 0);
				if (firstWithItems) target = firstWithItems.code;
			}
			await loadLanguage(target, forceRefresh);
		} catch (err) {
			if (err instanceof CatalogApiError && err.status === 404) {
				catalogNotReady = true;
			} else if (err instanceof CatalogApiError && err.status === 401 && !$auth.isDemo) {
				auth.clearAuthData();
				manifestError = 'Your session has expired. Please sign in again.';
			} else {
				manifestError = err instanceof Error ? err.message : 'Failed to load catalog manifest.';
			}
		} finally {
			manifestLoading = false;
		}
	}

	async function handleSeek(item: CatalogItem) {
		if (!$auth.isAuthenticated) {
			showLoginPrompt = true;
			return;
		}
		const key = getCatalogItemKey(item);
		if (seekingKeys.has(key) || addingKey) return;

		addingKey = key;
		try {
			const sf = await resolveCatalogScryfallCard(item);
			const payload = buildCatalogSeekPayload(item, sf);

			const result = await fetchJsonWithAuth<{ message?: string; error?: string }>(
				addToSeekingUrl,
				{
					method: 'POST',
					body: payload
				}
			);
			if (!result) return;

			if (result.ok || result.status === 409) {
				const next = new Set(seekingKeys);
				next.add(key);
				seekingKeys = next;
				setFeedback(
					'success',
					result.status === 409
						? `${item.name} is already on your Seeking list.`
						: `Added ${item.name} (${item.language.toUpperCase()} · ${item.finish}) to Seeking.`
				);
			} else {
				const msg =
					result.data?.message ||
					result.data?.error ||
					`Could not add card (HTTP ${result.status}).`;
				setFeedback('error', String(msg));
			}
		} catch (err) {
			setFeedback('error', err instanceof Error ? err.message : 'Failed to add card to Seeking.');
		} finally {
			addingKey = null;
		}
	}

	function handleWindowKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			if (enlargedCardImage) {
				enlargedCardImage = null;
			} else if (showLoginPrompt) {
				showLoginPrompt = false;
			}
		}
	}

	function goToLogin() {
		auth.setIntendedPath(window.location.pathname + window.location.search);
		auth.login();
	}

	onMount(() => {
		setupObserver();
		const sessionKey = $auth.isDemo ? '__demo__' : $auth.token || '';
		if (canAccessCatalog && sessionKey && sessionKey !== loadedCatalogForToken) {
			loadedCatalogForToken = sessionKey;
			void loadManifestAndInitialLanguage();
		} else if (!canAccessCatalog) {
			manifestLoading = false;
		}
	});

	onDestroy(() => {
		observer?.disconnect();
		if (feedbackTimer) clearTimeout(feedbackTimer);
		if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
	});
</script>

<svelte:window bind:scrollY on:keydown={handleWindowKeydown} />

<svelte:head>
	<title>Listing Catalog — Seeker</title>
	<meta
		name="description"
		content="Browse daily in-stock non-English Magic: The Gathering singles across supported storefronts, and add cards directly to your Seeker seeking list."
	/>
</svelte:head>

<div class="catalog-page fade-in">
	<header class="catalog-header">
		<div class="header-main">
			<div class="header-title-row">
				<span class="header-icon" aria-hidden="true">
					<Icon name="tag" />
				</span>
				<h1>Listing Catalog</h1>
				<span class="meta-pill header-badge">BETA</span>
			</div>
		</div>
		<div class="header-stats">
			{#if manifest}
				<div class="stat-box">
					<span class="stat-label">Active Listings</span>
					<span class="stat-value tabular-nums">{manifest.total_items.toLocaleString()}</span>
				</div>
				<div class="stat-box">
					<span class="stat-label">New Today</span>
					<span class="stat-value tabular-nums accent">{totalNewLabel}</span>
				</div>
				<div class="stat-box stat-sources">
					<span class="stat-label">Sources</span>
					<span class="stat-value small">{sourcesLabel}</span>
				</div>
				<div class="stat-box stat-updated">
					<span class="stat-label">Updated</span>
					<span class="stat-value small">{updatedLabel}</span>
				</div>
			{/if}
		</div>
	</header>

	{#if feedback}
		<div
			class="alert-banner mini feedback-banner"
			class:success={feedback.kind === 'success'}
			class:error={feedback.kind === 'error'}
			role="status"
		>
			<Icon name={feedback.kind === 'success' ? 'check' : 'alert-circle'} />
			<span>{feedback.message}</span>
		</div>
	{/if}

	{#if !$auth.isAuthenticated}
		<div class="state-card">
			<Icon name="gem" />
			<h2>Premium feature</h2>
			<p>
				The daily non-English Listing Catalog is available to Premium members. Sign in with Discord
				to check your access.
			</p>
			<div class="prompt-actions">
				<button type="button" class="btn btn-primary" on:click={goToLogin}>
					<Icon name="log-in" />
					<span>Sign in with Discord</span>
				</button>
				<a href="/about" class="btn btn-secondary">View Membership Tiers</a>
			</div>
		</div>
	{:else if !canAccessCatalog}
		<div class="state-card">
			<Icon name="gem" />
			<h2>Premium required</h2>
			<p>
				The daily non-English Listing Catalog is included with Premium memberships. See membership
				details on the About page or return to your Seeking list.
			</p>
			<div class="prompt-actions">
				<a href="/about" class="btn btn-primary">View Membership Tiers</a>
				<a href="/seeking" class="btn btn-secondary">Back to Seeking</a>
			</div>
		</div>
	{:else if manifestLoading}
		<div class="state-card">
			<div class="loading-spinner small"></div>
			<p>Loading daily catalog index...</p>
		</div>
	{:else if catalogNotReady}
		<div class="state-card">
			<Icon name="clock" />
			<h2>Catalog snapshot pending</h2>
			<p>
				The first daily non-English snapshot hasn&rsquo;t been generated yet. Snapshots run
				automatically at 06:45 UTC after daily marketplace catalog syncs finish.
			</p>
		</div>
	{:else if manifestError}
		<div class="alert-banner error" role="alert">
			<Icon name="alert-circle" />
			<span>{manifestError}</span>
		</div>
	{:else}
		<CatalogToolbar
			bind:searchQuery
			{selectedLang}
			{summaryByCode}
			{availableSources}
			bind:marketplaceFilter
			bind:finishFilter
			bind:conditionFilter
			bind:newOnly
			{langNewCount}
			bind:atLowOnly
			{langAtLowCount}
			bind:sortBy
			{activeFilters}
			onSelectLanguage={(lang) => loadLanguage(lang)}
			onClearFilters={clearFilters}
		/>

		<div class="results-meta">
			<span class="tabular-nums">
				Showing <strong>{visibleItems.length.toLocaleString()}</strong> of
				<strong>{filteredItems.length.toLocaleString()}</strong>
				{getLanguageName(selectedLang)}
				{filteredItems.length === 1 ? 'listing' : 'listings'}
				{#if filteredItems.length !== rawItems.length}
					(filtered from {rawItems.length.toLocaleString()})
				{/if}
			</span>
			{#if availableSources.includes('hareruya') && (marketplaceFilter === 'all' || marketplaceFilter === 'hareruya')}
				<span
					class="hareruya-note"
					title="Hareruya catalog prices reflect base listing availability rather than per-condition stock breakdowns."
				>
					<Icon name="info" />
					<span>Hareruya: base listing prices</span>
				</span>
			{/if}
		</div>

		{#if langLoading}
			<div class="state-card">
				<div class="loading-spinner small"></div>
				<p>Loading {getLanguageName(selectedLang)} listings...</p>
			</div>
		{:else if langError}
			<div class="alert-banner error" role="alert">
				<Icon name="alert-circle" />
				<span>{langError}</span>
			</div>
		{:else if filteredItems.length === 0}
			<div class="state-card">
				<Icon name="filter" />
				<h2>No matching listings</h2>
				<p>
					{#if activeFilters}
						Try loosening your search or filter settings.
					{:else}
						No active in-stock {getLanguageName(selectedLang)} listings were found in today&rsquo;s catalog
						snapshot.
					{/if}
				</p>
				{#if activeFilters}
					<button type="button" class="btn btn-secondary btn-sm" on:click={clearFilters}
						>Clear filters</button
					>
				{/if}
			</div>
		{:else}
			<CatalogTable
				items={visibleItems}
				{sortBy}
				{marketplaceFilter}
				{conditionFilter}
				{seekingKeys}
				{addingKey}
				{failedImageKeys}
				onToggleColumnSort={toggleColumnSort}
				onPreviewImage={(uri) => (enlargedCardImage = uri)}
				onImageError={markImageFailed}
				onSeek={handleSeek}
				onOpenHistory={openHistoryModal}
			/>

			{#if hasMore}
				{@const rem = (filteredItems.length - visibleItems.length).toLocaleString()}
				<div class="load-more-wrap" bind:this={sentinelEl}>
					<button type="button" class="btn btn-secondary btn-sm" on:click={loadMore}
						>Load more ({rem} remaining)</button
					>
				</div>
			{/if}
		{/if}
	{/if}
</div>

<CardLightboxModal bind:enlargedCardImage />

<HistoricalPriceModal
	show={showHistoryModal}
	card={historyModalItem ? { ...historyModalItem, historical_pricing: historyModalData } : null}
	loading={historyModalLoading}
	error={historyModalError}
	showEditButton={false}
	actionLabel={historyModalItem && !seekingKeys.has(getCatalogItemKey(historyModalItem))
		? addingKey === getCatalogItemKey(historyModalItem)
			? 'Adding...'
			: 'Seek Card'
		: ''}
	actionDisabled={Boolean(addingKey)}
	onAction={() => {
		if (historyModalItem) void handleSeek(historyModalItem);
	}}
	onClose={closeHistoryModal}
/>

<ScrollToTop show={showBackToTop} />

<Modal
	open={showLoginPrompt}
	title="Sign in to track this card"
	maxWidth="440px"
	zIndex={1200}
	onClose={() => (showLoginPrompt = false)}
>
	<p class="prompt-body">
		Connect your Discord account to add cards from the daily catalog to your seeking list and
		receive stock and price-drop alerts.
	</p>
	<svelte:fragment slot="footer">
		<button type="button" class="btn btn-secondary" on:click={() => (showLoginPrompt = false)}
			>Cancel</button
		>
		<a
			href="/demo"
			data-sveltekit-preload-data="off"
			class="btn btn-secondary"
			on:click={() => (showLoginPrompt = false)}
		>
			<Icon name="flask" />
			<span>Open Demo</span>
		</a>
		<button type="button" class="btn btn-primary" on:click={goToLogin}>
			<Icon name="log-in" />
			<span>Sign in with Discord</span>
		</button>
	</svelte:fragment>
</Modal>

<style>
	.catalog-page {
		max-width: var(--container-workspace, 1540px);
		margin: 0 auto;
		padding: 1.5rem 1.25rem 2.5rem;
	}

	.catalog-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 1.25rem;
		flex-wrap: wrap;
		margin-bottom: 1.25rem;
	}

	.header-main {
		min-width: 260px;
		flex: 1;
	}

	.header-title-row {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
	}

	.header-icon {
		color: var(--color-primary);
		display: inline-flex;
		font-size: 1.35rem;
	}

	.catalog-header h1 {
		margin: 0;
		font-size: 1.5rem;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	.header-badge {
		color: var(--color-etherium);
		background: var(--color-etherium-bg);
		border-color: var(--color-etherium-border);
	}

	.header-stats {
		display: flex;
		align-items: stretch;
		gap: 0.6rem;
		flex-wrap: wrap;
	}

	.stat-box {
		display: flex;
		flex-direction: column;
		justify-content: flex-start;
		padding: 0.45rem 0.78rem;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		min-width: 100px;
	}

	.stat-label {
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
	}

	.stat-value {
		font-family: var(--font-mono);
		font-size: 1rem;
		font-weight: 700;
		color: var(--color-text-primary);
		margin-top: 0.1rem;
	}

	.stat-value.accent {
		color: var(--color-success);
	}

	.stat-value.small {
		font-size: 0.78rem;
		font-weight: 600;
	}

	.feedback-banner {
		margin-bottom: 1rem;
	}

	.results-meta {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
		margin-bottom: 0.65rem;
		font-size: 0.82rem;
		color: var(--color-text-secondary);
	}

	.hareruya-note {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		font-size: 0.76rem;
		color: var(--color-text-muted);
		cursor: help;
	}

	.state-card {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.65rem;
		text-align: center;
		padding: 2.5rem 1.25rem;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		color: var(--color-text-secondary);
	}

	.state-card h2 {
		margin: 0;
		font-size: 1.05rem;
		color: var(--color-text-primary);
	}

	.state-card p {
		margin: 0;
		max-width: 52ch;
		font-size: 0.88rem;
		line-height: 1.45;
	}

	.load-more-wrap {
		display: flex;
		justify-content: center;
		padding: 1.25rem 0 0.25rem;
	}

	.prompt-body {
		margin: 0;
		font-size: 0.88rem;
		line-height: 1.5;
		color: var(--color-text-secondary);
	}

	.prompt-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	@media (max-width: 768px) {
		.catalog-page {
			padding: 1rem 0.75rem 2rem;
		}

		.catalog-header {
			gap: 0.85rem;
			margin-bottom: 0.9rem;
		}

		.catalog-header h1 {
			font-size: 1.35rem;
		}

		.header-stats {
			width: 100%;
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0.5rem;
		}

		.stat-box {
			min-width: 0;
			padding: 0.5rem 0.72rem;
		}

		.stat-sources {
			grid-column: 1 / -1;
		}

		.stat-sources .stat-value.small {
			line-height: 1.4;
		}

		.stat-updated {
			grid-column: 1 / -1;
			flex-direction: row;
			justify-content: space-between;
			align-items: center;
			gap: 0.5rem;
		}

		.stat-updated .stat-value.small {
			margin-top: 0;
		}
	}
</style>
