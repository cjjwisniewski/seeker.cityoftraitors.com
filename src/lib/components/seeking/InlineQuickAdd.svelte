<script>
	import { createEventDispatcher, onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import { fetchWithAuth } from '$lib/utils/api';
	import { PUBLIC_ADD_TO_SEEKING_FUNCTION_URL } from '$env/static/public';
	import { getLanguageName } from '$lib/utils/languageUtils';
	import {
		fetchAutocomplete,
		fetchPrintVariants,
		resolvePreferredLanguage
	} from '$lib/utils/scryfallUtils';
	import { CONDITION_OPTIONS, parseDollarsToCents } from '$lib/utils/seekingUtils';
	import Icon from '$lib/components/Icon.svelte';

	export let disabled = false;

	const dispatch = createEventDispatcher();

	let query = '';
	let suggestions = [];
	let showSuggestions = false;
	let selectedIndex = -1;
	let debounceTimer = null;
	let autocompleteAbortController = null;
	let autocompleteRequestSeq = 0;
	let selectCardRequestSeq = 0;
	let containerEl;
	let inputEl;

	let isLoadingPrints = false;
	let selectedCardName = '';
	let prints = [];
	let selectedPrintId = '';
	let selectedFinish = 'nonfoil';
	let selectedLanguage = 'en';
	let selectedPriceCap = '';
	let selectedMinCondition = '';
	let isAdding = false;
	let inlineError = '';

	let isLoadingLanguages = false;
	let availableLanguages = ['en'];
	let printLanguageVariants = {};
	let activeLangFetchKey = '';
	let userPickedLanguageForKey = '';

	$: selectedPrint = prints.find((p) => p.id === selectedPrintId) || prints[0] || null;
	$: availableFinishes = selectedPrint?.finishes?.length ? selectedPrint.finishes : ['nonfoil'];
	$: if (selectedPrint && !availableFinishes.includes(selectedFinish)) {
		const prefFinish = ($auth.user?.settings?.preferredFinish || 'nonfoil').toLowerCase();
		selectedFinish = availableFinishes.includes(prefFinish) ? prefFinish : availableFinishes[0];
	}
	$: if (selectedPrint) {
		loadPrintLanguages(selectedPrint);
	}

	async function loadPrintLanguages(printObj) {
		if (!printObj?.set || !printObj?.collector_number) {
			availableLanguages = ['en'];
			printLanguageVariants = {};
			selectedLanguage = 'en';
			return;
		}
		const cacheKey = `${printObj.set.toLowerCase()}_${printObj.collector_number}`;
		if (activeLangFetchKey === cacheKey && Object.keys(printLanguageVariants).length > 0) {
			return;
		}
		activeLangFetchKey = cacheKey;

		const applyVariants = (variantsMap) => {
			const langs = Object.keys(variantsMap);
			availableLanguages = langs.length > 0 ? langs : [(printObj.lang || 'en').toLowerCase()];
			printLanguageVariants = variantsMap;
			if (userPickedLanguageForKey !== cacheKey || !availableLanguages.includes(selectedLanguage)) {
				selectedLanguage = resolvePreferredLanguage(
					availableLanguages,
					$auth.user?.settings?.preferredLanguage
				);
			}
		};

		const fallbackLang = (printObj.lang || 'en').toLowerCase();
		availableLanguages = [fallbackLang];
		printLanguageVariants = { [fallbackLang]: printObj };
		selectedLanguage = fallbackLang;
		isLoadingLanguages = true;

		try {
			const variantData = await fetchPrintVariants(printObj.set, printObj.collector_number);
			if (activeLangFetchKey !== cacheKey || !variantData) return;
			if (Object.keys(variantData.variantsByLang).length > 0) {
				applyVariants(variantData.variantsByLang);
			}
		} catch {
			// Keep fallback printing language if Scryfall multilingual lookup fails
		} finally {
			if (activeLangFetchKey === cacheKey) {
				isLoadingLanguages = false;
			}
		}
	}

	onMount(() => {
		const handleDocClick = (e) => {
			if (containerEl && !containerEl.contains(e.target)) {
				showSuggestions = false;
			}
		};
		document.addEventListener('click', handleDocClick);
		return () => {
			document.removeEventListener('click', handleDocClick);
			if (debounceTimer) clearTimeout(debounceTimer);
			if (autocompleteAbortController) {
				autocompleteAbortController.abort();
				autocompleteAbortController = null;
			}
		};
	});

	function handleInput() {
		inlineError = '';
		if (debounceTimer) clearTimeout(debounceTimer);
		const trimmed = query.trim();
		if (trimmed.length < 2) {
			suggestions = [];
			showSuggestions = false;
			return;
		}
		if (autocompleteAbortController) {
			autocompleteAbortController.abort();
			autocompleteAbortController = null;
		}
		const requestSeq = ++autocompleteRequestSeq;
		debounceTimer = setTimeout(async () => {
			const controller = new AbortController();
			autocompleteAbortController = controller;
			try {
				const results = await fetchAutocomplete(trimmed, controller.signal, 8);
				if (requestSeq !== autocompleteRequestSeq) return;
				suggestions = results;
				showSuggestions = suggestions.length > 0;
				selectedIndex = -1;
			} catch (err) {
				if (err?.name === 'AbortError') return;
				suggestions = [];
				showSuggestions = false;
			}
		}, 220);
	}

	function handleKeyDown(e) {
		if (!showSuggestions || suggestions.length === 0) {
			if (e.key === 'Escape') {
				clearSelection();
			}
			return;
		}
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			selectedIndex = (selectedIndex + 1) % suggestions.length;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			selectedIndex = selectedIndex <= 0 ? suggestions.length - 1 : selectedIndex - 1;
		} else if (e.key === 'Enter') {
			e.preventDefault();
			const choice = selectedIndex >= 0 ? suggestions[selectedIndex] : suggestions[0];
			if (choice) selectCardName(choice);
		} else if (e.key === 'Escape') {
			showSuggestions = false;
		}
	}

	function getScryfallImage(cardObj) {
		if (cardObj?.image_uris?.normal) return cardObj.image_uris.normal;
		if (cardObj?.image_uris?.small) return cardObj.image_uris.small;
		if (cardObj?.card_faces?.[0]?.image_uris?.normal)
			return cardObj.card_faces[0].image_uris.normal;
		if (cardObj?.card_faces?.[0]?.image_uris?.small) return cardObj.card_faces[0].image_uris.small;
		return '';
	}

	async function selectCardName(cardName) {
		const reqSeq = ++selectCardRequestSeq;
		query = cardName;
		showSuggestions = false;
		suggestions = [];
		selectedCardName = cardName;
		inlineError = '';
		isLoadingPrints = true;
		prints = [];

		try {
			const searchUrl = `https://api.scryfall.com/cards/search?q=${encodeURIComponent(
				`!"${cardName}"`
			)}&unique=prints&order=released`;
			let res = await fetch(searchUrl);
			if (reqSeq !== selectCardRequestSeq) return;
			let list = [];
			if (res.ok) {
				const rawData = [];
				let data = await res.json();
				if (reqSeq !== selectCardRequestSeq) return;
				if (Array.isArray(data?.data)) rawData.push(...data.data);

				let nextUrl = data?.has_more ? data?.next_page : null;
				for (let pageNum = 1; pageNum < 10 && nextUrl; pageNum++) {
					if (!String(nextUrl).startsWith('https://api.scryfall.com/')) break;
					const nextRes = await fetch(nextUrl);
					if (reqSeq !== selectCardRequestSeq) return;
					if (!nextRes.ok) break;
					data = await nextRes.json();
					if (reqSeq !== selectCardRequestSeq) return;
					if (Array.isArray(data?.data)) rawData.push(...data.data);
					nextUrl = data?.has_more ? data?.next_page : null;
				}

				list = rawData.filter((c) => !c.digital);
				if (list.length === 0) list = rawData;
			} else {
				const exactRes = await fetch(
					`https://api.scryfall.com/cards/named?exact=${encodeURIComponent(cardName)}`
				);
				if (reqSeq !== selectCardRequestSeq) return;
				if (exactRes.ok) {
					list = [await exactRes.json()];
					if (reqSeq !== selectCardRequestSeq) return;
				}
			}

			if (list.length === 0) {
				inlineError = `Could not load printings for "${cardName}".`;
				selectedCardName = '';
				return;
			}

			prints = list;
			selectedPrintId = list[0].id;
			const prefFin = ($auth.user?.settings?.preferredFinish || 'nonfoil').toLowerCase();
			const firstFinishes = list[0].finishes || ['nonfoil'];
			selectedFinish = firstFinishes.includes(prefFin) ? prefFin : firstFinishes[0];
		} catch (err) {
			if (reqSeq !== selectCardRequestSeq) return;
			inlineError = 'Failed to fetch card printings from Scryfall.';
			selectedCardName = '';
		} finally {
			if (reqSeq === selectCardRequestSeq) {
				isLoadingPrints = false;
			}
		}
	}

	function clearSelection() {
		selectCardRequestSeq++;
		isLoadingPrints = false;
		query = '';
		suggestions = [];
		showSuggestions = false;
		selectedCardName = '';
		prints = [];
		selectedPrintId = '';
		availableLanguages = ['en'];
		printLanguageVariants = {};
		activeLangFetchKey = '';
		userPickedLanguageForKey = '';
		selectedPriceCap = '';
		selectedMinCondition = '';
		inlineError = '';
	}

	async function handleQuickAdd() {
		if (!selectedPrint || isAdding || disabled) return;
		inlineError = '';

		const parsedMaxPriceCap = parseDollarsToCents(selectedPriceCap);
		if (Number.isNaN(parsedMaxPriceCap)) {
			inlineError = 'Max cap must be a valid non-negative dollar amount.';
			return;
		}
		const chosenMinCond = String(selectedMinCondition || '').trim() || null;

		isAdding = true;

		try {
			const targetLang = (selectedLanguage || 'en').toLowerCase();
			const baseLang = (selectedPrint.lang || 'en').toLowerCase();
			const exactLangVariant = printLanguageVariants[selectedLanguage] || null;
			const idSource = exactLangVariant || (targetLang === baseLang ? selectedPrint : null);
			const langVariant = exactLangVariant || selectedPrint;
			const variantPrices = langVariant?.prices;
			const hasVariantPrice = Boolean(
				variantPrices &&
					(variantPrices.usd ||
						variantPrices.usd_foil ||
						variantPrices.usd_etched ||
						variantPrices.eur ||
						variantPrices.eur_foil)
			);
			const resolvedEtchedId =
				selectedFinish === 'etched' ? idSource?.tcgplayer_etched_id || null : null;
			const resolvedTcgId =
				selectedFinish === 'etched' ? resolvedEtchedId : idSource?.tcgplayer_id || null;
			const payload = {
				id: idSource?.id || crypto.randomUUID(),
				name: selectedPrint.name,
				set_code: selectedPrint.set,
				set_name: selectedPrint.set_name,
				collector_number: selectedPrint.collector_number,
				language: selectedLanguage,
				oracle_id:
					selectedPrint.oracle_id ||
					langVariant.oracle_id ||
					selectedPrint.card_faces?.[0]?.oracle_id ||
					langVariant.card_faces?.[0]?.oracle_id,
				image_uri: getScryfallImage(langVariant) || getScryfallImage(selectedPrint),
				timestamp: new Date().toISOString(),
				finish: selectedFinish,
				max_price_cap: parsedMaxPriceCap,
				min_condition: chosenMinCond,
				tcgplayer_id: resolvedTcgId,
				...(resolvedEtchedId ? { tcgplayer_etched_id: resolvedEtchedId } : {}),
				cardmarket_id: idSource?.cardmarket_id || null,
				...($auth.isDemo
					? { demo_scryfall_prices: hasVariantPrice ? variantPrices : selectedPrint.prices || null }
					: {})
			};

			const response = await fetchWithAuth(PUBLIC_ADD_TO_SEEKING_FUNCTION_URL, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(payload)
			});

			if (!response) return;

			let result = {};
			try {
				result = await response.json();
			} catch {
				result = {};
			}

			if (response.status === 409) {
				inlineError = 'This exact printing is already on your seeking list.';
				return;
			}

			if (!response.ok) {
				inlineError = result.message || result.error || `Failed to add card (${response.status}).`;
				return;
			}

			const addedName = selectedPrint.name;
			clearSelection();
			dispatch('added', { cardName: addedName });
		} catch (err) {
			inlineError = err?.message || 'Network error while adding card.';
		} finally {
			isAdding = false;
		}
	}
