<script>
	import { focusTrap } from '$lib/actions/focusTrap';
	import { fetchWithAuth } from '$lib/utils/api';
	import { getLanguageName } from '$lib/utils/languageUtils';
	import { PUBLIC_UPDATE_SEEKING_CARD_FUNCTION_URL } from '$env/static/public';
	import {
		getCardKey,
		getWebpImageUri,
		extractScryfallImage,
		formatMinConditionLabel,
		getCardCooldownRemainingSec,
		formatRelativeTime,
		formatCooldownRemaining
	} from '$lib/utils/seekingUtils';
	import Icon from '$lib/components/Icon.svelte';

	export let show = false;
	export let card = null;
	export let cards = [];
	export let accountMinCondition = 'ANY';
	export let canManualCheckStock = false;
	export let isAdmin = false;
	export let checkingStockCardKeys = new Set();
	export let nowTick = Date.now();
	export let onClose = () => {};
	export let onCardUpdated = () => {};
	export let onManualStockCheck = () => {};

	let maxPriceInput = '';
	let minConditionInput = '';
	let isSavingSettings = false;
	let editLanguageInput = 'en';
	let editFinishInput = 'nonfoil';
	let editPreviewImageUri = '';
	let editAvailableLanguages = ['en'];
	let editLanguageImageMap = {};
	let editLanguageMetaMap = {};
	let editAvailableFinishes = ['nonfoil', 'foil'];
	let isLoadingCardPrintInfo = false;
	let settingsModalError = null;
	let lastInitializedKey = '';
	let printVariantsRequestId = 0;

	$: if (show && card) {
		const key = getCardKey(card);
		if (key !== lastInitializedKey) {
			lastInitializedKey = key;
			initModalFromCard(card);
		}
	} else if (!show) {
		lastInitializedKey = '';
		printVariantsRequestId++;
	}

	function initModalFromCard(targetCard) {
		const currentLang = String(targetCard.language || 'en').toLowerCase();
		const currentFinish = String(targetCard.finish || 'nonfoil').toLowerCase();
		editLanguageInput = currentLang;
		editFinishInput = currentFinish;
		editPreviewImageUri = targetCard.image_uri || '';
		editAvailableLanguages = [currentLang];
		editLanguageImageMap = { [currentLang]: targetCard.image_uri || '' };
		editAvailableFinishes = ['nonfoil', 'foil'];
		settingsModalError = null;
		maxPriceInput =
			targetCard.max_price_cap !== null && targetCard.max_price_cap !== undefined
				? (targetCard.max_price_cap / 100).toFixed(2)
				: '';
		minConditionInput = targetCard.min_condition
			? String(targetCard.min_condition).toUpperCase()
			: '';
		loadCardPrintVariants(targetCard);
	}

	$: isEditVariantChanged =
		card !== null &&
		(editLanguageInput.toLowerCase() !== String(card.language || 'en').toLowerCase() ||
			editFinishInput.toLowerCase() !== String(card.finish || 'nonfoil').toLowerCase());

	$: isEditVariantDuplicate =
		isEditVariantChanged &&
		card !== null &&
		cards.some(
			(c) =>
				c.set_code.toLowerCase() === card.set_code.toLowerCase() &&
				String(c.collector_number) === String(card.collector_number) &&
				String(c.language || 'en').toLowerCase() === editLanguageInput.toLowerCase() &&
				String(c.finish || 'nonfoil').toLowerCase() === editFinishInput.toLowerCase()
		);

	async function loadCardPrintVariants(targetCard) {
		const reqId = ++printVariantsRequestId;
		if (
			!targetCard ||
			!targetCard.set_code ||
			!targetCard.collector_number ||
			targetCard.collector_number === 'N/A'
		) {
			isLoadingCardPrintInfo = false;
			return;
		}
		isLoadingCardPrintInfo = true;
		try {
			const url = `https://api.scryfall.com/cards/search?q=cn%3A${encodeURIComponent(targetCard.collector_number)}+set%3A${encodeURIComponent(targetCard.set_code)}&include_multilingual=true&unique=prints`;
			const res = await fetch(url);
			if (reqId !== printVariantsRequestId) return;
			if (!res.ok) return;
			const data = await res.json();
			if (reqId !== printVariantsRequestId) return;
			const prints = data.data || [];
			if (prints.length === 0) return;

			const langs = [];
			const imgMap = { ...editLanguageImageMap };
			const metaMap = {};
			const finishesSet = new Set();

			for (const p of prints) {
				if (p.lang) {
					const code = p.lang.toLowerCase();
					if (!langs.includes(code)) {
						langs.push(code);
					}
					const img = extractScryfallImage(p);
					if (img) {
						imgMap[code] = img;
					}
					metaMap[code] = {
						id: p.id || null,
						tcgplayer_id: p.tcgplayer_id ?? null,
						tcgplayer_etched_id: p.tcgplayer_etched_id ?? null,
						cardmarket_id: p.cardmarket_id ?? null
					};
				}
				if (Array.isArray(p.finishes)) {
					if (p.finishes.includes('nonfoil')) finishesSet.add('nonfoil');
					if (p.finishes.includes('foil')) finishesSet.add('foil');
					if (p.finishes.includes('etched')) finishesSet.add('etched');
				}
			}

			const currentLang = String(targetCard.language || 'en').toLowerCase();
			if (!langs.includes(currentLang)) {
				langs.unshift(currentLang);
			}
			const currentFinish = String(targetCard.finish || 'nonfoil').toLowerCase();
			finishesSet.add(currentFinish);

			editAvailableLanguages = langs;
			editLanguageImageMap = imgMap;
			editLanguageMetaMap = metaMap;
			editAvailableFinishes = Array.from(finishesSet);
			if (imgMap[editLanguageInput]) {
				editPreviewImageUri = imgMap[editLanguageInput];
			}
		} catch (e) {
			if (reqId !== printVariantsRequestId) return;
			console.warn('Could not load multilingual print variants from Scryfall:', e);
		} finally {
			if (reqId === printVariantsRequestId) {
				isLoadingCardPrintInfo = false;
			}
		}
	}

	function handleEditLanguageChange() {
		if (editLanguageImageMap[editLanguageInput]) {
			editPreviewImageUri = editLanguageImageMap[editLanguageInput];
		}
	}

	async function handleUpdateSettings() {
		if (!card || isEditVariantDuplicate) return;
		isSavingSettings = true;
		settingsModalError = null;

		try {
			let max_price_cap = null;
			if (
				maxPriceInput !== null &&
				maxPriceInput !== undefined &&
				String(maxPriceInput).trim() !== ''
			) {
				max_price_cap = Math.round(parseFloat(maxPriceInput) * 100);
				if (isNaN(max_price_cap) || max_price_cap < 0) throw new Error('Invalid price cap format.');
			}

			const min_condition = minConditionInput ? minConditionInput : null;
			const variantMeta = editLanguageMetaMap[editLanguageInput] || null;
			const sameLangAsSaved = editLanguageInput === card.language;
			let resolvedTcgId = null;
			if (variantMeta) {
				const rawTcgId =
					editFinishInput === 'etched' ? variantMeta.tcgplayer_etched_id : variantMeta.tcgplayer_id;
				resolvedTcgId = rawTcgId ?? null;
			} else if (
				sameLangAsSaved &&
				(editFinishInput === card.finish ||
					(editFinishInput !== 'etched' && card.finish !== 'etched'))
			) {
				resolvedTcgId = card.tcgplayer_id ?? null;
			}
			const resolvedCmId = variantMeta
				? (variantMeta.cardmarket_id ?? null)
				: sameLangAsSaved
					? (card.cardmarket_id ?? null)
					: null;

			const requestBody = {
				partitionKey: card.set_code,
				rowKey: `${card.collector_number}_${card.language}_${card.finish}`,
				max_price_cap: max_price_cap,
				min_condition: min_condition,
				new_language: editLanguageInput,
				new_finish: editFinishInput,
				new_image_uri: editPreviewImageUri || card.image_uri,
				tcgplayer_id: resolvedTcgId,
				cardmarket_id: resolvedCmId
			};

			const response = await fetchWithAuth(PUBLIC_UPDATE_SEEKING_CARD_FUNCTION_URL, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(requestBody)
			});

			if (!response) {
				settingsModalError = 'Authentication failed while updating card settings.';
				return;
			}

			let result = null;
			try {
				result = await response.json();
			} catch (e) {
				result = null;
			}

			if (!response.ok) {
				throw new Error(result?.message || `Failed to update card (Status ${response.status})`);
			}

			const hasResTcg = result?.tcgplayer_id !== undefined;
			const updatedTcgId = hasResTcg ? result.tcgplayer_id : resolvedTcgId;
			const hasResCm = result?.cardmarket_id !== undefined;
			const updatedCmId = hasResCm ? result.cardmarket_id : resolvedCmId;

			const oldKey = getCardKey(card);
			const updatedCards = cards.map((c) => {
				if (getCardKey(c) === oldKey) {
					if (result?.rekeyed) {
						return {
							...c,
							id:
								result.new_row_key ||
								`${c.collector_number}_${editLanguageInput}_${editFinishInput}`,
							language: editLanguageInput,
							finish: editFinishInput,
							image_uri: result.image_uri || editPreviewImageUri || c.image_uri,
							max_price_cap: max_price_cap,
							min_condition: min_condition,
							cardtrader_stock: false,
							cardtrader_low_price: null,
							cardtrader_condition: null,
							cardtrader_id: '',
							tcgplayer_stock: false,
							tcgplayer_low_price: null,
							tcgplayer_condition: null,
							tcgplayer_id: updatedTcgId,
							cardmarket_stock: false,
							cardmarket_low_price: null,
							cardmarket_price_eur: null,
							cardmarket_condition: null,
							cardmarket_id: updatedCmId,
							cardmarket_url: '',
							historical_pricing: null,
							last_manual_check: null,
							ebay_stock: false,
							ebay_low_price: null,
							ebay_condition: null,
							ebay_id: '',
							manapool_stock: false,
							manapool_low_price: null,
							manapool_condition: null,
							manapool_id: '',
							manapool_url: '',
							himarket_stock: false,
							himarket_low_price: null,
							himarket_price_hkd: null,
							himarket_condition: null,
							himarket_url: '',
							cardkingdom_stock: false,
							cardkingdom_low_price: null,
							cardkingdom_condition: null,
							cardkingdom_url: '',
							hareruya_stock: false,
							hareruya_low_price: null,
							hareruya_price_jpy: null,
							hareruya_condition: null,
							hareruya_url: '',
							ruten_stock: false,
							ruten_low_price: null,
							ruten_price_twd: null,
							ruten_condition: null,
							ruten_url: ''
						};
					}
					return { ...c, max_price_cap: max_price_cap, min_condition: min_condition };
				}
				return c;
			});

			onCardUpdated(updatedCards, Boolean(result?.rekeyed));
			onClose();
		} catch (e) {
			settingsModalError = e.message;
			console.error('Error updating card settings:', e);
		} finally {
			isSavingSettings = false;
		}
	}
