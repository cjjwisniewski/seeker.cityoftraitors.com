<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { onMount } from 'svelte';
	import { getAvailableLanguages } from '$lib/utils/languageUtils';
	import { auth } from '$lib/stores/auth';
	import Icon from '$lib/components/Icon.svelte';
	import {
		fetchAutocomplete,
		getCardImageUri,
		normalizePrint,
		normalizeCard,
		extractLocalizedCardData,
		resolvePreferredLanguage,
		type NormalizedPrint,
		type ScryfallCard
	} from '$lib/utils/scryfallUtils';

	const dispatch = createEventDispatcher();

	let searchTerm = '';
	let suggestions: string[] = [];
	let showDropdown = false;
	let selectedIndex = -1;
	let isSearching = false;
	let searchInput: HTMLInputElement;
	let dropdownContainer: HTMLDivElement;
	let debounceTimer: number;
	let autocompleteAbortController: AbortController | null = null;
	let autocompleteRequestSeq = 0;

	const SCRYFALL_API = 'https://api.scryfall.com';
	const SEARCH_URL = `${SCRYFALL_API}/cards/search`;
	const NAMED_URL = `${SCRYFALL_API}/cards/named`;

	// Fetches the localized image/text for a card if the selected language differs from its native lang.
	const fetchLocalizedData = async (
		setCode: string,
		collectorNumber: string,
		lang: string,
		signal?: globalThis.AbortSignal
	) => {
		try {
			const url = `${SCRYFALL_API}/cards/${encodeURIComponent(setCode)}/${encodeURIComponent(collectorNumber)}/${encodeURIComponent(lang)}`;
			const res = await fetch(url, signal ? { signal } : undefined);
			if (!res.ok) return null;
			return extractLocalizedCardData(await res.json());
		} catch {
			return null;
		}
	};

	const sanitizeInput = (input: string): string => {
		return input.trim();
	};

	// Validate search term
	const validateSearchTerm = (term: string): boolean => {
		// Allow Unicode letters/numbers, spaces, and valid MTG card name / Scryfall query operators
		return /^[\p{L}\p{N}\s\-'.,/:&!?"()+=<>{}*~[\]]+$/u.test(term);
	};

	onMount(() => {
		// Close dropdown when clicking outside
		const handleDocumentClick = (e: MouseEvent) => {
			if (
				!dropdownContainer?.contains(e.target as Node) &&
				!searchInput?.contains(e.target as Node)
			) {
				showDropdown = false;
			}
		};
		document.addEventListener('click', handleDocumentClick);
		return () => {
			document.removeEventListener('click', handleDocumentClick);
			if (debounceTimer) clearTimeout(debounceTimer);
			if (autocompleteAbortController) {
				autocompleteAbortController.abort();
				autocompleteAbortController = null;
			}
		};
	});

	const handleInput = async () => {
		if (debounceTimer) {
			clearTimeout(debounceTimer);
		}

		const trimmedTerm = searchTerm.trim();

		if (trimmedTerm.length < 2) {
			suggestions = [];
			showDropdown = false;
			selectedIndex = -1;
			return;
		}

		if (!validateSearchTerm(trimmedTerm)) {
			suggestions = [];
			showDropdown = false;
			selectedIndex = -1;
			return;
		}

		if (autocompleteAbortController) {
			autocompleteAbortController.abort();
			autocompleteAbortController = null;
		}
		const requestSeq = ++autocompleteRequestSeq;
		const termSnapshot = trimmedTerm;

		debounceTimer = setTimeout(async () => {
			const controller = new AbortController();
			autocompleteAbortController = controller;
			try {
				const results = await fetchAutocomplete(termSnapshot, controller.signal, 20);
				if (requestSeq !== autocompleteRequestSeq) return;
				suggestions = results;
				selectedIndex = -1;
				showDropdown = suggestions.length > 0;
			} catch (error: unknown) {
				if (error instanceof Error && error.name === 'AbortError') return;
				console.error('Error fetching suggestions:', error);
			}
		}, 300);
	};

	const selectSuggestion = async (suggestion: string) => {
		searchTerm = sanitizeInput(suggestion);
		showDropdown = false;
		selectedIndex = -1;
		await fetchExactCard(suggestion);
	};

	let searchSeq = 0;
	let searchAbortController: AbortController | null = null;

	const fetchExactCard = async (name: string) => {
		const seq = ++searchSeq;
		if (searchAbortController) {
			searchAbortController.abort();
		}
		searchAbortController = new AbortController();
		const { signal } = searchAbortController;
		isSearching = true;
		try {
			const exactUrl = `${NAMED_URL}?exact=${encodeURIComponent(name)}`;
			const response = await fetch(exactUrl, { signal });
			if (seq !== searchSeq) return;

			if (!response.ok) {
				if (response.status === 404) {
					console.warn(`Card not found by exact name: ${name}. Falling back to general search.`);
					await performSearch();
					return;
				}
				throw new Error(`Failed to fetch exact card: ${response.statusText}`);
			}

			const rawCard = await response.json();
			const card = normalizeCard(rawCard);

			let cardWithPrints: ScryfallCard = card;
			if (
				card.prints_search_uri &&
				String(card.prints_search_uri).startsWith('https://api.scryfall.com/')
			) {
				try {
					const printsResponse = await fetch(card.prints_search_uri);
					if (!printsResponse.ok) {
						throw new Error(`HTTP ${printsResponse.status}`);
					}
					const printsData = await printsResponse.json();
					let rawPrints: ScryfallCard[] = Array.isArray(printsData.data) ? printsData.data : [];
					let nextPrintsUrl: string | null =
						printsData?.has_more &&
						typeof printsData?.next_page === 'string' &&
						printsData.next_page.startsWith('https://api.scryfall.com/')
							? printsData.next_page
							: null;
					let pageCount = 1;
					while (nextPrintsUrl && pageCount < 10) {
						pageCount += 1;
						const nextRes = await fetch(nextPrintsUrl);
						if (!nextRes.ok) break;
						const nextData = await nextRes.json();
						if (Array.isArray(nextData.data)) {
							rawPrints = rawPrints.concat(nextData.data);
						}
						nextPrintsUrl =
							nextData?.has_more &&
							typeof nextData?.next_page === 'string' &&
							nextData.next_page.startsWith('https://api.scryfall.com/')
								? nextData.next_page
								: null;
					}
					const prints: NormalizedPrint[] = rawPrints.map((print: ScryfallCard) =>
						normalizePrint(print, card)
					);

					// Collect unique languages from all prints
					const availableLanguages = [...new Set(prints.map((p) => p.lang).filter(Boolean))];
					if (!availableLanguages.includes('en')) availableLanguages.push('en');
					// Get the correct available languages for the initially displayed printing
					const initialLanguages = await getAvailableLanguages(card.set, card.collector_number);
					const selectedLanguage = resolvePreferredLanguage(
						initialLanguages,
						$auth.user?.settings?.preferredLanguage
					);

					// Cache languages on the matching print to avoid re-fetching later
					const initialPrint =
						prints.find(
							(p) =>
								(p.set_code || '').toLowerCase() === (card.set || '').toLowerCase() &&
								String(p.collector_number) === String(card.collector_number)
						) || prints[0];
					if (initialPrint) {
						initialPrint.languages = initialLanguages;
						initialPrint.languages_loaded = true;
					}

					cardWithPrints = {
						...card,
						all_prints: prints,
						prints_loaded: true,
						available_languages: initialLanguages,
						languages_loaded: true,
						selected_language: selectedLanguage
					};

					// Fetch localized image/text if selected language differs from the card's native lang
					if (selectedLanguage !== (card.lang || 'en')) {
						const localized = await fetchLocalizedData(
							card.set || '',
							card.collector_number || '',
							selectedLanguage
						);
						if (localized) Object.assign(cardWithPrints, localized);
					}
				} catch (error) {
					console.error(`Error fetching prints for ${card.name}:`, error);
				}
			} else {
				const initialLanguages = await getAvailableLanguages(card.set, card.collector_number);
				const selectedLanguage = resolvePreferredLanguage(
					initialLanguages,
					$auth.user?.settings?.preferredLanguage
				);

				const defaultPrint = normalizePrint(card, card);
				defaultPrint.languages = initialLanguages;
				defaultPrint.languages_loaded = true;

				cardWithPrints = {
					...card,
					image_uris: {
						...card.image_uris,
						grid: getCardImageUri(card),
						normal: getCardImageUri(card)
					},
					all_prints: [defaultPrint],
					prints_loaded: true,
					available_languages: initialLanguages,
					languages_loaded: true,
					selected_language: selectedLanguage
				};

				if (selectedLanguage !== (card.lang || 'en')) {
					const localized = await fetchLocalizedData(
						card.set || '',
						card.collector_number || '',
						selectedLanguage
					);
					if (localized) Object.assign(cardWithPrints, localized);
				}
			}

			if (seq !== searchSeq) return;
			dispatch('search', [cardWithPrints]);
		} catch (error) {
			if ((error as Error)?.name === 'AbortError' || seq !== searchSeq) return;
			console.error(`Error fetching exact card "${name}":`, error);
			dispatch('search', []);
		} finally {
			if (seq === searchSeq) {
				isSearching = false;
			}
		}
	};

	const performSearch = async () => {
		const trimmedTerm = searchTerm.trim();
		if (!trimmedTerm || !validateSearchTerm(trimmedTerm)) {
			return;
		}
		const seq = ++searchSeq;
		if (searchAbortController) {
			searchAbortController.abort();
		}
		searchAbortController = new AbortController();
		const { signal } = searchAbortController;
		isSearching = true;
		try {
			const response = await fetch(`${SEARCH_URL}?q=${encodeURIComponent(trimmedTerm)}`, {
				signal
			});
			if (seq !== searchSeq) return;
			if (!response.ok) {
				if (response.status === 404) {
					console.log(`No cards found for search term: "${searchTerm}"`);
					dispatch('search', []);
					return;
				}
				throw new Error(`Search failed: ${response.statusText}`);
			}
			const data = await response.json();

			if (!data.data || data.data.length === 0) {
				console.log(`No cards found for search term: "${searchTerm}"`);
				dispatch('search', []);
				return;
			}

			// Initialize search results with their default print and available languages.
			// Eagerly resolve languages for initial results (up to 12 cards) with bounded
			// concurrency (<= 3) to respect Scryfall rate limits and abort cleanly on new queries.
			const preferredLanguage = $auth.user?.settings?.preferredLanguage || 'en';
			const rawCards: ScryfallCard[] = data.data;
			const cardsWithPrints: ScryfallCard[] = new Array(rawCards.length);
			const MAX_ENRICH_CONCURRENCY = 3;
			let nextIdx = 0;

			const enrichWorker = async () => {
				while (nextIdx < rawCards.length) {
					const index = nextIdx++;
					if (signal.aborted || seq !== searchSeq) return;
					const card = normalizeCard(rawCards[index]);

					let initialLanguages: string[] = [card.lang || 'en'];
					let languagesLoaded = false;
					if (index < 12) {
						initialLanguages = await getAvailableLanguages(card.set, card.collector_number, signal);
						languagesLoaded = true;
					}
					if (signal.aborted || seq !== searchSeq) return;

					const selectedLanguage = resolvePreferredLanguage(initialLanguages, preferredLanguage);

					const cardImg = getCardImageUri(card);
					const defaultPrint = normalizePrint(card, card);
					defaultPrint.languages = initialLanguages;
					defaultPrint.languages_loaded = languagesLoaded;

					const cardWithPrints: ScryfallCard = {
						...card,
						image_uris: {
							...card.image_uris,
							grid: cardImg,
							normal: cardImg
						},
						all_prints: [defaultPrint],
						prints_loaded: !card.prints_search_uri,
						available_languages: initialLanguages,
						languages_loaded: languagesLoaded,
						selected_language: selectedLanguage
					};

					if (selectedLanguage !== (card.lang || 'en')) {
						const localized = await fetchLocalizedData(
							card.set || '',
							card.collector_number || '',
							selectedLanguage,
							signal
						);
						if (localized) Object.assign(cardWithPrints, localized);
					}

					cardsWithPrints[index] = cardWithPrints;
				}
			};

			await Promise.all(
				Array.from({ length: Math.min(MAX_ENRICH_CONCURRENCY, rawCards.length) }, () =>
					enrichWorker()
				)
			);

			if (seq !== searchSeq) return;
			dispatch('search', cardsWithPrints);
		} catch (error) {
			if ((error as Error)?.name === 'AbortError' || seq !== searchSeq) return;
			console.error('Error performing search:', error);
			dispatch('search', []);
		} finally {
			if (seq === searchSeq) {
				isSearching = false;
			}
		}
	};

	const handleKeyDown = async (event: KeyboardEvent) => {
		if (showDropdown && suggestions.length > 0) {
			if (event.key === 'ArrowDown') {
				event.preventDefault();
				selectedIndex = (selectedIndex + 1) % suggestions.length;
				return;
			}
			if (event.key === 'ArrowUp') {
				event.preventDefault();
				selectedIndex = selectedIndex <= 0 ? suggestions.length - 1 : selectedIndex - 1;
				return;
			}
			if (event.key === 'Escape') {
				event.preventDefault();
				showDropdown = false;
				selectedIndex = -1;
				return;
			}
		}
		if (event.key === 'Enter') {
			event.preventDefault();
			if (showDropdown && selectedIndex >= 0 && suggestions[selectedIndex]) {
				await selectSuggestion(suggestions[selectedIndex]);
			} else {
				showDropdown = false;
				selectedIndex = -1;
				await performSearch();
			}
		}
	};
</script>

<div class="search-form">
	<div class="search-container">
		<div class="input-group">
			<div class="search-icon-wrapper">
				<Icon name="search" class="search-icon" />
			</div>
			<input
				bind:this={searchInput}
				type="text"
				bind:value={searchTerm}
				on:input={handleInput}
				on:keydown={handleKeyDown}
				placeholder="Search MTG cards..."
				aria-label="Search Magic cards"
				role="combobox"
				aria-autocomplete="list"
				aria-expanded={showDropdown && suggestions.length > 0}
				aria-controls="card-search-suggestions"
				aria-activedescendant={showDropdown && selectedIndex >= 0
					? `card-search-option-${selectedIndex}`
					: undefined}
			/>
			{#if searchTerm}
				<button
					type="button"
					class="clear-btn"
					on:click={() => {
						searchTerm = '';
						suggestions = [];
						showDropdown = false;
						searchInput?.focus();
					}}
					title="Clear search"
				>
					<Icon name="x" />
				</button>
			{/if}
			<button class="search-submit-btn" on:click={performSearch} disabled={isSearching}>
				{#if isSearching}
					<Icon name="loader" spin />
					<span>Searching</span>
				{:else}
					<span>Search</span>
				{/if}
			</button>
		</div>

		{#if showDropdown && suggestions.length > 0}
			<div class="dropdown-container" bind:this={dropdownContainer}>
				<ul id="card-search-suggestions" class="suggestions-list" role="listbox">
					{#each suggestions as suggestion, i}
						<li id="card-search-option-{i}" role="option" aria-selected={i === selectedIndex}>
							<button
								type="button"
								class="suggestion-button"
								class:selected={i === selectedIndex}
								on:mouseenter={() => (selectedIndex = i)}
								on:click={() => selectSuggestion(suggestion)}
							>
								<Icon name="search" class="suggestion-icon" />
								<span class="suggestion-text">{suggestion}</span>
							</button>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
	</div>
</div>

<style>
	.search-form {
		margin-bottom: 0.75rem;
		width: 100%;
	}

	.search-container {
		position: relative;
		width: 100%;
	}

	.input-group {
		display: flex;
		align-items: center;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 0.3rem 0.35rem 0.3rem 0.9rem;
		box-shadow: var(--shadow-sm);
		transition:
			border-color var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.input-group:focus-within {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 3px var(--color-primary-alpha);
	}

	.search-icon-wrapper {
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		color: var(--color-text-muted);
		margin-right: 0.65rem;
		font-size: 0.9rem;
	}

	input {
		flex: 1;
		min-width: 0;
		width: 100%;
		overflow: hidden;
		text-overflow: ellipsis;
		border: none;
		background: transparent;
		color: var(--color-text-primary);
		font-size: 0.94rem;
		font-weight: 500;
		outline: none;
		padding: 0.42rem 0.5rem 0.42rem 0;
	}

	input::placeholder {
		color: var(--color-text-muted);
		text-overflow: ellipsis;
	}

	.clear-btn {
		flex-shrink: 0;
		background: transparent;
		border: none;
		color: var(--color-text-muted);
		cursor: pointer;
		padding: 0.38rem 0.55rem;
		border-radius: var(--radius-xs);
		font-size: 0.85rem;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: color var(--transition-fast);
	}

	.clear-btn:hover {
		color: var(--color-text-primary);
	}

	.search-submit-btn {
		flex-shrink: 0;
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		height: 36px;
		padding: 0 1.05rem;
		border: 1px solid var(--color-primary-border);
		border-radius: var(--radius-sm);
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		font-size: 0.86rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
		white-space: nowrap;
	}

	.search-submit-btn:hover:not(:disabled) {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.search-submit-btn:disabled {
		opacity: 0.65;
		cursor: not-allowed;
	}

	.dropdown-container {
		position: absolute;
		top: calc(100% + 0.35rem);
		left: 0;
		right: 0;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		max-height: 320px;
		overflow-y: auto;
		z-index: 1000;
		box-shadow: var(--shadow-lg);
		padding: 0.35rem;
	}

	.suggestions-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.suggestions-list li {
		margin-bottom: 2px;
	}

	.suggestion-button {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 0.65rem;
		padding: 0.6rem 0.85rem;
		border: none;
		background: none;
		border-radius: var(--radius-sm);
		cursor: pointer;
		color: var(--color-text-primary);
		font-size: 0.9rem;
		text-align: left;
		transition:
			background-color var(--transition-fast),
			color var(--transition-fast);
	}

	.suggestion-button :global(.suggestion-icon) {
		font-size: 0.82rem;
		color: var(--color-text-muted);
	}

	.suggestion-button:hover,
	.suggestion-button.selected {
		background-color: var(--color-primary-alpha);
		color: var(--color-primary);
	}

	.suggestion-button:hover :global(.suggestion-icon),
	.suggestion-button.selected :global(.suggestion-icon) {
		color: var(--color-primary);
	}
</style>
