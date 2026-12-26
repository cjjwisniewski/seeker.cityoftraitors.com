<script>
	import { createEventDispatcher } from 'svelte';
	import { goto } from '$app/navigation';
	import { getLanguageName, getAvailableLanguages } from '$lib/utils/languageUtils';
	import { PUBLIC_ADD_TO_SEEKING_FUNCTION_URL } from '$env/static/public';
	import { auth } from '$lib/stores/auth';
	import { fetchWithAuth } from '$lib/utils/api';
	import { parseManaCost } from '$lib/utils/cardSymbols';
	import CardText from '$lib/components/CardText.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import {
		getCardImageUri,
		normalizePrint,
		extractLocalizedCardData,
		resolvePreferredLanguage
	} from '$lib/utils/scryfallUtils';
	import {
		CONDITION_OPTIONS,
		getSetIconUrl,
		handleSetIconError,
		parseDollarsToCents
	} from '$lib/utils/seekingUtils';

	const dispatch = createEventDispatcher();

	export let cards = [];
	export let hasSearched = false;

	let selectedFinishes = {};
	let initialCaps = {};
	let initialConditions = {};
	let buttonStates = {};
	let faceIndices = {};
	let variantReqSeq = {};

	function hasMultipleImageFaces(card) {
		return !!(card?.card_faces?.[0]?.image_uris && card?.card_faces?.[1]?.image_uris);
	}

	function getActiveCardImage(card, currentPrint) {
		const faceIdx = faceIndices[card.id] || 0;
		if (faceIdx === 1 && card.card_faces?.[1]?.image_uris) {
			return getCardImageUri(card.card_faces[1]);
		}
		if (faceIdx === 0 && card.card_faces?.[0]?.image_uris) {
			return getCardImageUri(card.card_faces[0]);
		}
		return getCardImageUri(card) || currentPrint?.image_uri;
	}

	function toggleCardFace(cardId) {
		faceIndices[cardId] = faceIndices[cardId] === 1 ? 0 : 1;
		faceIndices = { ...faceIndices };
	}

	function formatCardPrice(val) {
		if (val === null || val === undefined || isNaN(Number(val))) return null;
		return `$${parseFloat(val).toFixed(2)}`;
	}

	async function handleSetDropdownOpen(card) {
		if (
			!card ||
			card.prints_loaded ||
			!card.prints_search_uri ||
			!String(card.prints_search_uri).startsWith('https://api.scryfall.com/')
		)
			return;

		try {
			const printsResponse = await fetch(card.prints_search_uri);
			if (!printsResponse.ok) return;
			const printsData = await printsResponse.json();
			if (!Array.isArray(printsData?.data)) return;

			const prints = printsData.data
				.map((print) => normalizePrint(print, card))
				.sort((a, b) => (a.set || '').localeCompare(b.set || ''));

			card.all_prints = prints;
			card.prints_loaded = true;
			sortedCards = sortedCards.map((c) => (c.id === card.id ? { ...card } : c));
		} catch (error) {
			console.error(`Error lazy-loading prints for ${card.name}:`, error);
		}
	}

	async function handleSetChange(card, newPrint) {
		if (!card || !newPrint) return;

		card.set = newPrint.set_code;
		card.collector_number = newPrint.collector_number;
		// Clear any localized upstream IDs from the previous set/printing so failed
		// language fetches can never leave stale cross-set IDs attached
		card.localized_id = null;
		card.localized_tcgplayer_id = null;
		card.localized_tcgplayer_etched_id = null;
		card.localized_cardmarket_id = null;
		card.image_uris = {
			grid: newPrint.image_uri,
			normal: newPrint.image_uri
		};

		if (faceIndices[card.id]) {
			faceIndices[card.id] = 0;
			faceIndices = { ...faceIndices };
		}

		if (!newPrint.languages_loaded && !newPrint.languages) {
			newPrint.languages = await getAvailableLanguages(
				newPrint.set_code,
				newPrint.collector_number
			);
			newPrint.languages_loaded = true;
		}
		card.available_languages = newPrint.languages;
		card.languages_loaded = true;

		card.selected_language = resolvePreferredLanguage(
			card.available_languages,
			$auth.user?.settings?.preferredLanguage
		);

		card.flavor_text = newPrint.flavor_text;
		card.oracle_text = newPrint.oracle_text;
		card.type_line = newPrint.type_line;
		card.mana_cost = newPrint.mana_cost;
		card.card_faces = newPrint.card_faces || card.card_faces;
		card.rarity = newPrint.rarity || card.rarity;
		card.artist = newPrint.artist || card.artist;
		card.prices = newPrint.prices || card.prices;
		card.power = newPrint.power ?? card.power;
		card.toughness = newPrint.toughness ?? card.toughness;
		card.loyalty = newPrint.loyalty ?? card.loyalty;
		card.printed_name = undefined;

		const preferredFinish = $auth.user?.settings?.preferredFinish || 'nonfoil';
		const availableFinishes = newPrint.finishes || [];

		if (availableFinishes.includes(preferredFinish)) {
			selectedFinishes[card.id] = preferredFinish;
		} else if (
			availableFinishes.length > 0 &&
			!availableFinishes.includes(selectedFinishes[card.id])
		) {
			selectedFinishes[card.id] = availableFinishes[0];
		}
		selectedFinishes = { ...selectedFinishes };

		if (card.selected_language === (newPrint.lang || 'en')) {
			sortedCards = sortedCards.map((c) => (c.id === card.id ? { ...card } : c));
		} else {
			await handleLanguageChange(card, card.selected_language);
		}
	}

	async function handleLanguageChange(card, language, selectEl = null) {
		if (!card || !language) return;

		const currentPrint = card.all_prints?.find(
			(p) => p.set_code === card.set && p.collector_number === card.collector_number
		);
		if (!currentPrint) {
			console.error(
				'Could not find current print for language change:',
				card.set,
				card.collector_number
			);
			return;
		}

		const prevLanguage = card.selected_language || 'en';
		const seq = (variantReqSeq[card.id] || 0) + 1;
		variantReqSeq[card.id] = seq;

		const cardUri = `https://api.scryfall.com/cards/${encodeURIComponent(currentPrint.set_code)}/${encodeURIComponent(currentPrint.collector_number)}/${encodeURIComponent(language)}`;

		try {
			const response = await fetch(cardUri);
			if (variantReqSeq[card.id] !== seq) return;
			if (!response.ok) throw new Error('Failed to fetch card data');
			const cardData = await response.json();
			if (variantReqSeq[card.id] !== seq) return;

			const localized = extractLocalizedCardData(cardData);
			if (!localized) throw new Error('No image URI found');

			const oracle_text = localized.oracle_text || currentPrint.oracle_text;
			const flavor_text = localized.flavor_text || currentPrint.flavor_text;
			const type_line = localized.type_line || currentPrint.type_line;
			const cardFaces = localized.card_faces;
			const printed_name = localized.printed_name;

			card.selected_language = language;
			card.localized_id = localized.localized_id;
			card.localized_tcgplayer_id = localized.localized_tcgplayer_id;
			card.localized_tcgplayer_etched_id = localized.localized_tcgplayer_etched_id;
			card.localized_cardmarket_id = localized.localized_cardmarket_id;
			card.image_uris = localized.image_uris;
			card.flavor_text = flavor_text;
			card.oracle_text = oracle_text;
			card.type_line = type_line;
			card.card_faces = cardFaces || currentPrint.card_faces;
			card.printed_name = printed_name;

			sortedCards = sortedCards.map((c) => {
				if (c.id === card.id) {
					return {
						...c,
						image_uris: localized.image_uris,
						selected_language: language,
						localized_id: card.localized_id,
						localized_tcgplayer_id: card.localized_tcgplayer_id,
						localized_tcgplayer_etched_id: card.localized_tcgplayer_etched_id,
						localized_cardmarket_id: card.localized_cardmarket_id,
						set: currentPrint.set_code,
						collector_number: currentPrint.collector_number,
						flavor_text,
						oracle_text,
						type_line,
						mana_cost: currentPrint.mana_cost,
						card_faces: cardFaces || currentPrint.card_faces,
						printed_name
					};
				}
				return c;
			});
		} catch (error) {
			if (variantReqSeq[card.id] !== seq) return;
			console.error('Error fetching language-specific card data:', error);
			if (selectEl) {
				selectEl.value = prevLanguage;
			}
			buttonStates[card.id] = {
				error: true,
				success: false,
				exists: false,
				message: 'Language unavailable'
			};
			buttonStates = { ...buttonStates };
			setTimeout(() => {
				if (buttonStates[card.id]?.message === 'Language unavailable') {
					buttonStates[card.id] = { error: false, success: false, exists: false };
					buttonStates = { ...buttonStates };
				}
			}, 3000);
		}
	}

	async function handleLanguageDropdownOpen(card) {
		const print = card.all_prints?.find(
			(p) => p.set_code === card.set && p.collector_number === card.collector_number
		);
		if (!print) return;

		if (!print.languages_loaded && (!print.languages || print.languages.length <= 1)) {
			print.languages = await getAvailableLanguages(print.set_code, print.collector_number);
			print.languages_loaded = true;
			card.available_languages = print.languages;
			card.languages_loaded = true;
			sortedCards = sortedCards.map((c) => (c.id === card.id ? { ...c, ...card } : c));
		} else if (card.available_languages !== print.languages) {
			card.available_languages = print.languages;
			card.languages_loaded = true;
			sortedCards = sortedCards.map((c) => (c.id === card.id ? { ...c, ...card } : c));
		}
	}

	async function handleAddToSeeking(card) {
		if (!$auth.isAuthenticated) {
			console.error('Cannot add card: User not authenticated.');
			buttonStates[card.id] = {
				error: true,
				success: false,
				exists: false,
				message: 'Login or open Demo'
			};
			buttonStates = { ...buttonStates };
			setTimeout(() => {
				buttonStates[card.id] = { error: false, success: false, exists: false };
				buttonStates = { ...buttonStates };
			}, 3000);
			return;
		}

		try {
			buttonStates[card.id] = { error: false, success: false, exists: false };
			buttonStates = { ...buttonStates };

			const currentPrint = card.all_prints?.find(
				(p) => p.set_code === card.set && p.collector_number === card.collector_number
			);
			if (!currentPrint) {
				console.error(
					'Could not find current print for adding to seeking:',
					card.set,
					card.collector_number
				);
				buttonStates[card.id] = {
					error: true,
					success: false,
					exists: false,
					message: 'Invalid print'
				};
				buttonStates = { ...buttonStates };
				setTimeout(() => {
					buttonStates[card.id] = { error: false, success: false, exists: false };
					buttonStates = { ...buttonStates };
				}, 3000);
				return;
			}

			const targetLang = (card.selected_language || 'en').toLowerCase();
			const baseLang = (currentPrint.lang || 'en').toLowerCase();
			const useBaseIds = targetLang === baseLang;

			const selectedFinish = selectedFinishes[card.id] || 'nonfoil';
			const cardPrices = card?.prices;
			const hasCardPrice = Boolean(
				cardPrices &&
					(cardPrices.usd ||
						cardPrices.usd_foil ||
						cardPrices.usd_etched ||
						cardPrices.eur ||
						cardPrices.eur_foil)
			);
			const rawParsedCap = parseDollarsToCents(initialCaps[card.id]);
			const parsedMaxPriceCap = Number.isNaN(rawParsedCap) ? null : rawParsedCap;
			const chosenMinCond = String(initialConditions[card.id] || '').trim() || null;

			const payload = {
				id: useBaseIds
					? currentPrint.id || card.id || crypto.randomUUID()
					: card.localized_id || crypto.randomUUID(),
				name: card.name,
				set_code: card.set,
				set_name: currentPrint.set || card.set_name,
				collector_number: card.collector_number,
				language: card.selected_language || 'en',
				oracle_id:
					card.oracle_id ||
					currentPrint.oracle_id ||
					card.card_faces?.[0]?.oracle_id ||
					currentPrint.card_faces?.[0]?.oracle_id,
				image_uri: getCardImageUri(card) || currentPrint.image_uri,
				timestamp: new Date().toISOString(),
				finish: selectedFinish,
				max_price_cap: parsedMaxPriceCap,
				min_condition: chosenMinCond,
				tcgplayer_id:
					selectedFinish === 'etched'
						? useBaseIds
							? currentPrint.tcgplayer_etched_id || null
							: card.localized_tcgplayer_etched_id || null
						: useBaseIds
							? currentPrint.tcgplayer_id || null
							: card.localized_tcgplayer_id || null,
				cardmarket_id: useBaseIds
					? currentPrint.cardmarket_id || null
					: card.localized_cardmarket_id || null,
				...($auth.isDemo
					? { demo_scryfall_prices: hasCardPrice ? cardPrices : currentPrint.prices || null }
					: {})
			};

			const response = await fetchWithAuth(PUBLIC_ADD_TO_SEEKING_FUNCTION_URL, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(payload)
			});

			if (!response) {
				console.warn('Add to seeking aborted because fetchWithAuth triggered a redirect.');
				buttonStates[card.id] = {
					error: true,
					success: false,
					exists: false,
					message: 'Auth failed'
				};
				buttonStates = { ...buttonStates };
				setTimeout(() => {
					buttonStates[card.id] = { error: false, success: false, exists: false };
					buttonStates = { ...buttonStates };
				}, 3000);
				return;
			}

			const result = await response.json();

			if (response.status === 409) {
				buttonStates[card.id] = { error: false, success: false, exists: true };
				buttonStates = { ...buttonStates };

				setTimeout(() => {
					buttonStates[card.id] = { error: false, success: false, exists: false };
					buttonStates = { ...buttonStates };
				}, 3000);
				return;
			}

			if (response.status === 403 && result.error === 'ACCOUNT_BANNED') {
				buttonStates[card.id] = {
					error: true,
					success: false,
					exists: false,
					message: 'Suspended'
				};
				buttonStates = { ...buttonStates };

				setTimeout(() => {
					buttonStates[card.id] = { error: false, success: false, exists: false };
					buttonStates = { ...buttonStates };
				}, 4000);
				return;
			}

			if (response.status === 403 && result.error === 'LIMIT_REACHED') {
				buttonStates[card.id] = {
					error: true,
					success: false,
					exists: false,
					message: 'Limit reached'
				};
				buttonStates = { ...buttonStates };

				setTimeout(() => {
					buttonStates[card.id] = { error: false, success: false, exists: false };
					buttonStates = { ...buttonStates };
				}, 3000);
				return;
			}

			if (!response.ok) {
				throw new Error(`Failed to add card: ${result.message || `HTTP ${response.status}`}`);
			}

			buttonStates[card.id] = { error: false, success: true, exists: false };
			buttonStates = { ...buttonStates };

			setTimeout(() => {
				buttonStates[card.id] = { error: false, success: false, exists: false };
				buttonStates = { ...buttonStates };
			}, 3000);

			dispatch('cardAdded', result);
		} catch (error) {
			console.error('Error adding card to seeking list:', error);
			buttonStates[card.id] = { error: true, success: false, exists: false, message: 'Add failed' };
			buttonStates = { ...buttonStates };

			setTimeout(() => {
				buttonStates[card.id] = { error: false, success: false, exists: false };
				buttonStates = { ...buttonStates };
			}, 3000);
		}
	}

	function handleFinishChange(cardId, finish) {
		selectedFinishes[cardId] = finish;
		selectedFinishes = { ...selectedFinishes };
	}

	const languageFetchPromises = new Map();

	async function ensureCardLanguages(card) {
		if (!card || !card.set || !card.collector_number) return;
		if (card.languages_loaded || (card.available_languages && card.available_languages.length > 1))
			return;
		const key = `${card.id || ''}:${card.set}:${card.collector_number}`;
		if (languageFetchPromises.has(key)) return;

		const fetchPromise = (async () => {
			try {
				const langs = await getAvailableLanguages(card.set, card.collector_number);
				if (langs && langs.length > 0) {
					card.available_languages = langs;
					card.languages_loaded = true;
					const currentPrint = card.all_prints?.find(
						(p) => p.set_code === card.set && p.collector_number === card.collector_number
					);
					if (currentPrint) {
						currentPrint.languages = langs;
						currentPrint.languages_loaded = true;
					}

					const preferredLang = $auth.user?.settings?.preferredLanguage || 'en';
					if (!card.selected_language || card.selected_language === 'en') {
						if (langs.includes(preferredLang) && preferredLang !== 'en') {
							card.selected_language = preferredLang;
							await handleLanguageChange(card, preferredLang);
						}
					}
					sortedCards = sortedCards.map((c) => (c.id === card.id ? { ...c, ...card } : c));
				} else {
					languageFetchPromises.delete(key);
				}
			} catch (err) {
				languageFetchPromises.delete(key);
				console.error('Error ensuring card languages:', err);
			}
		})();

		languageFetchPromises.set(key, fetchPromise);
	}

	$: sortedCards = cards.map((card) => {
		if (!card.all_prints) return card;

		return {
			...card,
			all_prints: [...card.all_prints].sort((a, b) => (a.set || '').localeCompare(b.set || ''))
		};
	});

	$: {
		// Only eagerly resolve languages for the first 12 cards (matching CardSearchForm);
		// remaining cards resolve lazily on hover/focus to avoid Scryfall N+1 rate-limit storms.
		if (sortedCards && sortedCards.length > 0) {
			for (const card of sortedCards.slice(0, 12)) {
				if (
					!card.languages_loaded &&
					(!card.available_languages || card.available_languages.length <= 1)
				) {
					ensureCardLanguages(card);
				}
			}
		}
	}

	$: {
		const preferredFinish = $auth.user?.settings?.preferredFinish || 'nonfoil';
		let finishesUpdated = false;
		if (sortedCards) {
			for (const card of sortedCards) {
				const currentPrint = card.all_prints?.find(
					(p) => p.set_code === card.set && p.collector_number === card.collector_number
				);
				if (!selectedFinishes[card.id] && currentPrint?.finishes) {
					const availableFinishes = currentPrint.finishes;
					if (availableFinishes.includes(preferredFinish)) {
						selectedFinishes[card.id] = preferredFinish;
					} else if (availableFinishes.length > 0) {
						selectedFinishes[card.id] = availableFinishes[0];
					} else {
						selectedFinishes[card.id] = 'nonfoil';
					}
					finishesUpdated = true;
				}
			}
		}
		if (finishesUpdated) {
			selectedFinishes = { ...selectedFinishes };
		}
	}
