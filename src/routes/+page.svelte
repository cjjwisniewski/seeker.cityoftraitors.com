<script>
	import { onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import CardSearchForm from '$lib/components/CardSearchForm.svelte';
	import CardList from '$lib/components/CardList.svelte';
	import DiscordInviteModal from '$lib/components/DiscordInviteModal.svelte';
	import Icon from '$lib/components/Icon.svelte';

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
				<h1 class="hero-title">Track down your missing pieces.</h1>
				<p class="hero-prompt">
					Search any Magic card by printing, language, and finish to monitor domestic and
					international stock.
				</p>
			{/if}
			<CardSearchForm on:search={handleSearch} />
			{#if !hasSearched}
				<p class="hero-coverage">
					Monitors 9 US, EU, JP, HK &amp; TW storefronts for exact printings, finishes, and
					languages with Discord DM alerts.
				</p>
			{/if}
		</div>

		{#if !hasSearched}
			{#if !$auth.isAuthenticated}
				<div class="utility-strip">
					<p class="utility-copy">
						<strong>Try the demo without signing in.</strong>
						Browse a 12-card sample watchlist across 8 storefronts, test Moxfield import, and preview
						Discord DM alerts locally.
					</p>
					<div class="utility-actions">
						<a href="/demo" data-sveltekit-preload-data="off" class="action-btn-primary">
							<Icon name="flask" />
							<span>Open Demo Watchlist</span>
						</a>
						<button
							type="button"
							class="action-btn-secondary"
							on:click={() => (showDiscordModal = true)}
						>
							<Icon name="discord" />
							<span>Join Discord</span>
						</button>
					</div>
				</div>
			{:else if $auth.isDemo}
				<div class="utility-strip">
					<p class="utility-copy">
						<strong>Demo mode active.</strong>
						Search any card above and click <strong>Add to Seeking</strong> to test adding it with live
						Scryfall pricing, or return to your demo watchlist.
					</p>
					<div class="utility-actions">
						<a href="/seeking" class="action-btn-primary">
							<Icon name="layers" />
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
		text-align: left;
		padding: 2rem 1.25rem 3rem;
		max-width: 920px;
		margin: 0 auto;
		animation: fadeIn 0.35s ease-out;
	}

	.search-hero {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.5rem;
		margin-bottom: 1.5rem;
		transition: margin-bottom var(--transition-normal);
	}

	.search-hero.has-searched {
		margin-bottom: 0.75rem;
	}

	.hero-title {
		margin: 0;
		font-size: clamp(1.55rem, 3vw, 2.05rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.15;
		color: var(--color-text-primary);
	}

	.hero-prompt {
		margin: 0 0 0.75rem;
		color: var(--color-text-secondary);
		font-size: 0.94rem;
		max-width: 600px;
		line-height: 1.5;
	}

	.hero-coverage {
		margin: 0.2rem 0 0;
		font-size: 0.8rem;
		color: var(--color-text-muted);
		line-height: 1.45;
	}

	.utility-strip {
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.85rem 1.25rem;
		text-align: left;
		flex-wrap: wrap;
	}

	.utility-copy {
		margin: 0;
		flex: 1 1 320px;
		font-size: 0.84rem;
		color: var(--color-text-secondary);
		line-height: 1.5;
	}

	.utility-copy strong {
		color: var(--color-text-primary);
		font-weight: 600;
	}

	.utility-actions {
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
		height: 34px;
		padding: 0 0.85rem;
		border-radius: var(--radius-sm);
		font-size: 0.82rem;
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
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
	}

	.action-btn-secondary:hover {
		background: var(--color-bg-hover);
		border-color: var(--color-border-hover);
	}

	@media (max-width: 768px) {
		.home-container {
			padding: 1.4rem 1rem 2.25rem;
		}
	}

	@media (max-width: 640px) {
		.utility-actions {
			width: 100%;
		}

		.action-btn-primary,
		.action-btn-secondary {
			flex: 1 1 auto;
			min-height: 40px;
		}
	}
</style>