</script>

<div class="quick-add-wrapper" bind:this={containerEl}>
	<div class="quick-add-bar">
		<div class="quick-add-input-wrap">
			<Icon name="plus" class="quick-add-icon" />
			<input
				bind:this={inputEl}
				type="text"
				bind:value={query}
				on:input={handleInput}
				on:keydown={handleKeyDown}
				placeholder="Quick-add card..."
				class="quick-add-input"
				role="combobox"
				aria-label="Quick-add card to seeking list"
				aria-autocomplete="list"
				aria-expanded={showSuggestions && suggestions.length > 0}
				aria-controls="quick-add-suggestions"
				aria-activedescendant={showSuggestions && selectedIndex >= 0
					? `quick-add-option-${selectedIndex}`
					: undefined}
				{disabled}
			/>
			{#if query || selectedCardName}
				<button
					type="button"
					class="quick-clear-btn"
					on:click={clearSelection}
					aria-label="Clear quick-add"
					title="Clear"
				>
					<Icon name="x" />
				</button>
			{/if}
		</div>

		{#if showSuggestions && suggestions.length > 0}
			<ul
				id="quick-add-suggestions"
				class="quick-suggestions"
				role="listbox"
				aria-label="Card suggestions"
			>
				{#each suggestions as suggestion, i}
					<li id="quick-add-option-{i}" role="option" aria-selected={i === selectedIndex}>
						<button
							type="button"
							class="quick-suggestion-btn"
							class:selected={i === selectedIndex}
							on:mouseenter={() => (selectedIndex = i)}
							on:click={() => selectCardName(suggestion)}
						>
							<Icon name="search" />
							<span>{suggestion}</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	{#if isLoadingPrints}
		<div class="quick-add-confirm">
			<span class="quick-loading">
				<Icon name="loader" spin /> Loading printings for {selectedCardName}...
			</span>
		</div>
	{:else if selectedPrint}
		<div class="quick-add-confirm">
			<div class="quick-confirm-header">
				{#if getScryfallImage(selectedPrint)}
					<img src={getScryfallImage(selectedPrint)} alt={selectedPrint.name} class="quick-thumb" />
				{/if}
				<div class="quick-card-meta">
					<span class="quick-card-title">{selectedPrint.name}</span>
					<span class="quick-card-sub">
						{selectedPrint.set_name} ({selectedPrint.set.toUpperCase()} #{selectedPrint.collector_number})
					</span>
				</div>
				<button
					type="button"
					class="quick-popover-close"
					on:click={clearSelection}
					aria-label="Close quick-add"
					title="Cancel"
				>
					<Icon name="x" />
				</button>
			</div>

			<div class="quick-controls">
				<label class="quick-field quick-field-full">
					<span class="quick-field-label">Printing</span>
					<select bind:value={selectedPrintId} class="quick-select" aria-label="Select printing">
						{#each prints as p}
							<option value={p.id}>
								{p.set_name} ({p.set.toUpperCase()} #{p.collector_number})
							</option>
						{/each}
					</select>
				</label>

				<div class="quick-controls-row">
					<label class="quick-field">
						<span class="quick-field-label">Finish</span>
						<select bind:value={selectedFinish} class="quick-select" aria-label="Select finish">
							{#each availableFinishes as fin}
								<option value={fin}>
									{fin === 'foil' ? 'Foil' : fin === 'etched' ? 'Etched' : 'Nonfoil'}
								</option>
							{/each}
						</select>
					</label>

					<label class="quick-field">
						<span class="quick-field-label">
							Language {#if isLoadingLanguages}<Icon name="loader" spin />{/if}
						</span>
						<select
							bind:value={selectedLanguage}
							on:change={() => (userPickedLanguageForKey = activeLangFetchKey)}
							class="quick-select"
							aria-label="Select language"
							disabled={isLoadingLanguages}
						>
							{#each availableLanguages as lang}
								<option value={lang}>{getLanguageName(lang)}</option>
							{/each}
						</select>
					</label>
				</div>

				<div class="quick-controls-row">
					<label class="quick-field">
						<span class="quick-field-label">Max Cap</span>
						<div class="quick-cap-group">
							<span class="quick-cap-prefix">$</span>
							<input
								type="number"
								step="0.01"
								min="0"
								bind:value={selectedPriceCap}
								placeholder="None"
								class="quick-cap-input"
								aria-label="Optional max price cap in USD"
							/>
						</div>
					</label>

					<label class="quick-field">
						<span class="quick-field-label">Min Condition</span>
						<select
							bind:value={selectedMinCondition}
							class="quick-select"
							aria-label="Optional minimum condition"
						>
							<option value="">Default</option>
							{#each CONDITION_OPTIONS as opt (opt.value)}
								<option value={opt.value}>{opt.shortLabel}</option>
							{/each}
						</select>
					</label>
				</div>

				<button
					type="button"
					class="quick-submit-btn"
					on:click={handleQuickAdd}
					disabled={isAdding || disabled}
				>
					{#if isAdding}
						<Icon name="loader" spin />
						<span>Adding...</span>
					{:else}
						<Icon name="plus" />
						<span>Add Card</span>
					{/if}
				</button>
			</div>
		</div>
	{/if}

	{#if inlineError}
		<div class="quick-add-error" role="alert">
			<Icon name="alert-circle" />
			<span>{inlineError}</span>
		</div>
	{/if}
</div>

<style>
	.quick-add-wrapper {
		position: relative;
		width: 220px;
		flex-shrink: 0;
		box-sizing: border-box;
		z-index: 30;
		transition: width 0.18s ease;
	}

	.quick-add-wrapper:focus-within {
		width: 260px;
	}

	.quick-add-bar {
		position: relative;
	}

	.quick-add-input-wrap {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0 0.7rem;
		height: 34px;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border-hover);
		border-radius: var(--radius-sm);
		transition:
			border-color var(--transition-fast),
			box-shadow var(--transition-fast),
			background-color var(--transition-fast);
	}

	@media (max-width: 768px) {
		.quick-add-wrapper {
			width: 100%;
		}
	}

	.quick-add-input-wrap:focus-within {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.quick-add-input-wrap :global(.quick-add-icon) {
		color: var(--color-primary);
		font-size: 0.9rem;
		flex-shrink: 0;
	}

	.quick-add-input {
		flex: 1;
		min-width: 0;
		border: none;
		background: transparent;
		color: var(--color-text-primary);
		font-size: 0.88rem;
		font-weight: 500;
		outline: none;
	}

	.quick-add-input::placeholder {
		color: var(--color-text-muted);
	}

	.quick-clear-btn {
		background: transparent;
		border: none;
		color: var(--color-text-muted);
		cursor: pointer;
		padding: 0.25rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.quick-clear-btn:hover {
		color: var(--color-text-primary);
	}

	.quick-suggestions {
		position: absolute;
		top: calc(100% + 0.4rem);
		left: 0;
		min-width: 290px;
		max-width: min(380px, 92vw);
		margin: 0;
		padding: 0.35rem;
		list-style: none;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		box-sizing: border-box;
		box-shadow: var(--shadow-lg);
		max-height: 280px;
		overflow-y: auto;
		z-index: 60;
	}

	.quick-suggestion-btn {
		width: 100%;
		display: flex;
		align-items: center;
		gap: 0.6rem;
		padding: 0.5rem 0.75rem;
		border: none;
		background: transparent;
		border-radius: var(--radius-sm);
		color: var(--color-text-primary);
		font-size: 0.86rem;
		text-align: left;
		cursor: pointer;
	}

	.quick-suggestion-btn :global(.cot-icon) {
		font-size: 0.82rem;
		color: var(--color-text-muted);
	}

	.quick-suggestion-btn:hover,
	.quick-suggestion-btn.selected {
		background: var(--color-primary-alpha);
		color: var(--color-primary);
	}

	.quick-add-confirm {
		position: absolute;
		top: calc(100% + 0.5rem);
		left: 0;
		width: 370px;
		max-width: min(400px, 92vw);
		padding: 0.9rem;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		box-sizing: border-box;
		box-shadow: var(--shadow-lg);
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
		z-index: 60;
	}

	@media (max-width: 768px) {
		.quick-add-wrapper:focus-within {
			width: 100%;
		}
		.quick-suggestions {
			min-width: 0;
			width: 100%;
		}
		.quick-add-confirm {
			width: 100%;
			max-width: 100%;
		}
	}

	.quick-confirm-header {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		padding-bottom: 0.65rem;
		border-bottom: 1px solid var(--color-border);
	}

	.quick-thumb {
		width: 40px;
		height: 56px;
		object-fit: cover;
		border-radius: var(--radius-xs);
		box-shadow: var(--shadow-sm);
		flex-shrink: 0;
	}

	.quick-card-meta {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 0;
		flex: 1;
	}

	.quick-card-title {
		font-weight: 700;
		font-size: 0.95rem;
		color: var(--color-text-primary);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.quick-card-sub {
		font-family: var(--font-mono);
		font-size: 0.74rem;
		color: var(--color-text-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.quick-popover-close {
		width: 28px;
		height: 28px;
		background: transparent;
		border: none;
		color: var(--color-text-muted);
		cursor: pointer;
		padding: 0;
		border-radius: var(--radius-sm);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
		transition:
			background-color var(--transition-fast),
			color var(--transition-fast);
	}

	.quick-popover-close:hover {
		color: var(--color-text-primary);
		background: var(--color-bg-hover);
	}

	.quick-controls {
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
	}

	.quick-controls-row {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.6rem;
	}

	.quick-field {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	.quick-field-label {
		font-size: 0.7rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-muted);
	}

	.quick-select {
		height: 36px;
		width: 100%;
		box-sizing: border-box;
		padding: 0 0.6rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.83rem;
		outline: none;
		transition: border-color var(--transition-fast);
	}

	.quick-select:focus {
		border-color: var(--color-primary);
	}

	.quick-cap-group {
		display: flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0 0.6rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		height: 36px;
		box-sizing: border-box;
		transition: border-color var(--transition-fast);
	}

	.quick-cap-group:focus-within {
		border-color: var(--color-primary);
	}

	.quick-cap-prefix {
		font-family: var(--font-mono);
		font-size: 0.83rem;
		color: var(--color-text-muted);
		user-select: none;
	}

	.quick-cap-input {
		width: 100%;
		min-width: 0;
		height: 100%;
		border: none;
		background: transparent;
		color: var(--color-text-primary);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.83rem;
		padding: 0;
		outline: none;
	}

	.quick-submit-btn {
		height: 36px;
		width: 100%;
		padding: 0 1rem;
		border: 1px solid var(--color-primary-border);
		border-radius: var(--radius-sm);
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		font-size: 0.85rem;
		font-weight: 600;
		cursor: pointer;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.quick-submit-btn:hover:not(:disabled) {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.quick-submit-btn:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}

	.quick-loading {
		font-size: 0.84rem;
		color: var(--color-text-secondary);
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
	}

	.quick-add-error {
		position: absolute;
		top: calc(100% + 0.45rem);
		left: 0;
		min-width: 280px;
		max-width: min(480px, 90vw);
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-md);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-error-border);
		box-shadow: var(--shadow-md);
		color: var(--color-error);
		font-size: 0.82rem;
		display: flex;
		align-items: center;
		gap: 0.45rem;
		z-index: 60;
	}

	@media (max-width: 768px) {
		.quick-add-confirm {
			flex-direction: column;
			align-items: stretch;
		}

		.quick-controls {
			justify-content: stretch;
		}

		.quick-select,
		.quick-submit-btn {
			flex: 1 1 auto;
			max-width: none;
		}
	}
</style>
