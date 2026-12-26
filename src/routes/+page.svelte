<script>
	import { auth } from '$lib/stores/auth';
	import CardSearchForm from '$lib/components/CardSearchForm.svelte';
	import CardList from '$lib/components/CardList.svelte';
	import Icon from '$lib/components/Icon.svelte';

	let cards = [];
	let hasSearched = false;

	const handleSearch = (event) => {
		cards = event.detail;
		hasSearched = true;
	};
</script>

<svelte:head>
	<title>Seeker | MTG Stock &amp; Price Monitor</title>
	<meta
		name="description"
		content="Track exact Magic: The Gathering printings, finishes, and languages across 9 US, EU, JP, HK, and TW storefronts, including Cardmarket, with Discord DM alerts."
	/>
	<meta property="og:title" content="Seeker | MTG Stock & Price Monitor" />
	<meta
		property="og:description"
		content="Track exact Magic: The Gathering printings, finishes, and languages across 9 storefronts, including Cardmarket, with Discord DM alerts."
	/>
	<meta property="og:url" content="https://seeker.cityoftraitors.com/" />
	<meta name="twitter:title" content="Seeker | MTG Stock & Price Monitor" />
	<meta
		name="twitter:description"
		content="Track exact Magic: The Gathering printings, finishes, and languages across 9 storefronts, including Cardmarket, with Discord DM alerts."
	/>
</svelte:head>

<div class="home-container">
	<div class="search-hero" class:has-searched={hasSearched}>
		{#if !hasSearched}
			<h1 class="hero-title">Track down your missing pieces.</h1>
			<p class="hero-prompt">
				Search by printing, finish, and language to monitor 9 storefronts (including Cardmarket,
				Hareruya, HiMarket, and Ruten) with Discord DM alerts.
			</p>
		{/if}
		<CardSearchForm on:search={handleSearch} />
	</div>

	{#if !hasSearched}
		{#if !$auth.isAuthenticated}
			<div class="utility-strip">
				<p class="utility-copy">
					New here? Preview a sample seeking list with Moxfield import and Discord DM alerts—no
					sign-in required.
				</p>
				<div class="utility-actions">
					<a href="/about" class="action-btn-secondary">
						<Icon name="info" />
						<span>How It Works</span>
					</a>
					<a href="/demo" data-sveltekit-preload-data="off" class="action-text-link">
						<span>Open Demo</span>
						<span aria-hidden="true">&rarr;</span>
					</a>
				</div>
			</div>
		{:else if $auth.isDemo}
			<div class="utility-strip">
				<p class="utility-copy">
					<strong>Demo mode active.</strong>
					Search any card above to add it with live Scryfall pricing, or return to your seeking list.
				</p>
				<div class="utility-actions">
					<a href="/seeking" class="action-btn-primary">
						<Icon name="layers" />
						<span>View Seeking List</span>
					</a>
				</div>
			</div>
		{/if}
	{/if}

	<CardList {cards} {hasSearched} />
</div>

<style>
	.home-container {
		text-align: left;
		padding: 2rem 1.25rem 3rem;
		max-width: var(--container-workbench, 1080px);
		margin: 0 auto;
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
		max-width: 680px;
		line-height: 1.5;
	}

	.utility-strip {
		margin-top: 1.15rem;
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
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		color: var(--color-primary);
	}

	.action-btn-primary:hover {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.action-btn-secondary {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
	}

	.action-btn-secondary:hover {
		background: var(--color-bg-hover);
		border-color: var(--color-border-hover);
		color: var(--color-text-primary);
	}

	.action-text-link {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0 0.35rem;
		font-size: 0.84rem;
		font-weight: 600;
		color: var(--color-primary);
		text-decoration: none;
		white-space: nowrap;
	}

	.action-text-link:hover {
		text-decoration: underline;
		text-underline-offset: 3px;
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
