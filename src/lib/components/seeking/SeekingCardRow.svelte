<script>
	import { createEventDispatcher } from 'svelte';
	import {
		CONDITION_OPTIONS,
		getWebpImageUri,
		getSetIconUrl,
		handleSetIconError,
		formatPrice,
		formatMinConditionLabel,
		getLowestOffer,
		getBestOfferDetails,
		hasEnabledStock,
		parseDollarsToCents
	} from '$lib/utils/seekingUtils.js';
	import { DEFAULT_ENABLED_MARKETPLACES } from '$lib/utils/marketplaces';
	import SeekingVendorCells from './SeekingVendorCells.svelte';
	import SeekingCondensedOfferCell from './SeekingCondensedOfferCell.svelte';
	import SeekingRowActions from './SeekingRowActions.svelte';
	import Icon from '$lib/components/Icon.svelte';

	const dispatch = createEventDispatcher();

	export let card;
	export const index = 0;
	export let isCondensed = false;
	export let isSelected = false;
	export let hasAnySelected = false;
	export let isMenuOpen = false;
	export let isDropUp = false;
	export let histBadge = null;
	export let enabledMarketplaces = DEFAULT_ENABLED_MARKETPLACES;
	export let setCodeToNameMap = {};
	export let canManualCheckStock = false;
	export const isAdmin = false;
	export let isCheckingCard = false;
	export let cooldownSec = 0;
	export let isAuthenticated = true;
	export let isOtherOffersOpen = false;

	// Single-pass lowest offer calculation per row (collapsing 8 separate calls to 1)
	$: lowestOffer = !isCondensed
		? getLowestOffer(
				card,
				enabledMarketplaces.cardtrader,
				enabledMarketplaces.tcgplayer,
				enabledMarketplaces.ebay,
				enabledMarketplaces.manapool,
				enabledMarketplaces.himarket,
				enabledMarketplaces.hareruya,
				enabledMarketplaces.ruten,
				enabledMarketplaces.cardmarket,
				enabledMarketplaces.cardkingdom
			)
		: null;

	$: bestOffer = isCondensed
		? getBestOfferDetails(
				card,
				enabledMarketplaces.cardtrader,
				enabledMarketplaces.tcgplayer,
				enabledMarketplaces.ebay,
				enabledMarketplaces.manapool,
				enabledMarketplaces.himarket,
				enabledMarketplaces.hareruya,
				enabledMarketplaces.ruten,
				enabledMarketplaces.cardmarket,
				setCodeToNameMap,
				enabledMarketplaces.cardkingdom
			)
		: null;

	$: hasStock = hasEnabledStock(
		card,
		enabledMarketplaces.cardtrader,
		enabledMarketplaces.tcgplayer,
		enabledMarketplaces.ebay,
		enabledMarketplaces.manapool,
		enabledMarketplaces.himarket,
		enabledMarketplaces.hareruya,
		enabledMarketplaces.ruten,
		enabledMarketplaces.cardmarket,
		enabledMarketplaces.cardkingdom
	);
	$: activeLowestCents = isCondensed
		? (bestOffer?.cents ?? null)
		: (lowestOffer?.minPriceCents ?? null);
	$: isUnderCap = Boolean(
		card.max_price_cap > 0 && activeLowestCents !== null && activeLowestCents <= card.max_price_cap
	);

	function focusOnMount(node) {
		node.focus();
	}

	// Inline quick-edit state for Max Price Cap & Min Condition
	let editingCap = false;
	let capDraft = '';
	let editingCond = false;
	let condDraft = '';

	function startEditCap() {
		editingCond = false;
		capDraft = card.max_price_cap > 0 ? (card.max_price_cap / 100).toFixed(2) : '';
		editingCap = true;
	}

	function saveInlineCap() {
		if (!editingCap) return;
		const parsed = parseDollarsToCents(capDraft);
		if (Number.isNaN(parsed)) {
			editingCap = false;
			return;
		}
		const nextCap = parsed && parsed > 0 ? parsed : null;
		editingCap = false;
		const currentCap = card.max_price_cap > 0 ? card.max_price_cap : null;
		if (nextCap !== currentCap) {
			dispatch('quickUpdate', { card, patch: { max_price_cap: nextCap } });
		}
	}

	function handleCapKeydown(e) {
		if (e.key === 'Enter') {
			e.preventDefault();
			saveInlineCap();
		} else if (e.key === 'Escape') {
			e.preventDefault();
			editingCap = false;
		}
	}

	function startEditCond() {
		editingCap = false;
		condDraft = (card.min_condition || '').toUpperCase();
		editingCond = true;
	}

	$: showOtherOffers = Boolean(isOtherOffersOpen && isCondensed && bestOffer?.otherOffersCount);

	$: otherOffersTooltip = bestOffer?.otherOffers?.length
		? bestOffer.otherOffers
				.map(
					(o) => `${o.displayName} ${formatPrice(o.cents)}${o.condition ? ` (${o.condition})` : ''}`
				)
				.join(' · ')
		: '';

	function handleCondChange(e) {
		const val = e.target.value;
		editingCond = false;
		const nextCond = val ? val : null;
		if (nextCond !== (card.min_condition || null)) {
			dispatch('quickUpdate', { card, patch: { min_condition: nextCond } });
		}
	}
