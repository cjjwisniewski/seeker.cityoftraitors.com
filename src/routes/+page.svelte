<script>
	import { onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import CardSearchForm from '$lib/components/CardSearchForm.svelte';
	import CardList from '$lib/components/CardList.svelte';
	import DiscordInviteModal from '$lib/components/DiscordInviteModal.svelte';

	let cards = [];
	let hasSearched = false;
	let mounted = false;
	let showDiscordModal = false;

	onMount(() => {
		mounted = true;
	});

	const handleSearch = (event) => {
		cards = event.detail;
		hasSearched = true;
	};
</script>

{#if mounted}
	<div class="home-container">
		<div class="search-hero" class:has-searched={hasSearched}>
			{#if !hasSearched}
				<span class="hero-eyebrow">EXACT PRINTING &middot; MULTI-MARKETPLACE LEDGER</span>
				<h1 class="hero-title">Track down your missing pieces.</h1>
				<p class="hero-prompt">
					Search any Magic card by printing, language, and finish to monitor domestic and
					international stock.
				</p>
			{/if}
			<CardSearchForm on:search={handleSearch} />
		</div>

		{#if !hasSearched}
			<div class="spec-grid">
				<div class="spec-cell">
					<span class="spec-label">EXACT PRINT MATCH</span>
					<h3>Set, Finish &amp; Language</h3>
					<p>
						Pin down exact printings, foils, etched variants, condition floors, and max price caps.
					</p>
				</div>
				<div class="spec-cell">
					<span class="spec-label">CONTINUOUS POLLING</span>
					<h3>Global Store Coverage</h3>
					<p>
						Automated sweeps across US, European, Japanese, Hong Kong, and Taiwanese marketplaces.
					</p>
				</div>
				<div class="spec-cell">
					<span class="spec-label">INSTANT DELIVERY</span>
					<h3>Discord Restock Alerts</h3>
					<p>
						Direct messages with buy links, price-drop intelligence, and historical floor context.
					</p>
				</div>
			</div>

			{#if !$auth.isAuthenticated}
				<div class="action-bar">
					<div class="action-bar-copy">
						<span class="action-eyebrow">INTERACTIVE SANDBOX &middot; NO LOGIN REQUIRED</span>
						<strong>Explore a 12-card demo watchlist across 8 marketplaces.</strong>
						<span>
							Test live Scryfall search, Moxfield decklist import, price history, and simulated
							Discord DM embeds locally in your browser.
						</span>
					</div>
					<div class="action-bar-buttons">
						<a href="/demo" data-sveltekit-preload-data="off" class="action-btn-primary">
							<i class="fa-solid fa-flask" aria-hidden="true"></i>
							<span>Open Demo Watchlist</span>
						</a>
						<button
							type="button"
							class="action-btn-secondary"
							on:click={() => (showDiscordModal = true)}
						>
							<i class="fa-brands fa-discord" aria-hidden="true"></i>
							<span>Join Discord</span>
						</button>
					</div>
				</div>
			{:else if $auth.isDemo}
				<div class="action-bar">
					<div class="action-bar-copy">
						<span class="action-eyebrow">DEMO SANDBOX ACTIVE</span>
						<span>
							Search any card above and click <strong>Add to Seeking</strong> to test adding it with
							live Scryfall pricing, or return to your demo watchlist.
						</span>
					</div>
					<div class="action-bar-buttons">
						<a href="/seeking" class="action-btn-primary">
							<i class="fa-solid fa-layer-group" aria-hidden="true"></i>
							<span>Open Demo Watchlist</span>
						</a>
					</div>
				</div>
			{/if}
		{/if}

		<CardList {cards} {hasSearched} />
	</div>

	<DiscordInviteModal open={showDiscordModal} on:close={() => (showDiscordModal = false)} />
{/if}

<style>
	.home-container {
		text-align: center;
		padding: 2.5rem 1.25rem 3rem;
		max-width: 920px;
		margin: 0 auto;
		animation: fadeIn 0.35s ease-out;
	}

	.search-hero {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.6rem;
		margin-bottom: 2.25rem;
		transition: margin-bottom var(--transition-normal);
	}

	.search-hero.has-searched {
		margin-bottom: 0.75rem;
	}

	.hero-eyebrow {
		font-family: var(--font-mono);
		font-size: 0.72rem;
		font-weight: 600;
		letter-spacing: 0.1em;
		color: var(--color-etherium);
	}

	.hero-title {
		margin: 0;
		font-size: clamp(1.65rem, 3.2vw, 2.2rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.15;
		color: var(--color-text-primary);
	}

	.hero-prompt {
		margin: 0 0 0.9rem;
		color: var(--color-text-secondary);
		font-size: 0.96rem;
		max-width: 560px;
		line-height: 1.5;
	}

	.spec-grid {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		text-align: left;
		overflow: hidden;
		box-shadow: var(--shadow-sm);
	}

	.spec-cell {
		padding: 1.15rem 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.spec-cell + .spec-cell {
		border-left: 1px solid var(--color-border);
	}

	.spec-label {
		font-family: var(--font-mono);
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		color: var(--color-primary);
	}

	.spec-cell h3 {
		margin: 0;
		font-size: 0.95rem;
		font-weight: 700;
		color: var(--color-text-primary);
	}

	.spec-cell p {
		margin: 0;
		font-size: 0.84rem;
		color: var(--color-text-secondary);
		line-height: 1.5;
	}

	.action-bar {
		margin-top: 1.15rem;
		padding: 1.1rem 1.25rem;
		border-radius: var(--radius-md);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-left: 3px solid var(--color-etherium);
		box-shadow: var(--shadow-sm);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1.15rem;
		text-align: left;
		flex-wrap: wrap;
	}

	.action-bar-copy {
		display: flex;
		flex-direction: column;
		gap: 0.22rem;
		flex: 1 1 300px;
		font-size: 0.85rem;
		color: var(--color-text-secondary);
		line-height: 1.45;
	}

	.action-bar-copy strong {
		color: var(--color-text-primary);
		font-size: 0.94rem;
		font-weight: 600;
	}

	.action-eyebrow {
		font-family: var(--font-mono);
		font-size: 0.68rem;
		font-weight: 600;
		letter-spacing: 0.08em;
		color: var(--color-etherium);
	}

	.action-bar-buttons {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.action-btn-primary,
	.action-btn-secondary {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45rem;
		height: 36px;
		padding: 0 0.95rem;
		border-radius: var(--radius-sm);
		font-size: 0.84rem;
		font-weight: 600;
		text-decoration: none;
		white-space: nowrap;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.action-btn-primary {
		background: var(--color-primary);
		border: 1px solid var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.action-btn-primary:hover {
		background: var(--color-primary-dark);
		border-color: var(--color-primary-dark);
	}

	.action-btn-secondary {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
	}

	.action-btn-secondary:hover {
		background: var(--color-bg-hover);
		border-color: var(--color-border-hover);
	}

	@media (max-width: 768px) {
		.home-container {
			padding: 1.5rem 1rem 2.25rem;
		}

		.spec-grid {
			grid-template-columns: 1fr;
		}

		.spec-cell + .spec-cell {
			border-left: none;
			border-top: 1px solid var(--color-border);
		}
	}

	@media (max-width: 640px) {
		.action-bar-buttons {
			width: 100%;
		}

		.action-btn-primary,
		.action-btn-secondary {
			flex: 1 1 auto;
			min-height: 40px;
		}
	}
</style>