</script>

<div class="card-list">
	{#if sortedCards?.length > 0}
		<div class="cards-list">
			{#each sortedCards as card (card.id)}
				{@const currentPrint = card.all_prints?.find(
					(p) => p.set_code === card.set && p.collector_number === card.collector_number
				)}
				{@const cardImageUri = getActiveCardImage(card, currentPrint)}
				{@const currentPrices = currentPrint?.prices || card.prices}

				<!-- svelte-ignore a11y-no-static-element-interactions -->
				<div
					class="card-item"
					on:mouseenter={() => ensureCardLanguages(card)}
					on:focusin={() => ensureCardLanguages(card)}
				>
					<div class="card-image-section">
						<div class="card-image-container">
							{#if cardImageUri}
								<img src={cardImageUri} alt={card.name} class="card-image" loading="lazy" />
							{/if}
							{#if hasMultipleImageFaces(card)}
								<button
									type="button"
									class="flip-badge-btn"
									on:click={() => toggleCardFace(card.id)}
									title="Flip card to view opposite face"
								>
									<Icon name="refresh" />
									<span>{faceIndices[card.id] === 1 ? 'Front Face' : 'Back Face'}</span>
								</button>
							{/if}
						</div>

						<div class="card-print-controls">
							{#if card.all_prints}
								<div class="select-wrapper">
									<Icon name="layers" class="select-icon" />
									<select
										value="{card.set}|{card.collector_number}"
										on:focus={() => handleSetDropdownOpen(card)}
										on:change={(e) => {
											const [set_code, collector_number] = e.target.value.split('|');
											const newPrint = card.all_prints.find(
												(p) => p.set_code === set_code && p.collector_number === collector_number
											);
											if (newPrint) handleSetChange(card, newPrint);
										}}
										aria-label="Select card set and printing"
									>
										<option value="">Select a print...</option>
										{#each [...new Map(card.all_prints
													.filter((p) => p?.set_code && p?.set && p?.collector_number)
													.map( (p) => [`${p.set_code}|${p.collector_number}`, p] )).values()] as print}
											<option value="{print.set_code}|{print.collector_number}">
												{print.set} ({print.collector_number})
											</option>
										{/each}
									</select>
								</div>
							{/if}

							{#if card.available_languages?.length > 1}
								<div class="select-wrapper">
									<Icon name="globe" class="select-icon" />
									<select
										id="language-{card.id}"
										value={card.selected_language || 'en'}
										on:focus={() => handleLanguageDropdownOpen(card)}
										on:change={(e) =>
											handleLanguageChange(card, e.currentTarget.value, e.currentTarget)}
										aria-label="Select card language"
									>
										{#each card.available_languages as lang}
											<option value={lang}>
												{getLanguageName(lang)}
											</option>
										{/each}
									</select>
								</div>
							{/if}

							<div class="finish-buttons" role="group" aria-label="Select card finish">
								<button
									type="button"
									class="finish-toggle-btn"
									class:selected={selectedFinishes[card.id] === 'nonfoil'}
									disabled={currentPrint?.finishes && !currentPrint.finishes.includes('nonfoil')}
									on:click={() => handleFinishChange(card.id, 'nonfoil')}
								>
									Nonfoil
								</button>
								<button
									type="button"
									class="finish-toggle-btn foil-option"
									class:selected={selectedFinishes[card.id] === 'foil'}
									disabled={currentPrint?.finishes && !currentPrint.finishes.includes('foil')}
									on:click={() => handleFinishChange(card.id, 'foil')}
								>
									<span>Foil</span>
								</button>
								{#if currentPrint?.finishes?.includes('etched')}
									<button
										type="button"
										class="finish-toggle-btn foil-option"
										class:selected={selectedFinishes[card.id] === 'etched'}
										on:click={() => handleFinishChange(card.id, 'etched')}
									>
										<span>Etched</span>
									</button>
								{/if}
							</div>

							{#if $auth.isAuthenticated}
								<div class="initial-prefs-grid">
									<div class="pref-field">
										<label class="pref-label" for="cap-{card.id}">Max Cap</label>
										<div class="cap-input-group">
											<span class="cap-prefix">$</span>
											<input
												id="cap-{card.id}"
												type="number"
												step="0.01"
												min="0"
												class="initial-cap-input"
												placeholder="None"
												aria-label="Optional max price cap in USD"
												title="Optional max price cap ($)"
												bind:value={initialCaps[card.id]}
											/>
										</div>
									</div>
									<div class="pref-field">
										<label class="pref-label" for="cond-{card.id}">Min Cond</label>
										<select
											id="cond-{card.id}"
											class="initial-cond-select"
											aria-label="Optional minimum condition"
											title="Optional minimum condition override"
											bind:value={initialConditions[card.id]}
										>
											<option value="">Default</option>
											{#each CONDITION_OPTIONS as opt (opt.value)}
												<option value={opt.value}>{opt.shortLabel}</option>
											{/each}
										</select>
									</div>
								</div>
							{/if}

							<button
								class="add-to-seeking-btn
										{buttonStates[card.id]?.error ? 'error' : ''}
										{buttonStates[card.id]?.success ? 'success' : ''}
										{buttonStates[card.id]?.exists ? 'exists' : ''}"
								on:click={() => {
									if (!$auth.isAuthenticated) {
										goto('/login');
										return;
									}
									handleAddToSeeking(card);
								}}
								disabled={!card.set || !card.collector_number}
								title={!$auth.isAuthenticated
									? 'Sign in to track this card'
									: !card.set || !card.collector_number
										? 'Select a print first'
										: 'Add to Seeking List'}
							>
								{#if !$auth.isAuthenticated}
									<Icon name="log-in" />
									<span>Sign in to Seek</span>
								{:else if buttonStates[card.id]?.error}
									<Icon name="alert-triangle" />
									<span
										>Error {buttonStates[card.id]?.message
											? `(${buttonStates[card.id].message})`
											: ''}</span
									>
								{:else if buttonStates[card.id]?.success}
									<Icon name="check-circle" />
									<span>Added to Seeking</span>
								{:else if buttonStates[card.id]?.exists}
									<Icon name="check" />
									<span>Already in Seeking</span>
								{:else}
									<Icon name="plus" />
									<span>Add to Seeking</span>
								{/if}
							</button>
						</div>
					</div>

					<div class="card-details">
						<div class="card-header-bar">
							<div class="title-and-mana">
								<h3 class="card-name">{card.printed_name || card.name}</h3>
								{#if card.mana_cost}
									<div class="mana-cost-display">
										{#each parseManaCost(card.mana_cost) as m}
											{#if m.type === 'symbol'}
												<img
													class="mana-symbol-svg"
													src={m.svg}
													alt={m.raw}
													title={m.raw}
													loading="lazy"
												/>
											{:else}
												<span class="mana-separator">{m.value}</span>
											{/if}
										{/each}
									</div>
								{/if}
							</div>

							<div class="header-badges">
								{#if card.rarity}
									<span class="rarity-badge {card.rarity.toLowerCase()}">{card.rarity}</span>
								{/if}
								{#if card.set}
									<span class="set-badge" title={currentPrint?.set || card.set_name || card.set}>
										{#key card.set}
											<img
												src={getSetIconUrl(card.set)}
												alt=""
												class="set-icon"
												on:error={handleSetIconError}
											/>
										{/key}
										<span>{card.set.toUpperCase()} #{card.collector_number}</span>
									</span>
								{/if}
								{#if currentPrices?.usd}
									<span class="price-pill" title="Estimated Regular Market Price">
										<Icon name="tag" />
										<span>{formatCardPrice(currentPrices.usd)}</span>
									</span>
								{/if}
								{#if currentPrices?.usd_foil}
									<span class="price-pill foil-price" title="Estimated Foil Market Price">
										<span>Foil {formatCardPrice(currentPrices.usd_foil)}</span>
									</span>
								{/if}
								{#if currentPrices?.usd_etched}
									<span class="price-pill foil-price" title="Estimated Etched Market Price">
										<span>Etched {formatCardPrice(currentPrices.usd_etched)}</span>
									</span>
								{/if}
							</div>
						</div>

						<div class="card-content-body">
							{#if card.card_faces && card.card_faces.length > 1}
								<div class="faces-grid">
									{#each card.card_faces as face}
										<div class="face-panel">
											<div class="face-header-line">
												<div class="face-title-group">
													<span class="face-name">{face.name || face.printed_name}</span>
													{#if face.type_line || face.printed_type_line}
														<span class="face-type-sep">•</span>
														<span class="face-type">{face.type_line || face.printed_type_line}</span
														>
													{/if}
												</div>
												{#if face.mana_cost}
													<div class="face-mana-row">
														{#each parseManaCost(face.mana_cost) as m}
															{#if m.type === 'symbol'}
																<img
																	class="mana-symbol-svg small"
																	src={m.svg}
																	alt={m.raw}
																	title={m.raw}
																	loading="lazy"
																/>
															{:else}
																<span class="mana-separator">{m.value}</span>
															{/if}
														{/each}
													</div>
												{/if}
											</div>

											{#if face.oracle_text || face.printed_text}
												<CardText
													text={face.oracle_text || face.printed_text}
													className="face-oracle-text"
												/>
											{/if}

											{#if face.flavor_text}
												<p class="face-flavor-text">{face.flavor_text}</p>
											{/if}

											{#if face.power !== undefined && face.power !== null && face.power !== ''}
												<div class="stats-row">
													<span class="pt-pill">{face.power}/{face.toughness}</span>
												</div>
											{:else if face.loyalty}
												<div class="stats-row">
													<span class="loyalty-pill"
														><Icon name="shield-halved" /> Loyalty: {face.loyalty}</span
													>
												</div>
											{/if}
										</div>
									{/each}
								</div>
							{:else}
								<div class="single-card-body">
									<p class="type-line-text">{card.type_line}</p>

									{#if card.oracle_text}
										<CardText text={card.oracle_text} className="oracle-text-display" />
									{/if}

									{#if card.flavor_text}
										<p class="flavor-text-display">{card.flavor_text}</p>
									{/if}

									{#if card.power !== undefined && card.power !== null && card.power !== ''}
										<div class="stats-row">
											<span class="pt-pill">{card.power}/{card.toughness}</span>
										</div>
									{:else if card.loyalty}
										<div class="stats-row">
											<span class="loyalty-pill"
												><Icon name="shield-halved" /> Loyalty: {card.loyalty}</span
											>
										</div>
									{/if}
								</div>
							{/if}

							{#if card.artist}
								<div class="artist-line">
									<Icon name="palette" />
									<span>Illustrated by <strong>{card.artist}</strong></span>
								</div>
							{/if}
						</div>
					</div>
				</div>
			{/each}
		</div>
	{:else if hasSearched}
		<div class="no-results-card">
			<p class="no-results-title">No cards found matching your search</p>
			<span class="no-results-hint"
				>Check for typos or try searching with card names like <em>Fire // Ice</em> or
				<em>Black Lotus</em>.</span
			>
		</div>
	{/if}
</div>

<style>
	.card-list {
		width: 100%;
		margin: 1.25rem auto 3rem auto;
		padding: 0;
		box-sizing: border-box;
	}

	.cards-list {
		display: flex;
		flex-direction: column;
		gap: 1.15rem;
	}

	.card-item {
		display: grid;
		grid-template-columns: 196px minmax(0, 1fr) 264px;
		gap: 1.35rem;
		align-items: start;
		padding: 1.15rem;
		background: var(--color-bg-elevated);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-sm);
		border: 1px solid var(--color-border);
		transition:
			box-shadow var(--transition-fast),
			border-color var(--transition-fast);
		text-align: left;
	}

	.card-item:hover {
		box-shadow: var(--shadow-md);
		border-color: var(--color-border-hover);
	}

	/* Promote image & controls to direct grid columns on desktop */
	.card-image-section {
		display: contents;
	}

	.card-image-container {
		grid-column: 1;
		grid-row: 1;
		position: relative;
		width: 100%;
		border-radius: 4.75%;
		overflow: hidden;
		box-shadow: var(--shadow-md);
		background: var(--color-bg-secondary);
	}

	.card-image {
		width: 100%;
		height: auto;
		display: block;
		transition: transform var(--transition-normal);
	}

	.flip-badge-btn {
		position: absolute;
		bottom: 8px;
		right: 8px;
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.3rem 0.6rem;
		border-radius: var(--radius-xs);
		background: var(--color-backdrop);
		color: var(--color-text-on-primary);
		border: 1px solid var(--color-border);
		font-size: 0.72rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.flip-badge-btn:hover {
		background: var(--color-primary);
		border-color: var(--color-primary);
	}

	.card-print-controls {
		grid-column: 3;
		grid-row: 1;
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		width: 100%;
		padding-left: 0.25rem;
		box-sizing: border-box;
		align-self: stretch;
	}

	.select-wrapper {
		position: relative;
		width: 100%;
		display: flex;
		align-items: center;
	}

	.select-wrapper :global(.select-icon) {
		position: absolute;
		left: 0.75rem;
		font-size: 0.85rem;
		color: var(--color-text-muted);
		pointer-events: none;
	}

	.select-wrapper select {
		width: 100%;
		padding: 0.5rem 0.75rem 0.5rem 2.1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.85rem;
		font-weight: 500;
		outline: none;
		cursor: pointer;
		transition:
			border-color var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.select-wrapper select:hover {
		border-color: var(--color-border-hover);
	}

	.select-wrapper select:focus {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	/* Center: Card details */
	.card-details {
		grid-column: 2;
		grid-row: 1;
		display: flex;
		flex-direction: column;
		min-width: 0;
		align-self: stretch;
	}

	.card-header-bar {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 1rem;
		padding-bottom: 0.75rem;
		flex-wrap: wrap;
	}

	.title-and-mana {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.card-name {
		margin: 0;
		font-size: 1.35rem;
		font-weight: 700;
		color: var(--color-text-primary);
		letter-spacing: -0.01em;
	}

	.mana-cost-display {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		flex-wrap: wrap;
	}

	.mana-symbol-svg {
		width: 19px;
		height: 19px;
		border-radius: 50%;
		filter: drop-shadow(-1px 1px 0 rgba(0, 0, 0, 0.75));
		vertical-align: middle;
		display: inline-block;
		flex-shrink: 0;
		transition: transform var(--transition-fast);
	}

	.mana-symbol-svg:hover {
		transform: scale(1.15);
	}

	.mana-symbol-svg.small {
		width: 16px;
		height: 16px;
	}

	.mana-separator {
		font-size: 0.85rem;
		font-weight: 700;
		color: var(--color-text-muted);
		padding: 0 0.15rem;
	}

	.header-badges {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.rarity-badge {
		padding: 0.18rem 0.5rem;
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}

	.rarity-badge.mythic {
		background: var(--color-mythic-bg);
		color: var(--color-mythic);
		border: 1px solid var(--color-mythic-border);
	}
	.rarity-badge.rare {
		background: var(--color-etherium-bg);
		color: var(--color-etherium);
		border: 1px solid var(--color-etherium-border);
	}
	.rarity-badge.uncommon {
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border: 1px solid var(--color-primary-border);
	}
	.rarity-badge.common {
		background: var(--color-bg-secondary);
		color: var(--color-text-secondary);
		border: 1px solid var(--color-border);
	}

	.set-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.18rem 0.5rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		font-family: var(--font-mono);
		font-size: 0.72rem;
		font-weight: 500;
		color: var(--color-text-secondary);
	}

	.set-icon {
		width: 14px;
		height: 14px;
		object-fit: contain;
		display: inline-block;
	}

	.price-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		padding: 0.18rem 0.5rem;
		border-radius: var(--radius-xs);
		background: var(--color-success-bg);
		border: 1px solid var(--color-success-border);
		color: var(--color-success);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.73rem;
		font-weight: 600;
	}

	.price-pill.foil-price {
		background: var(--color-etherium-bg);
		border-color: var(--color-etherium-border);
		color: var(--color-etherium);
	}

	/* Card content body */
	.card-content-body {
		padding: 1rem 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		flex: 1;
	}

	.type-line-text {
		margin: 0;
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--color-text-secondary);
	}

	:global(.oracle-text-display) {
		margin: 0;
		font-size: 0.9rem;
		line-height: 1.55;
		color: var(--color-text-primary);
	}

	.flavor-text-display {
		margin: 0;
		font-size: 0.85rem;
		font-style: italic;
		line-height: 1.45;
		color: var(--color-text-muted);
	}

	.stats-row {
		display: flex;
		justify-content: flex-end;
		margin-top: 0.25rem;
	}

	.pt-pill,
	.loyalty-pill {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.25rem 0.65rem;
		border-radius: var(--radius-sm);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
		font-size: 0.85rem;
		font-weight: 700;
	}

	/* Faces Grid for Multi-Face & Split Cards */
	.faces-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
		gap: 0.85rem;
	}

	.face-panel {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 0.85rem 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.face-header-line {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.5rem;
		padding-bottom: 0.4rem;
		border-bottom: 1px solid var(--color-border-light, var(--color-border));
		flex-wrap: wrap;
	}

	.face-title-group {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		flex-wrap: wrap;
	}

	.face-name {
		font-weight: 700;
		font-size: 0.95rem;
		color: var(--color-text-primary);
	}

	.face-type-sep {
		color: var(--color-text-muted);
		font-size: 0.75rem;
	}

	.face-type {
		font-size: 0.85rem;
		font-weight: 500;
		color: var(--color-text-secondary);
	}

	.face-mana-row {
		display: inline-flex;
		align-items: center;
		gap: 0.15rem;
	}

	:global(.face-oracle-text) {
		margin: 0;
		font-size: 0.85rem;
		line-height: 1.5;
		color: var(--color-text-primary);
	}

	.face-flavor-text {
		margin: 0;
		font-size: 0.8rem;
		font-style: italic;
		color: var(--color-text-muted);
		line-height: 1.4;
	}

	.artist-line {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.8rem;
		color: var(--color-text-muted);
		margin-top: auto;
		padding-top: 0.4rem;
	}

	.artist-line strong {
		color: var(--color-text-secondary);
	}

	/* Left rail tracking controls */
	.finish-buttons {
		display: flex;
		width: 100%;
		box-sizing: border-box;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 2px;
		gap: 2px;
	}

	.finish-toggle-btn {
		flex: 1;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		height: 30px;
		padding: 0 0.5rem;
		border: none;
		background: transparent;
		color: var(--color-text-secondary);
		font-size: 0.8rem;
		font-weight: 600;
		border-radius: var(--radius-xs);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	.finish-toggle-btn:hover:not(:disabled) {
		color: var(--color-text-primary);
		background: var(--color-bg-hover);
	}

	.finish-toggle-btn.selected {
		background: var(--color-primary-alpha);
		color: var(--color-primary);
	}

	.finish-toggle-btn.foil-option.selected {
		background: var(--color-etherium-bg);
		color: var(--color-etherium);
	}

	.finish-toggle-btn:disabled {
		opacity: 0.4;
		cursor: not-allowed;
		text-decoration: line-through;
	}

	.initial-prefs-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 0.5rem;
		width: 100%;
	}

	.pref-field {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		min-width: 0;
	}

	.pref-label {
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-muted);
	}

	.cap-input-group {
		display: flex;
		align-items: center;
		height: 36px;
		width: 100%;
		box-sizing: border-box;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		padding: 0 0.5rem;
		gap: 0.25rem;
		transition: border-color var(--transition-fast);
	}

	.cap-input-group:focus-within {
		border-color: var(--color-primary);
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.cap-prefix {
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--color-text-muted);
		user-select: none;
	}

	.initial-cap-input {
		width: 100%;
		min-width: 0;
		border: none;
		background: transparent;
		color: var(--color-text-primary);
		font-size: 0.84rem;
		padding: 0;
		outline: none;
	}

	.initial-cond-select {
		height: 36px;
		width: 100%;
		min-width: 0;
		box-sizing: border-box;
		padding: 0 0.5rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.84rem;
		cursor: pointer;
	}

	.add-to-seeking-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		width: 100%;
		height: 38px;
		padding: 0 1rem;
		margin-top: 0.1rem;
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border: 1px solid var(--color-primary-border);
		border-radius: var(--radius-sm);
		font-size: 0.86rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
		white-space: nowrap;
	}

	.add-to-seeking-btn:hover:not(:disabled) {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.add-to-seeking-btn:disabled {
		background: var(--color-bg-secondary);
		border-color: var(--color-border);
		color: var(--color-disabled);
		cursor: not-allowed;
		opacity: 0.7;
	}

	.add-to-seeking-btn.error {
		background: var(--color-error-bg);
		border-color: var(--color-error-border);
		color: var(--color-error);
	}

	.add-to-seeking-btn.success {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
		color: var(--color-success);
	}

	.add-to-seeking-btn.exists {
		background: var(--color-warning-bg);
		border-color: var(--color-warning-border);
		color: var(--color-warning);
	}

	/* Empty state */
	.no-results-card {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 2.25rem 1.75rem;
		text-align: center;
		box-shadow: var(--shadow-sm);
		max-width: 520px;
		margin: 2rem auto;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
	}

	.no-results-title {
		margin: 0;
		font-size: 1.1rem;
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.no-results-hint {
		font-size: 0.85rem;
		color: var(--color-text-muted);
	}

	@media (max-width: 860px) {
		.card-item {
			display: flex;
			flex-direction: column;
			gap: 1.1rem;
			padding: 1.15rem;
		}

		.card-image-section {
			display: contents;
		}

		.card-image-container {
			order: 1;
			max-width: 230px;
			margin: 0 auto;
		}

		.card-details {
			order: 2;
		}

		.card-print-controls {
			order: 3;
			padding-left: 0;
			padding-top: 0.5rem;
		}

		.card-header-bar {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.5rem;
		}

		.cap-input-group,
		.initial-cond-select {
			height: 40px;
		}
	}
</style>