</script>

<!-- svelte-ignore a11y-click-events-have-key-events -->
<tr
	class:condensed={isCondensed}
	class:selected={isSelected}
	class:in-stock={hasStock}
	class:under-cap={isUnderCap}
	on:click={(e) => dispatch('rowClick', e)}
	on:touchstart={(e) => dispatch('rowTouchStart', e)}
	on:touchmove={(e) => dispatch('rowTouchMove', e)}
	on:touchend={(e) => dispatch('rowTouchEnd', e)}
	on:touchcancel={(e) => dispatch('rowTouchEnd', e)}
	on:contextmenu={(e) => dispatch('rowContextMenu', e)}
	style={isMenuOpen || showOtherOffers ? 'z-index: 50; position: relative;' : ''}
>
	<td data-label="Card" class="col-card">
		<div class="card-info">
			<button
				type="button"
				class="row-select-checkbox"
				class:checked={isSelected}
				class:selection-active={hasAnySelected}
				role="checkbox"
				aria-checked={isSelected}
				aria-label={isSelected ? `Deselect ${card.name}` : `Select ${card.name}`}
				title="Select card (Shift-click for range)"
				on:click|stopPropagation={(e) => dispatch('toggleSelect', e)}
			>
				{#if isSelected}
					<Icon name="check" />
				{/if}
			</button>
			{#if !isCondensed}
				<button
					type="button"
					class="card-thumbnail-btn"
					aria-label="Preview {card.name}"
					on:click|stopPropagation={() => dispatch('enlargeImage', getWebpImageUri(card.image_uri))}
				>
					<img
						src={getWebpImageUri(card.image_uri)}
						alt={card.name}
						class="card-thumbnail"
						loading="lazy"
						decoding="async"
					/>
				</button>
			{/if}
			<div class="card-name-group">
				<span class="card-title-text">{card.name}</span>
				<div class="card-badges-row">
					{#if isUnderCap}
						<span
							class="cap-badge under-cap-badge"
							title="In stock at {formatPrice(activeLowestCents)} (at or below your {formatPrice(
								card.max_price_cap
							)} cap)"
						>
							<Icon name="tag" /> UNDER CAP
						</span>
					{/if}
					{#if histBadge}
						<button
							type="button"
							class="cap-badge hist-badge hist-{histBadge.type}"
							title={histBadge.title}
							on:click|stopPropagation={() => dispatch('openHistory')}
						>
							{histBadge.label}
						</button>
					{/if}
					{#if editingCap}
						<!-- svelte-ignore a11y-no-static-element-interactions -->
						<div class="inline-badge-editor" on:click|stopPropagation>
							<span class="inline-currency">$</span>
							<input
								type="number"
								step="0.01"
								min="0"
								bind:value={capDraft}
								on:keydown={handleCapKeydown}
								on:blur={saveInlineCap}
								placeholder="No cap"
								class="inline-cap-input"
								aria-label="Edit max price cap"
								use:focusOnMount
							/>
						</div>
					{:else if card.max_price_cap > 0}
						<button
							type="button"
							class="cap-badge"
							title="Click to edit Max Price Cap inline"
							on:click|stopPropagation={startEditCap}
						>
							MAX {formatPrice(card.max_price_cap)}
						</button>
					{:else}
						<button
							type="button"
							class="cap-badge quick-add-pill"
							title="Set a maximum price cap inline"
							on:click|stopPropagation={startEditCap}
						>
							+ Cap
						</button>
					{/if}
					{#if editingCond}
						<!-- svelte-ignore a11y-no-static-element-interactions -->
						<div class="inline-badge-editor" on:click|stopPropagation>
							<select
								bind:value={condDraft}
								on:change={handleCondChange}
								on:blur={() => (editingCond = false)}
								class="inline-cond-select"
								aria-label="Edit minimum condition"
								use:focusOnMount
							>
								<option value="">Account Default</option>
								{#each [...CONDITION_OPTIONS].reverse() as opt (opt.value)}
									<option value={opt.value}>{opt.inlineLabel}</option>
								{/each}
							</select>
						</div>
					{:else if card.min_condition}
						<button
							type="button"
							class="cap-badge cond-override-badge"
							title="Minimum Condition Override: {formatMinConditionLabel(
								card.min_condition
							)} (Click to edit inline)"
							on:click|stopPropagation={startEditCond}
						>
							{card.min_condition === 'NM'
								? 'NM ONLY'
								: card.min_condition === 'ANY'
									? 'ANY COND'
									: `MIN ${card.min_condition}+`}
						</button>
					{:else}
						<button
							type="button"
							class="cap-badge quick-add-pill"
							title="Set a minimum condition override inline"
							on:click|stopPropagation={startEditCond}
						>
							+ Cond
						</button>
					{/if}
				</div>
			</div>
		</div>
	</td>

	<td data-label="Set" class="set-column col-set">
		<span class="set-variant-display" title="Set: {card.set_code?.toUpperCase()}">
			<img
				src={getSetIconUrl(card.set_code)}
				alt=""
				class="set-icon"
				loading="lazy"
				decoding="async"
				on:error={handleSetIconError}
			/>
			<span class="set-code-text">{card.set_code?.toUpperCase()}</span>
		</span>
	</td>

	<td data-label="Language" class="language-column col-lang">
		<button
			type="button"
			class="inline-variant-btn"
			title="Click to edit language or finish"
			on:click|stopPropagation={() => dispatch('openSettings')}
		>
			{card.language?.toUpperCase()}
		</button>
	</td>

	<td data-label="Finish" class="finish-column col-finish">
		<button
			type="button"
			class="inline-variant-btn"
			class:foil-variant={(card.finish || '').toLowerCase() === 'foil' ||
				(card.finish || '').toLowerCase() === 'etched'}
			title="Click to edit finish or language"
			on:click|stopPropagation={() => dispatch('openSettings')}
		>
			{(card.finish || '').toLowerCase() === 'etched'
				? 'Etched'
				: (card.finish || '').toLowerCase() === 'foil'
					? 'Foil'
					: 'Nonfoil'}
		</button>
	</td>

	{#if isCondensed}
		<SeekingCondensedOfferCell
			{bestOffer}
			{showOtherOffers}
			{isDropUp}
			{otherOffersTooltip}
			on:toggleOtherOffers
		/>
	{:else}
		<SeekingVendorCells {card} {setCodeToNameMap} {lowestOffer} {enabledMarketplaces} />
	{/if}

	<SeekingRowActions
		{card}
		{isMenuOpen}
		{isDropUp}
		{isSelected}
		{canManualCheckStock}
		{isCheckingCard}
		{cooldownSec}
		{isAuthenticated}
		on:toggleMenu
		on:closeMenu
		on:toggleSelect
		on:manualStockCheck
		on:copyLine
		on:openHistory
		on:openSettings
		on:deleteCard
	/>
</tr>

<style>
	tr {
		cursor: pointer;
		transition: background-color var(--transition-fast);
	}

	tr:not(.selected):hover :global(td) {
		background-color: var(--color-bg-hover);
	}

	tr.selected :global(td) {
		background-color: var(--color-primary-alpha);
	}

	tr.selected {
		box-shadow: inset 3px 0 0 var(--color-primary);
	}

	tr :global(td) {
		padding: 0.6rem 0.4rem;
		text-align: center;
		border-bottom: 1px solid var(--color-border);
		transition: background-color var(--transition-fast);
	}

	@media (min-width: 769px) {
		.col-card {
			width: 21%;
			min-width: 235px;
			text-align: left;
		}

		tr.condensed .col-card {
			width: auto;
			min-width: 240px;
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
	}

	@media (min-width: 769px) {
		tr.in-stock:not(.selected) :global(td) {
			background-color: var(--color-success-tint);
		}

		tr.in-stock:not(.selected):hover :global(td) {
			background-color: var(--color-success-tint-strong);
		}

		tr.in-stock:not(.selected) {
			box-shadow: inset 3px 0 0 var(--color-success-border);
		}

		tr.under-cap:not(.selected) :global(td) {
			background-color: var(--color-success-tint-strong);
		}

		tr.under-cap:not(.selected):hover :global(td) {
			background-color: var(--color-success-bg);
		}

		tr.under-cap:not(.selected) {
			box-shadow: inset 3px 0 0 var(--color-success);
		}

		td.col-card {
			position: sticky;
			left: 0;
			z-index: 5;
			background: var(--color-bg-elevated);
		}

		tr:not(.selected):hover td.col-card {
			background: var(--color-bg-hover);
		}

		tr.in-stock:not(.selected) td.col-card {
			background:
				linear-gradient(0deg, var(--color-success-tint), var(--color-success-tint)),
				var(--color-bg-elevated);
			box-shadow: inset 3px 0 0 var(--color-success-border);
		}

		tr.in-stock:not(.selected):hover td.col-card {
			background:
				linear-gradient(0deg, var(--color-success-tint-strong), var(--color-success-tint-strong)),
				var(--color-bg-elevated);
		}

		tr.under-cap:not(.selected) td.col-card {
			background:
				linear-gradient(0deg, var(--color-success-tint-strong), var(--color-success-tint-strong)),
				var(--color-bg-elevated);
			box-shadow: inset 3px 0 0 var(--color-success);
		}

		tr.under-cap:not(.selected):hover td.col-card {
			background:
				linear-gradient(0deg, var(--color-success-bg), var(--color-success-bg)),
				var(--color-bg-elevated);
		}

		tr.selected td.col-card {
			background:
				linear-gradient(0deg, var(--color-primary-alpha), var(--color-primary-alpha)),
				var(--color-bg-elevated);
			box-shadow: inset 3px 0 0 var(--color-primary);
		}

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

	.card-info {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-width: 0;
	}

	.row-select-checkbox {
		width: 18px;
		height: 18px;
		min-width: 18px;
		padding: 0;
		border-radius: var(--radius-xs);
		border: 1.5px solid var(--color-border-hover, var(--color-border));
		background: transparent;
		color: var(--color-text-on-primary);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		font-size: 0.6875rem;
		cursor: pointer;
		flex-shrink: 0;
		opacity: 0.45;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
	}

	tr:hover .row-select-checkbox,
	.row-select-checkbox:focus-visible,
	.row-select-checkbox.selection-active {
		opacity: 0.9;
		border-color: var(--color-primary);
	}

	.row-select-checkbox:hover {
		background: var(--color-primary-alpha);
	}

	.row-select-checkbox.checked {
		opacity: 1;
		background: var(--color-primary);
		border-color: var(--color-primary);
	}

	.card-thumbnail-btn {
		padding: 0;
		margin: 0;
		border: none;
		background: none;
		cursor: pointer;
		line-height: 0;
		border-radius: var(--radius-xs);
		flex-shrink: 0;
	}

	.card-thumbnail-btn:focus-visible {
		outline: 2px solid var(--color-primary);
		outline-offset: 2px;
	}

	.card-thumbnail {
		width: 36px;
		height: auto;
		border-radius: var(--radius-xs);
		cursor: zoom-in;
		transition: transform var(--transition-fast);
		flex-shrink: 0;
	}

	.card-thumbnail:hover {
		transform: scale(1.1);
	}

	.card-name-group {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.2rem;
		min-width: 0;
	}

	.card-name-group .card-title-text {
		font-weight: 600;
		color: var(--color-text-primary);
		line-height: 1.2;
		word-break: break-word;
	}

	.card-badges-row {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		flex-wrap: wrap;
	}

	.cap-badge {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.6875rem;
		font-weight: 600;
		color: var(--color-primary);
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		border-radius: var(--radius-xs);
		padding: 0.08rem 0.36rem;
		line-height: 1.25;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
	}

	.cap-badge.quick-add-pill {
		display: none;
		color: var(--color-text-muted);
		background: transparent;
		border: 1px dashed var(--color-border-hover);
		font-weight: 500;
		transition:
			color var(--transition-fast),
			border-color var(--transition-fast),
			background-color var(--transition-fast);
	}

	tr:hover .cap-badge.quick-add-pill,
	tr:focus-within .cap-badge.quick-add-pill,
	.cap-badge.quick-add-pill:hover,
	.cap-badge.quick-add-pill:focus-visible {
		display: inline-flex;
		color: var(--color-primary);
		border-color: var(--color-primary);
		background: var(--color-primary-alpha);
	}

	.cap-badge.cond-override-badge {
		color: var(--color-text-secondary);
		background: var(--color-bg-secondary);
		border-color: var(--color-border-hover);
	}

	.cap-badge:hover {
		background: var(--color-primary-alpha);
		border-color: var(--color-primary);
	}

	.cap-badge.cond-override-badge:hover {
		background: var(--color-bg-hover);
		border-color: var(--color-primary);
		color: var(--color-text-primary);
	}

	.cap-badge.under-cap-badge {
		color: var(--color-success);
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
		cursor: default;
	}

	.cap-badge.under-cap-badge:hover {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
	}

	.inline-badge-editor {
		display: inline-flex;
		align-items: center;
		gap: 0.15rem;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-primary);
		border-radius: var(--radius-xs);
		padding: 0.05rem 0.35rem;
		box-shadow: 0 0 0 2px var(--color-primary-alpha);
	}

	.inline-currency {
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		color: var(--color-text-muted);
	}

	.inline-cap-input {
		width: 58px;
		border: none;
		background: transparent;
		color: var(--color-text-primary);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.6875rem;
		font-weight: 600;
		outline: none;
		padding: 0;
	}

	.inline-cond-select {
		border: none;
		background: transparent;
		color: var(--color-text-primary);
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		outline: none;
		cursor: pointer;
	}

	.hist-badge {
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.6875rem;
		font-weight: 600;
		padding: 0.08rem 0.38rem;
		line-height: 1.25;
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.hist-badge.hist-breakthrough {
		background: var(--color-error-bg);
		border-color: var(--color-error-border);
		color: var(--color-error);
	}

	.hist-badge.hist-breakthrough:hover {
		border-color: var(--color-error);
	}

	.hist-badge.hist-at-floor,
	.hist-badge.hist-at-low {
		background: var(--color-success-bg);
		border-color: var(--color-success-border);
		color: var(--color-success);
	}

	.hist-badge.hist-at-floor:hover,
	.hist-badge.hist-at-low:hover {
		border-color: var(--color-success);
	}

	.hist-badge.hist-last-seen {
		background: var(--color-bg-secondary);
		border-color: var(--color-border);
		color: var(--color-text-secondary);
	}

	.hist-badge.hist-last-seen:hover {
		border-color: var(--color-border-hover);
	}

	.hist-badge.hist-floor {
		color: var(--color-primary);
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-border);
	}

	.hist-badge.hist-floor:hover {
		border-color: var(--color-primary);
	}

	.set-column {
		text-align: center;
	}

	.set-icon {
		height: 1.5em;
		width: 1.5em;
		vertical-align: middle;
	}

	.set-variant-display {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		color: var(--color-text-secondary);
		font-family: var(--font-mono);
		font-size: 0.72rem;
	}

	.set-code-text {
		display: none;
	}

	.language-column {
		text-transform: uppercase;
		font-family: var(--font-mono);
		font-weight: 500;
		font-size: 0.78rem;
	}

	.inline-variant-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0.18rem 0.45rem;
		border-radius: var(--radius-xs);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-secondary);
		font-size: 0.72rem;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.inline-variant-btn:hover {
		border-color: var(--color-primary);
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.inline-variant-btn.foil-variant {
		border-color: var(--color-etherium-border);
		background: var(--color-etherium-bg);
		color: var(--color-etherium);
	}

	:global(.text-danger),
	:global(.text-error) {
		color: var(--color-error);
	}

	:global(.text-success) {
		color: var(--color-success);
	}

	:global(.text-muted) {
		color: var(--color-text-muted);
	}

	@media (max-width: 768px) {
		tr {
			display: grid;
			grid-template-columns: repeat(6, minmax(0, 1fr));
			background: var(--color-bg-elevated);
			border: 1px solid var(--color-border);
			border-radius: var(--radius-md);
			padding: 0.75rem;
			box-shadow: var(--shadow-sm);
			margin-bottom: 0;
			position: relative;
			gap: 0.45rem;
			width: 100%;
			box-sizing: border-box;
		}

		tr:hover :global(td) {
			background-color: transparent;
		}

		tr.in-stock:not(.selected) {
			background:
				linear-gradient(0deg, var(--color-success-tint), var(--color-success-tint)),
				var(--color-bg-elevated);
			border-color: var(--color-success-border);
			box-shadow:
				inset 3px 0 0 var(--color-success-border),
				var(--shadow-sm);
		}

		tr.under-cap:not(.selected) {
			background:
				linear-gradient(0deg, var(--color-success-tint-strong), var(--color-success-tint-strong)),
				var(--color-bg-elevated);
			border-color: var(--color-success);
			box-shadow:
				inset 3px 0 0 var(--color-success),
				var(--shadow-sm);
		}

		tr :global(td:not(.col-actions)),
		td.col-set,
		td.col-lang,
		td.col-finish,
		td.col-card {
			border: none;
			padding: 0.35rem;
			text-align: center;
			min-width: 0;
			max-width: none;
			width: 100%;
			box-sizing: border-box;
		}

		td[data-label='Card'] {
			grid-column: 1 / -1;
			border-bottom: 1px solid var(--color-border);
			margin-bottom: 0.1rem;
			padding: 0 2rem 0.55rem 0;
			text-align: left;
		}

		td[data-label='Card'] .card-info {
			display: flex;
			flex-direction: row;
			align-items: center;
			justify-content: flex-start;
			gap: 0.75rem;
			width: 100%;
			min-width: 0;
		}

		tr.condensed td[data-label='Card'] .card-info {
			justify-content: flex-start;
		}

		td[data-label='Card'] .card-name-group {
			align-items: flex-start;
			min-width: 0;
			flex: 1;
			gap: 0.3rem;
		}

		tr.condensed td[data-label='Card'] .card-name-group {
			align-items: flex-start;
		}

		td[data-label='Card'] .card-info img {
			margin-right: 0;
			width: 48px;
			height: auto;
			border-radius: var(--radius-sm);
			flex-shrink: 0;
		}

		td[data-label='Card'] .card-info .card-title-text {
			font-weight: 700;
			font-size: 0.98rem;
			line-height: 1.25;
			padding: 0;
			word-break: break-word;
			overflow-wrap: anywhere;
		}

		.row-select-checkbox {
			opacity: 0.85;
		}

		.cap-badge.quick-add-pill {
			display: inline-flex;
			opacity: 0.85;
		}

		.set-code-text {
			display: inline-block;
			font-weight: 700;
			font-size: 0.72rem;
		}

		td[data-label='Set'],
		td[data-label='Language'],
		td[data-label='Finish'] {
			grid-column: span 2;
			width: 100%;
			max-width: none;
			min-width: 0;
			background: var(--color-bg-secondary);
			border: 1px solid var(--color-border);
			border-radius: var(--radius-md);
			padding: 0.42rem 0.45rem;
			display: flex;
			flex-direction: column;
			align-items: stretch;
			justify-content: space-between;
			gap: 0.25rem;
			box-sizing: border-box;
		}

		td[data-label='Set']::before,
		td[data-label='Language']::before,
		td[data-label='Finish']::before {
			content: attr(data-label);
			font-weight: 700;
			color: var(--color-text-secondary);
			display: block;
			font-size: 0.6875rem;
			text-transform: uppercase;
			letter-spacing: 0.04em;
			text-align: left;
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
			line-height: 1.2;
		}

		td[data-label='Set'] .set-variant-display,
		td[data-label='Language'] .inline-variant-btn,
		td[data-label='Finish'] .inline-variant-btn {
			width: 100%;
			height: 28px;
			padding: 0 0.35rem;
			font-size: 0.72rem;
			display: flex;
			align-items: center;
			justify-content: center;
			gap: 0.35rem;
			box-sizing: border-box;
			border-radius: var(--radius-sm);
			background: var(--color-bg-elevated);
			border: 1px solid var(--color-border);
			white-space: nowrap;
			overflow: hidden;
			text-overflow: ellipsis;
		}

		td[data-label='Set'] .set-icon {
			height: 1.15em;
			width: 1.15em;
			margin: 0;
			flex-shrink: 0;
		}

		tr:not(.in-stock):not(.condensed)::after {
			content: 'Out of stock across enabled stores';
			grid-column: 1 / -1;
			font-size: 0.74rem;
			color: var(--color-text-muted);
			padding: 0.25rem 0.1rem 0;
		}
	}
</style>
