<script lang="ts">
	import { browser } from '$app/environment';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { onDestroy, onMount } from 'svelte';
	import { env as publicEnv } from '$env/dynamic/public';
	import Icon from '$lib/components/Icon.svelte';
	import CardLightboxModal from '$lib/components/seeking/CardLightboxModal.svelte';
	import { auth } from '$lib/stores/auth';
	import { DEMO_CATALOG_MANIFEST, getDemoCatalogLanguage } from '$lib/demo/demoCatalog';
	import { formatEurPrice, formatHkdPrice, formatJpyPrice } from '$lib/stores/exchangeRate';
	import { fetchJsonWithAuth, fetchWithAuth } from '$lib/utils/api';
	import {
		CATALOG_LANGUAGE_ORDER,
		CatalogApiError,
		clearCatalogCache,
		getCatalogLanguage,
		getCatalogManifest,
		isValidCatalogLanguage
	} from '$lib/utils/catalogApi';
	import {
		filterAndSortCatalogItems,
		formatCatalogUsd,
		getCatalogItemKey,
		getCatalogLightboxUri,
		getCatalogThumbUri,
		getEffectiveLowestOffer,
		getFilteredOfferEntries,
		normalizeCatalogConditionFilter,
		type CatalogConditionFilter,
		type CatalogFinishFilter,
		type CatalogItem,
		type CatalogLanguageSummary,
		type CatalogManifest,
		type CatalogMarketplaceFilter,
		type CatalogOffer,
		type CatalogSortKey
	} from '$lib/utils/catalogFilters';
	import { getLanguageName } from '$lib/utils/languageUtils';
	import { formatVendorDisplayName } from '$lib/utils/marketplaces';
	import { getCardImageUri } from '$lib/utils/scryfallUtils';
	import { getSetIconUrl, handleSetIconError } from '$lib/utils/setIcons';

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
	let sortBy: CatalogSortKey = 'new_first';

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

	function filteredOffers(item: CatalogItem): Array<[string, CatalogOffer]> {
		return getFilteredOfferEntries(item, {
			marketplace: marketplaceFilter,
			minCondition: conditionFilter
		});
	}

	function formatOfferSub(offer: CatalogOffer): string {
		const parts: string[] = [];
		if (offer.price_hkd) parts.push(formatHkdPrice(offer.price_hkd));
		else if (offer.price_jpy) parts.push(formatJpyPrice(offer.price_jpy));
		else if (offer.price_eur) parts.push(formatEurPrice(offer.price_eur));
		if (offer.qty && offer.qty > 0) parts.push(`Qty ${offer.qty}`);
		if (offer.preorder) parts.push('Preorder');
		return parts.join(' · ');
	}
	$: selectedSnapshotSize = formatBytes(summaryByCode.get(selectedLang)?.bytes_gz);
	$: filteredItems = filterAndSortCatalogItems(rawItems, {
		search: debouncedSearchQuery,
		marketplace: marketplaceFilter,
		finish: finishFilter,
		minCondition: conditionFilter,
		newOnly,
		sort: sortBy
	});
	$: visibleItems = filteredItems.slice(0, visibleCount);
	$: hasMore = visibleCount < filteredItems.length;
	$: activeFilters =
		Boolean(searchQuery.trim()) ||
		marketplaceFilter !== 'all' ||
		finishFilter !== 'all' ||
		conditionFilter !== 'ANY' ||
		newOnly;

	// Reset visible window whenever filters or language change
	$: {
		void selectedLang;
		void searchQuery;
		void marketplaceFilter;
		void finishFilter;
		void conditionFilter;
		void newOnly;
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

	function safeHttpsUrl(url: string | null | undefined): string | null {
		if (!url) return null;
		const trimmed = String(url).trim();
		return trimmed.startsWith('https://') ? trimmed : null;
	}

	function conditionClass(cond: string | undefined): string {
		const c = String(cond || '').toLowerCase();
		if (c === 'nm' || c === 'm') return 'cond-nm';
		if (c === 'sp' || c === 'lp' || c === 'ex') return 'cond-sp';
		if (c === 'mp' || c === 'vg') return 'cond-mp';
		if (c === 'hp' || c === 'g' || c === 'po' || c === 'dmg') return 'cond-hp';
		return '';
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

	function formatBytes(bytes: number | undefined): string {
		if (!bytes || bytes <= 0) return '';
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
		return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
	}

	function clearFilters() {
		searchQuery = '';
		marketplaceFilter = 'all';
		finishFilter = 'all';
		conditionFilter = 'ANY';
		newOnly = false;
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

	function columnAriaSort(
		column: 'name' | 'set' | 'offers' | 'price',
		active: CatalogSortKey
	): 'ascending' | 'descending' | 'none' {
		if (column === 'name') {
			if (active === 'name_asc') return 'ascending';
			if (active === 'name_desc') return 'descending';
		} else if (column === 'set') {
			if (active === 'set_asc') return 'ascending';
			if (active === 'set_desc') return 'descending';
		} else if (column === 'offers') {
			if (active === 'offers_asc') return 'ascending';
			if (active === 'offers_desc') return 'descending';
		} else {
			if (active === 'price_asc') return 'ascending';
			if (active === 'price_desc') return 'descending';
		}
		return 'none';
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
				? getDemoCatalogLanguage(lang)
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
				? DEMO_CATALOG_MANIFEST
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

	async function resolveScryfallCard(item: CatalogItem) {
		const qSet = encodeURIComponent(item.set_code.toLowerCase());
		const qCn = encodeURIComponent(item.collector_number);
		const qLang = encodeURIComponent(item.language.toLowerCase());

		let res = await fetch(`https://api.scryfall.com/cards/${qSet}/${qCn}/${qLang}`);
		if (!res.ok) {
			res = await fetch(`https://api.scryfall.com/cards/${qSet}/${qCn}`);
		}
		if (!res.ok && item.scryfall_id) {
			res = await fetch(`https://api.scryfall.com/cards/${encodeURIComponent(item.scryfall_id)}`);
		}
		if (!res.ok) {
			throw new Error(`Could not resolve ${item.name} from Scryfall.`);
		}
		return await res.json();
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
			const sf = await resolveScryfallCard(item);
			const imageUri = getCardImageUri(sf) || item.image_uri || '';
			if (!imageUri.startsWith('https://cards.scryfall.io/')) {
				throw new Error('Could not find a valid Scryfall card image for this printing.');
			}
			const tcgplayerId =
				item.finish === 'etched'
					? (sf.tcgplayer_etched_id ?? null)
					: (sf.tcgplayer_id ?? null);
			const payload = {
				id: String(sf.id || item.scryfall_id || '').toLowerCase(),
				name: String(sf.name || item.name),
				set_code: String(sf.set || item.set_code).toLowerCase(),
				set_name: String(sf.set_name || item.edition || item.set_code.toUpperCase()),
				collector_number: String(sf.collector_number || item.collector_number),
				language: item.language.toLowerCase(),
				finish: item.finish.toLowerCase(),
				oracle_id: String(
					sf.oracle_id || sf.card_faces?.[0]?.oracle_id || item.oracle_id || ''
				).toLowerCase(),
				tcgplayer_id: tcgplayerId,
				cardmarket_id: sf.cardmarket_id ?? null,
				image_uri: imageUri,
				min_condition: null,
				max_price_cap: null,
				timestamp: new Date().toISOString()
			};

			const result = await fetchJsonWithAuth(addToSeekingUrl, {
				method: 'POST',
				body: payload
			});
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
		content="Browse daily in-stock non-English Magic: The Gathering singles across supported marketplaces, and add cards directly to your Seeker watchlist."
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
			<h2>Premium &amp; Legacy feature</h2>
			<p>
				The daily non-English Listing Catalog is available to Premium and Legacy members. Sign in
				with Discord to check your access.
			</p>
			<div class="prompt-actions">
				<button type="button" class="btn btn-primary" on:click={goToLogin}>
					<Icon name="log-in" />
					<span>Login with Discord</span>
				</button>
				<a href="/about" class="btn btn-secondary">View Membership Tiers</a>
			</div>
		</div>
	{:else if !canAccessCatalog}
		<div class="state-card">
			<Icon name="gem" />
			<h2>Premium &amp; Legacy required</h2>
			<p>
				The daily non-English Listing Catalog is included with Premium and Legacy memberships. See
				membership details on the About page or return to your Seeking list.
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
		<section class="catalog-toolbar" aria-label="Catalog filters and sort">
			<div class="search-wrap">
				<Icon name="search" class="search-icon" />
				<input
					type="search"
					bind:value={searchQuery}
					placeholder="Search card name, set code, or #..."
					aria-label="Search catalog listings"
					class="search-input"
				/>
				{#if searchQuery}
					<button
						type="button"
						class="clear-search-btn"
						aria-label="Clear search"
						on:click={() => (searchQuery = '')}
					>
						<Icon name="x" />
					</button>
				{/if}
			</div>

			<div class="toolbar-controls">
				<div class="select-wrapper lang-select-wrapper">
					<span class="custom-select lang-select-display" aria-hidden="true">
						{getLanguageName(selectedLang)}
					</span>
					<select
						class="custom-select lang-select-native"
						aria-label="Filter by language"
						value={selectedLang}
						on:change={(e) => loadLanguage(e.currentTarget.value)}
					>
						{#each CATALOG_LANGUAGE_ORDER as code (code)}
							{@const count = summaryByCode.get(code)?.total_items ?? 0}
							<option value={code}>
								{getLanguageName(code)} ({count.toLocaleString()})
							</option>
						{/each}
					</select>
					<Icon name="chevron-down" class="select-chevron" />
				</div>

				<div class="select-wrapper">
					<select
						class="custom-select"
						aria-label="Filter by marketplace"
						bind:value={marketplaceFilter}
					>
						<option value="all">All Stores</option>
						{#each availableSources as src (src)}
							<option value={src}>{formatVendorDisplayName(src)}</option>
						{/each}
					</select>
					<Icon name="chevron-down" class="select-chevron" />
				</div>

				<div class="select-wrapper">
					<select class="custom-select" aria-label="Filter by finish" bind:value={finishFilter}>
						<option value="all">All Finishes</option>
						<option value="nonfoil">Nonfoil</option>
						<option value="foil">Foil</option>
						<option value="etched">Etched</option>
					</select>
					<Icon name="chevron-down" class="select-chevron" />
				</div>

				<div class="select-wrapper">
					<select
						class="custom-select"
						aria-label="Filter by minimum condition"
						bind:value={conditionFilter}
					>
						<option value="ANY">Any Condition</option>
						<option value="NM">NM Only</option>
						<option value="SP">SP+ or Better</option>
						<option value="MP">MP+ or Better</option>
						<option value="HP">HP+ or Better</option>
					</select>
					<Icon name="chevron-down" class="select-chevron" />
				</div>

				<button
					type="button"
					class="filter-toggle"
					class:active={newOnly}
					aria-pressed={newOnly}
					on:click={() => (newOnly = !newOnly)}
				>
					<Icon name="sparkles" />
					<span>New today</span>
					<span class="toggle-count tabular-nums">{langNewCount.toLocaleString()}</span>
				</button>

				<div class="select-wrapper sort-wrapper">
					<select class="custom-select" aria-label="Sort catalog listings" bind:value={sortBy}>
						<option value="new_first">Sort: New First</option>
						<option value="price_asc">Price: Low to High</option>
						<option value="price_desc">Price: High to Low</option>
						<option value="name_asc">Name: A to Z</option>
						<option value="name_desc">Name: Z to A</option>
						<option value="set_asc">Set &amp; Number (Asc)</option>
						<option value="set_desc">Set &amp; Number (Desc)</option>
						<option value="offers_desc">Most Store Offers</option>
						<option value="offers_asc">Fewest Store Offers</option>
					</select>
					<Icon name="chevron-down" class="select-chevron" />
				</div>

				{#if activeFilters}
					<button
						type="button"
						class="btn btn-secondary btn-sm toolbar-reset-btn"
						on:click={clearFilters}
					>
						<Icon name="filter-x" />
						<span>Reset</span>
					</button>
				{/if}
			</div>
		</section>

		<div class="results-meta">
			{#if availableSources.includes('hareruya') && (marketplaceFilter === 'all' || marketplaceFilter === 'hareruya')}
				<span class="hareruya-caveat" role="note">
					Note: Hareruya catalog prices reflect base listing availability rather than per-condition
					stock breakdowns.
				</span>
			{/if}
			<span class="tabular-nums">
				Showing <strong>{visibleItems.length.toLocaleString()}</strong> of
				<strong>{filteredItems.length.toLocaleString()}</strong>
				{getLanguageName(selectedLang)}
				{filteredItems.length === 1 ? 'listing' : 'listings'}
				{#if filteredItems.length !== rawItems.length}
					(filtered from {rawItems.length.toLocaleString()})
				{/if}
			</span>
			{#if selectedSnapshotSize}
				<span class="snapshot-size tabular-nums">Snapshot: {selectedSnapshotSize} gz</span>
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
			<div class="catalog-table-wrap">
				<table class="catalog-table">
					<thead>
						<tr>
							<th class="col-card" aria-sort={columnAriaSort('name', sortBy)}>
								<button
									type="button"
									class="sort-th-btn"
									class:active={sortBy === 'name_asc' || sortBy === 'name_desc'}
									on:click={() => toggleColumnSort('name')}
								>
									<span>Card</span>
									<Icon name={sortBy === 'name_desc' ? 'chevron-down' : 'chevron-up'} />
								</button>
							</th>
							<th class="col-set" aria-sort={columnAriaSort('set', sortBy)}>
								<button
									type="button"
									class="sort-th-btn"
									class:active={sortBy === 'set_asc' || sortBy === 'set_desc'}
									on:click={() => toggleColumnSort('set')}
								>
									<span>Set / Print</span>
									<Icon name={sortBy === 'set_desc' ? 'chevron-down' : 'chevron-up'} />
								</button>
							</th>
							<th class="col-offer" aria-sort={columnAriaSort('offers', sortBy)}>
								<button
									type="button"
									class="sort-th-btn"
									class:active={sortBy === 'offers_asc' || sortBy === 'offers_desc'}
									on:click={() => toggleColumnSort('offers')}
								>
									<span>Store Offers</span>
									<Icon name={sortBy === 'offers_asc' ? 'chevron-up' : 'chevron-down'} />
								</button>
							</th>
							<th class="col-low" aria-sort={columnAriaSort('price', sortBy)}>
								<button
									type="button"
									class="sort-th-btn"
									class:active={sortBy === 'price_asc' || sortBy === 'price_desc'}
									on:click={() => toggleColumnSort('price')}
								>
									<span>Lowest</span>
									<Icon name={sortBy === 'price_desc' ? 'chevron-down' : 'chevron-up'} />
								</button>
							</th>
							<th class="col-action"><span class="sr-only">Action</span></th>
						</tr>
					</thead>
					<tbody>
						{#each visibleItems as item (getCatalogItemKey(item))}
							{@const key = getCatalogItemKey(item)}
							{@const isSeeking = seekingKeys.has(key)}
							{@const isAdding = addingKey === key}
							{@const offerEntries = filteredOffers(item)}
							{@const effLow = getEffectiveLowestOffer(item, {
								marketplace: marketplaceFilter,
								minCondition: conditionFilter
							})}
							{@const setLabel = `${item.set_code.toUpperCase()} #${item.collector_number}`}
							{@const lowLabel = formatCatalogUsd(effLow.price_cents)}
							{@const bestCondCls = conditionClass(effLow.condition)}
							{@const thumbUri = failedImageKeys.has(key) ? null : getCatalogThumbUri(item)}
							{@const lightboxUri = getCatalogLightboxUri(item)}
							<tr>
								<td class="col-card">
									<div class="card-cell">
										{#if thumbUri}
											<button
												type="button"
												class="thumb-btn"
												aria-label={`Preview ${item.name}`}
												on:click={() => (enlargedCardImage = lightboxUri || thumbUri)}
											>
												<img
													src={thumbUri}
													alt={item.name}
													class="card-thumb"
													loading="lazy"
													decoding="async"
													on:error={() => markImageFailed(key)}
												/>
											</button>
										{:else}
											<div class="card-thumb-placeholder" aria-hidden="true">
												<Icon name="layers" />
											</div>
										{/if}
										<div class="card-info">
											<div class="card-name-row">
												<span class="card-name">{item.name}</span>
												{#if item.is_new}
													<span class="new-pill">NEW</span>
												{/if}
											</div>
											<div class="card-badges">
												<span class="meta-pill">{item.language.toUpperCase()}</span>
												<span
													class="foil-pill"
													class:nonfoil={item.finish === 'nonfoil'}
													class:etched={item.finish === 'etched'}
												>
													{item.finish}
												</span>
											</div>
										</div>
									</div>
								</td>
								<td class="col-set">
									<div class="set-cell">
										<img
											src={getSetIconUrl(item.set_code)}
											alt=""
											class="set-icon"
											loading="lazy"
											decoding="async"
											on:error={handleSetIconError}
										/>
										<div class="set-text">
											<span class="set-code">{setLabel}</span>
											<span class="set-edition">{item.edition}</span>
										</div>
									</div>
								</td>
								<td class="col-offer">
									{#if offerEntries.length > 0}
										<div class="offer-stack">
											{#each offerEntries as [mp, offer] (mp)}
												{@const offerUrl = safeHttpsUrl(offer.url)}
												{@const offerCondCls = conditionClass(offer.condition)}
												{@const offerPrice = formatCatalogUsd(offer.price_cents)}
												{@const offerSub = formatOfferSub(offer)}
												<div class="offer-cell">
													<div class="offer-price-row">
														<span class="offer-vendor">{formatVendorDisplayName(mp)}</span>
														{#if offerUrl}
															<a
																href={offerUrl}
																target="_blank"
																rel="noopener noreferrer"
																class="offer-link tabular-nums">{offerPrice}</a
															>
														{:else}
															<span class="tabular-nums">{offerPrice}</span>
														{/if}
														<span class="condition-bubble {offerCondCls}">{offer.condition}</span>
													</div>
													{#if offerSub}
														<span class="offer-sub tabular-nums">{offerSub}</span>
													{/if}
												</div>
											{/each}
										</div>
									{:else}
										<span class="muted-dash">—</span>
									{/if}
								</td>
								<td class="col-low">
									<div class="offer-price-row">
										<strong class="tabular-nums">{lowLabel}</strong>
										<span class="condition-bubble {bestCondCls}">{effLow.condition}</span>
									</div>
								</td>
								<td class="col-action">
									{#if isSeeking}
										<span
											class="seeking-badge"
											title="Already on your Seeking list"
											aria-label={`Seeking ${item.name}`}
										>
											<Icon name="check" />
										</span>
									{:else}
										<button
											type="button"
											class="seek-btn"
											title={`Add ${item.name} to Seeking`}
											aria-label={isAdding ? `Adding ${item.name}` : `Seek ${item.name}`}
											disabled={isAdding || (addingKey !== null && !isAdding)}
											on:click={() => handleSeek(item)}
										>
											<Icon name={isAdding ? 'loader' : 'plus'} />
										</button>
									{/if}
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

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

{#if showBackToTop}
	<button
		type="button"
		class="scroll-top-btn"
		on:click={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
		title="Scroll to top"
		aria-label="Scroll to top"
	>
		<Icon name="arrow-up" />
	</button>
{/if}

{#if showLoginPrompt}
	<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
	<div class="prompt-backdrop" on:click={() => (showLoginPrompt = false)}>
		<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-noninteractive-element-interactions -->
		<div
			class="prompt-card"
			role="dialog"
			aria-modal="true"
			aria-label="Sign in to track cards"
			tabindex="-1"
			on:click|stopPropagation
		>
			<h2>Sign in to track this card</h2>
			<p>
				Connect your Discord account to add cards from the daily catalog to your Seeking list and
				receive stock and price-drop alerts.
			</p>
			<div class="prompt-actions">
				<button type="button" class="btn btn-primary" on:click={goToLogin}>
					<Icon name="log-in" />
					<span>Login with Discord</span>
				</button>
				<a
					href="/demo"
					data-sveltekit-preload-data="off"
					class="btn btn-secondary"
					on:click={() => (showLoginPrompt = false)}
				>
					<Icon name="flask" />
					<span>Try Demo Mode</span>
				</a>
				<button type="button" class="btn btn-secondary" on:click={() => (showLoginPrompt = false)}
					>Cancel</button
				>
			</div>
		</div>
	</div>
{/if}

<style>
	.catalog-page {
		max-width: 1460px;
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
		font-size: 0.64rem;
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

	.catalog-toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.65rem;
		padding: 0.85rem;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		margin-bottom: 0.85rem;
	}

	.search-wrap {
		position: relative;
		flex: 1 1 240px;
		display: flex;
		align-items: center;
	}

	.search-wrap :global(.search-icon) {
		position: absolute;
		left: 0.72rem;
		color: var(--color-text-muted);
		pointer-events: none;
	}

	.search-input {
		width: 100%;
		height: 36px;
		padding: 0 2.1rem 0 2.2rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-bg-primary);
		color: var(--color-text-primary);
		font-size: 0.88rem;
	}

	.search-input:focus {
		outline: none;
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.clear-search-btn {
		position: absolute;
		right: 0.45rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 24px;
		height: 24px;
		border: none;
		border-radius: var(--radius-xs);
		background: transparent;
		color: var(--color-text-muted);
		cursor: pointer;
	}

	.clear-search-btn:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.toolbar-controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.lang-select-display {
		display: inline-flex;
		align-items: center;
		width: 100%;
		box-sizing: border-box;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.lang-select-native {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		cursor: pointer;
		z-index: 1;
	}

	.lang-select-native option {
		background-color: var(--color-bg-elevated);
		color: var(--color-text-primary);
	}

	.lang-select-wrapper:hover .lang-select-display {
		border-color: var(--color-border-hover);
	}

	.lang-select-wrapper:focus-within .lang-select-display {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.filter-toggle {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		height: 36px;
		padding: 0 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-bg-elevated);
		color: var(--color-text-secondary);
		font-size: 0.84rem;
		font-weight: 500;
		cursor: pointer;
	}

	.filter-toggle:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.filter-toggle.active {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
		color: var(--color-success);
		font-weight: 600;
	}

	.toggle-count {
		font-family: var(--font-mono);
		font-size: 0.7rem;
		padding: 0.05rem 0.32rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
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

	.snapshot-size {
		font-family: var(--font-mono);
		font-size: 0.74rem;
		color: var(--color-text-muted);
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

	.catalog-table-wrap {
		overflow-x: auto;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
	}

	.catalog-table {
		width: 100%;
		border-collapse: collapse;
		min-width: 760px;
	}

	.catalog-table th {
		text-align: left;
		padding: 0.65rem 0.85rem;
		font-family: var(--font-mono);
		font-size: 0.68rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-text-muted);
		background: var(--color-bg-secondary);
		border-bottom: 1px solid var(--color-border);
		white-space: nowrap;
	}

	.sort-th-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.28rem;
		padding: 0;
		margin: 0;
		border: none;
		background: none;
		font: inherit;
		letter-spacing: inherit;
		text-transform: inherit;
		color: inherit;
		cursor: pointer;
		transition: color var(--transition-fast);
	}

	.sort-th-btn:hover,
	.sort-th-btn.active {
		color: var(--color-text-primary);
	}

	.sort-th-btn :global(.cot-icon) {
		width: 13px;
		height: 13px;
		opacity: 0.25;
	}

	.sort-th-btn:hover :global(.cot-icon) {
		opacity: 0.65;
	}

	.sort-th-btn.active :global(.cot-icon) {
		opacity: 1;
	}

	.catalog-table td {
		padding: 0.62rem 0.85rem;
		border-bottom: 1px solid var(--color-border-light);
		vertical-align: middle;
		font-size: 0.88rem;
	}

	.catalog-table tbody tr:last-child td {
		border-bottom: none;
	}

	.catalog-table tbody tr:hover {
		background: var(--color-bg-hover);
	}

	.card-cell {
		display: flex;
		align-items: center;
		gap: 0.7rem;
	}

	.thumb-btn {
		padding: 0;
		border: none;
		background: none;
		cursor: zoom-in;
		border-radius: var(--radius-xs);
		flex-shrink: 0;
		display: inline-flex;
	}

	.card-thumb,
	.card-thumb-placeholder {
		width: 38px;
		height: 53px;
		border-radius: var(--radius-xs);
		object-fit: cover;
		flex-shrink: 0;
		border: 1px solid var(--color-border);
	}

	.card-thumb-placeholder {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-bg-secondary);
		color: var(--color-text-muted);
		font-size: 0.95rem;
	}

	.card-info {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	.card-name-row {
		display: flex;
		align-items: center;
		gap: 0.45rem;
		flex-wrap: wrap;
	}

	.card-name {
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.new-pill {
		font-family: var(--font-mono);
		font-size: 0.6rem;
		font-weight: 700;
		letter-spacing: 0.05em;
		padding: 0.1rem 0.34rem;
		border-radius: var(--radius-xs);
		background: var(--color-success-bg);
		color: var(--color-success);
		border: 1px solid var(--color-success-border);
	}

	.card-badges {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		flex-wrap: wrap;
	}

	.set-cell {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.set-text {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
	}

	.set-code {
		font-family: var(--font-mono);
		font-size: 0.78rem;
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.set-edition {
		font-size: 0.76rem;
		color: var(--color-text-muted);
	}

	.offer-stack {
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
	}

	.offer-vendor {
		font-size: 0.72rem;
		font-weight: 600;
		color: var(--color-text-secondary);
		min-width: 5.5rem;
	}

	.offer-cell {
		display: flex;
		flex-direction: column;
		gap: 0.18rem;
	}

	.offer-price-row {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		white-space: nowrap;
	}

	.offer-link {
		color: var(--color-primary);
		font-weight: 600;
		text-decoration: none;
	}

	.offer-link:hover {
		text-decoration: underline;
	}

	.offer-sub {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		color: var(--color-text-muted);
	}

	.muted-dash {
		color: var(--color-text-muted);
	}

	.col-action {
		width: 48px;
		min-width: 48px;
		text-align: center;
		white-space: nowrap;
	}

	.seek-btn,
	.seeking-badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border-radius: var(--radius-sm);
		font-size: 0.85rem;
		box-sizing: border-box;
	}

	.seek-btn {
		background: var(--color-bg-secondary);
		color: var(--color-text-secondary);
		border: 1px solid var(--color-border);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.seek-btn:hover:not(:disabled) {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
		color: var(--color-primary);
	}

	.seek-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.seeking-badge {
		background: var(--color-success-bg);
		color: var(--color-success);
		border: 1px solid var(--color-success-border);
	}

	.load-more-wrap {
		display: flex;
		justify-content: center;
		padding: 1.25rem 0 0.25rem;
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

	.prompt-backdrop {
		position: fixed;
		inset: 0;
		z-index: 1200;
		background: var(--color-backdrop);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
	}

	.prompt-card {
		max-width: 440px;
		width: 100%;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 1.35rem;
		box-shadow: var(--shadow-lg);
	}

	.prompt-card h2 {
		margin: 0 0 0.5rem;
		font-size: 1.1rem;
		color: var(--color-text-primary);
	}

	.prompt-card p {
		margin: 0 0 1.1rem;
		font-size: 0.88rem;
		line-height: 1.5;
		color: var(--color-text-secondary);
	}

	.prompt-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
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

		.catalog-toolbar {
			padding: 0.7rem;
			gap: 0.55rem;
		}

		.search-wrap {
			flex: 1 1 100%;
		}

		.toolbar-controls {
			display: grid;
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 0.45rem;
			width: 100%;
		}

		.toolbar-controls .select-wrapper {
			width: 100%;
			min-width: 0;
		}

		.toolbar-controls .custom-select {
			width: 100%;
			font-size: 0.84rem;
			padding-left: 0.7rem;
			padding-right: 1.9rem;
		}

		.toolbar-controls .select-wrapper :global(.select-chevron) {
			right: 0.55rem;
		}

		.filter-toggle {
			width: 100%;
			justify-content: center;
			padding: 0 0.55rem;
			font-size: 0.82rem;
			white-space: nowrap;
		}

		.toolbar-reset-btn {
			grid-column: 1 / -1;
			width: 100%;
			justify-content: center;
		}

		.catalog-table-wrap {
			background: transparent;
			border: none;
			border-radius: 0;
			overflow-x: visible;
		}

		.catalog-table {
			display: block;
			min-width: 0;
			width: 100%;
		}

		.catalog-table thead {
			display: none;
		}

		.catalog-table tbody {
			display: flex;
			flex-direction: column;
			gap: 0.7rem;
			width: 100%;
		}

		.catalog-table tbody tr {
			position: relative;
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			gap: 0.5rem 0.65rem;
			padding: 0.75rem;
			background: var(--color-bg-elevated);
			border: 1px solid var(--color-border);
			border-radius: var(--radius-md);
			box-shadow: var(--shadow-sm);
		}

		.catalog-table tbody tr:hover {
			background: var(--color-bg-elevated);
		}

		.catalog-table tbody tr:last-child td {
			border-bottom: none;
		}

		.catalog-table td {
			padding: 0;
			border-bottom: none;
			min-width: 0;
		}

		.catalog-table td.col-card {
			grid-column: 1 / -1;
			padding-right: 2.5rem;
			padding-bottom: 0.55rem;
			border-bottom: 1px solid var(--color-border-light);
		}

		.catalog-table td.col-set {
			grid-column: 1;
			align-self: center;
		}

		.catalog-table td.col-low {
			grid-column: 2;
			align-self: center;
			justify-self: end;
		}

		.catalog-table td.col-offer {
			grid-column: 1 / -1;
			background: var(--color-bg-secondary);
			border: 1px solid var(--color-border);
			border-radius: var(--radius-sm);
			padding: 0.5rem 0.65rem;
		}

		.offer-vendor {
			min-width: 0;
			flex: 1;
		}

		.offer-price-row {
			gap: 0.4rem;
		}

		.catalog-table td.col-action {
			position: absolute;
			top: 0.75rem;
			right: 0.75rem;
			width: auto;
			min-width: 0;
			text-align: right;
		}

		.scroll-top-btn {
			bottom: calc(72px + env(safe-area-inset-bottom));
			right: 1rem;
		}
	}
</style>