</script>

{#if show && card}
	<!-- svelte-ignore a11y-click-events-have-key-events -->
	<!-- svelte-ignore a11y-no-static-element-interactions -->
	<div class="overlay-backdrop" on:click={() => !isSavingSettings && onClose()}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions -->
		<div
			class="modal-content"
			use:focusTrap
			role="dialog"
			aria-modal="true"
			aria-label="Edit Card"
			on:click|stopPropagation
		>
			<div class="modal-header">
				<h2>Edit Card</h2>
				<button
					type="button"
					class="close-modal-btn"
					aria-label="Close modal"
					on:click={() => !isSavingSettings && onClose()}
				>
					<Icon name="x" />
				</button>
			</div>

			<div class="modal-body">
				{#if settingsModalError}
					<div class="modal-alert error">
						<Icon name="alert-circle" />
						<span>{settingsModalError}</span>
					</div>
				{/if}

				<div class="card-summary">
					<img src={getWebpImageUri(editPreviewImageUri || card.image_uri)} alt={card.name} />
					<div class="card-summary-meta">
						<h3>{card.name}</h3>
						<p class="printing-line">
							{card.set_code.toUpperCase()} #{card.collector_number}
							&middot; {editLanguageInput.toUpperCase()}
							&middot; {editFinishInput === 'etched'
								? 'Etched'
								: editFinishInput === 'foil'
									? 'Foil'
									: 'Nonfoil'}
						</p>
					</div>
				</div>

				<div class="fields-grid">
					<div class="field-group">
						<label for="edit-card-language">
							Language
							{#if isLoadingCardPrintInfo}
								<Icon name="loader" spin size="0.8em" class="inline-spinner" />
							{/if}
						</label>
						<select
							id="edit-card-language"
							bind:value={editLanguageInput}
							on:change={handleEditLanguageChange}
							class="field-select"
							disabled={isSavingSettings}
						>
							{#each editAvailableLanguages as langCode}
								<option value={langCode}>
									{getLanguageName(langCode)} ({langCode.toUpperCase()})
								</option>
							{/each}
						</select>
					</div>

					<div class="field-group">
						<span class="field-label">Finish</span>
						<div class="finish-segmented" role="group" aria-label="Card Finish">
							<button
								type="button"
								class="finish-option"
								class:active={editFinishInput === 'nonfoil'}
								disabled={isSavingSettings || !editAvailableFinishes.includes('nonfoil')}
								on:click={() => (editFinishInput = 'nonfoil')}
							>
								Nonfoil
							</button>
							<button
								type="button"
								class="finish-option foil"
								class:active={editFinishInput === 'foil'}
								disabled={isSavingSettings || !editAvailableFinishes.includes('foil')}
								on:click={() => (editFinishInput = 'foil')}
							>
								Foil
							</button>
							{#if editAvailableFinishes.includes('etched')}
								<button
									type="button"
									class="finish-option foil"
									class:active={editFinishInput === 'etched'}
									disabled={isSavingSettings}
									on:click={() => (editFinishInput = 'etched')}
								>
									Etched
								</button>
							{/if}
						</div>
					</div>
				</div>

				{#if isEditVariantDuplicate}
					<div class="modal-alert error">
						<Icon name="alert-triangle" />
						<span>This language and finish is already in your Seeking list.</span>
					</div>
				{:else if isEditVariantChanged}
					<div class="rekey-notice">
						<Icon name="refresh" />
						<span>Changing language or finish resets stock status and queues a fresh check.</span>
					</div>
				{/if}

				<div class="fields-grid">
					<div class="field-group">
						<label for="max-price-cap">Max Price Cap</label>
						<div class="input-with-prefix">
							<span class="input-prefix">$</span>
							<input
								id="max-price-cap"
								type="number"
								step="0.01"
								min="0"
								bind:value={maxPriceInput}
								placeholder="No limit"
								class="field-input"
								disabled={isSavingSettings}
							/>
						</div>
						<p class="field-hint">Alert only at or below this price.</p>
					</div>

					<div class="field-group">
						<label for="edit-min-condition">Min Condition</label>
						<select
							id="edit-min-condition"
							bind:value={minConditionInput}
							class="field-select"
							disabled={isSavingSettings}
						>
							<option value="">Default ({formatMinConditionLabel(accountMinCondition)})</option>
							<option value="ANY">Any Condition</option>
							<option value="HP">HP or Better</option>
							<option value="MP">MP or Better</option>
							<option value="SP">LP / SP or Better</option>
							<option value="NM">Near Mint Only</option>
						</select>
						<p class="field-hint">Overrides account-wide default.</p>
					</div>
				</div>

				{#if canManualCheckStock}
					{@const modalCooldownSec = getCardCooldownRemainingSec(card, isAdmin, nowTick)}
					{@const isModalChecking = checkingStockCardKeys.has(getCardKey(card))}
					<div class="manual-check-row">
						<div class="manual-check-info">
							<span class="manual-check-title">Manual Stock Check</span>
							<span class="manual-check-sub">
								{#if card.last_manual_check}
									Last checked {formatRelativeTime(card.last_manual_check, nowTick) || 'recently'}
								{:else}
									Queue an immediate check across enabled stores
								{/if}
							</span>
						</div>
						<button
							type="button"
							class="manual-check-btn"
							disabled={isSavingSettings ||
								isModalChecking ||
								modalCooldownSec > 0 ||
								isEditVariantChanged}
							title={isEditVariantChanged
								? 'Save language/finish changes first'
								: modalCooldownSec > 0
									? `Available in ${formatCooldownRemaining(modalCooldownSec)}`
									: 'Check stock now'}
							on:click={() => onManualStockCheck(card)}
						>
							{#if isModalChecking}
								<Icon name="refresh" spin />
								<span>Checking...</span>
							{:else if modalCooldownSec > 0}
								<Icon name="clock" />
								<span>{formatCooldownRemaining(modalCooldownSec)}</span>
							{:else}
								<Icon name="refresh" />
								<span>Check Now</span>
							{/if}
						</button>
					</div>
				{/if}
			</div>

			<div class="modal-footer">
				<button
					type="button"
					class="modal-btn secondary"
					on:click={onClose}
					disabled={isSavingSettings}
				>
					Cancel
				</button>
				<button
					type="button"
					class="modal-btn primary"
					on:click={handleUpdateSettings}
					disabled={isSavingSettings || isEditVariantDuplicate}
				>
					{isSavingSettings ? 'Saving...' : 'Save'}
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.overlay-backdrop {
		position: fixed;
		inset: 0;
		background-color: var(--color-backdrop);
		z-index: 1100;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.75rem;
		box-sizing: border-box;
		animation: fadeIn 0.2s ease;
	}

	.modal-content {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		width: 100%;
		max-width: 500px;
		max-height: calc(100vh - 1.5rem);
		overflow-y: auto;
		box-sizing: border-box;
		padding: 1.15rem 1.25rem;
		box-shadow: var(--shadow-lg);
		animation: scaleIn 0.2s ease-out;
	}

	.modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		padding-bottom: 0.75rem;
		margin-bottom: 1rem;
		border-bottom: 1px solid var(--color-border);
	}

	.modal-header h2 {
		margin: 0;
		font-size: 1.05rem;
		font-weight: 700;
		color: var(--color-text-primary);
		letter-spacing: -0.01em;
	}

	.close-modal-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		background: none;
		border: none;
		border-radius: var(--radius-sm);
		color: var(--color-text-muted);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			color var(--transition-fast);
	}

	.close-modal-btn:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.modal-body {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.card-summary {
		display: flex;
		gap: 0.85rem;
		align-items: center;
	}

	.card-summary img {
		width: 48px;
		height: auto;
		border-radius: var(--radius-xs);
		flex-shrink: 0;
	}

	.card-summary-meta {
		min-width: 0;
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
	}

	.card-summary-meta h3 {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
		color: var(--color-text-primary);
		line-height: 1.25;
	}

	.printing-line {
		margin: 0;
		font-family: var(--font-mono);
		font-size: 0.76rem;
		color: var(--color-text-secondary);
	}

	.fields-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}

	.field-group {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		min-width: 0;
	}

	.field-group label,
	.field-label {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		font-size: 0.72rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-muted);
	}

	.field-hint {
		margin: 0;
		font-size: 0.72rem;
		color: var(--color-text-muted);
		line-height: 1.35;
	}

	.field-select {
		width: 100%;
		height: 38px;
		box-sizing: border-box;
		padding: 0 0.65rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.85rem;
		outline: none;
		transition: border-color var(--transition-fast);
	}

	.field-select:focus {
		border-color: var(--color-primary);
	}

	.input-with-prefix {
		display: flex;
		align-items: center;
		height: 38px;
		box-sizing: border-box;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0 0.65rem;
		transition: border-color var(--transition-fast);
	}

	.input-with-prefix:focus-within {
		border-color: var(--color-primary);
	}

	.input-prefix {
		color: var(--color-text-muted);
		font-family: var(--font-mono);
		font-size: 0.85rem;
		margin-right: 0.35rem;
	}

	.field-input {
		background: transparent;
		border: none;
		color: var(--color-text-primary);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.88rem;
		width: 100%;
		min-width: 0;
		height: 100%;
		outline: none;
	}

	.finish-segmented {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
		gap: 0.25rem;
		background: var(--color-bg-secondary);
		padding: 0.2rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		height: 38px;
		box-sizing: border-box;
	}

	.finish-option {
		border: 1px solid transparent;
		border-radius: var(--radius-xs);
		background: transparent;
		color: var(--color-text-secondary);
		font-size: 0.8rem;
		font-weight: 600;
		cursor: pointer;
		white-space: nowrap;
		padding: 0 0.25rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.finish-option.active {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
		color: var(--color-primary);
	}

	.finish-option.foil.active {
		background: var(--color-etherium-bg);
		border-color: var(--color-etherium-border);
		color: var(--color-etherium);
	}

	.finish-option:disabled {
		opacity: 0.4;
		cursor: not-allowed;
	}

	.rekey-notice {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.55rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		color: var(--color-text-secondary);
		font-size: 0.78rem;
		line-height: 1.35;
	}

	.rekey-notice :global(.cot-icon) {
		color: var(--color-primary);
		flex-shrink: 0;
	}

	.modal-alert.error {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.6rem 0.75rem;
		border-radius: var(--radius-sm);
		background: var(--color-error-bg);
		border: 1px solid var(--color-error-border);
		color: var(--color-error);
		font-size: 0.8rem;
		line-height: 1.35;
	}

	.manual-check-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--color-border);
	}

	.manual-check-info {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 0;
	}

	.manual-check-title {
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.manual-check-sub {
		font-size: 0.74rem;
		color: var(--color-text-muted);
	}

	.manual-check-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.35rem;
		height: 34px;
		padding: 0 0.75rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.8rem;
		font-weight: 600;
		white-space: nowrap;
		flex-shrink: 0;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.manual-check-btn:hover:not(:disabled) {
		border-color: var(--color-primary);
		color: var(--color-primary);
		background: var(--color-primary-alpha);
	}

	.manual-check-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: 0.6rem;
		margin-top: 1.1rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--color-border);
	}

	.modal-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		padding: 0.55rem 1rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		font-size: 0.85rem;
		font-weight: 600;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.modal-btn.primary {
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border: 1px solid var(--color-primary-border);
	}

	.modal-btn.primary:hover:not(:disabled) {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.modal-btn.secondary {
		background: transparent;
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
	}

	.modal-btn.secondary:hover:not(:disabled) {
		background-color: var(--color-bg-hover);
	}

	.modal-btn:disabled {
		opacity: 0.55;
		cursor: not-allowed;
	}

	@media (max-width: 540px) {
		.modal-content {
			padding: 1rem;
		}

		.fields-grid {
			grid-template-columns: 1fr;
		}

		.manual-check-row {
			flex-direction: column;
			align-items: stretch;
			gap: 0.6rem;
		}

		.manual-check-btn {
			width: 100%;
			height: 38px;
		}

		.modal-footer {
			margin-top: 1rem;
		}

		.modal-btn {
			flex: 1;
			min-height: 40px;
		}
	}
</style>
