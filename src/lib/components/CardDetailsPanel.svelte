<script>
	import { parseManaCost } from '$lib/utils/cardSymbols';
	import { getSetIconUrl, handleSetIconError } from '$lib/utils/seekingUtils';
	import CardText from '$lib/components/CardText.svelte';
	import Icon from '$lib/components/Icon.svelte';

	export let card;
	export let currentPrint = null;
	export let currentPrices = null;

	function formatCardPrice(val) {
		if (val === null || val === undefined || isNaN(Number(val))) return null;
		return `$${parseFloat(val).toFixed(2)}`;
	}
</script>

<div class="card-details">
	<div class="card-header-bar">
		<div class="title-and-mana">
			<h3 class="card-name">{card.printed_name || card.name}</h3>
			{#if card.mana_cost}
				<div class="mana-cost-display">
					{#each parseManaCost(card.mana_cost) as m}
						{#if m.type === 'symbol'}
							<img class="mana-symbol-svg" src={m.svg} alt={m.raw} title={m.raw} loading="lazy" />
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
									<span class="face-type">{face.type_line || face.printed_type_line}</span>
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
							<CardText text={face.oracle_text || face.printed_text} className="face-oracle-text" />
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
								<span class="loyalty-pill">
									<Icon name="shield-halved" /> Loyalty: {face.loyalty}
								</span>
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
						<span class="loyalty-pill">
							<Icon name="shield-halved" /> Loyalty: {card.loyalty}
						</span>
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

<style>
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

	@media (max-width: 860px) {
		.card-details {
			order: 2;
		}

		.card-header-bar {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.5rem;
		}
	}
</style>
