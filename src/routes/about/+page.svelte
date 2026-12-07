<script lang="ts">
	import { onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import { MARKETPLACE_ICONS } from '$lib/utils/marketplaces';
	import Icon from '$lib/components/Icon.svelte';
	import type { IconName } from '$lib/components/Icon.svelte';

	let mounted = false;

	onMount(() => {
		mounted = true;
	});

	interface Tier {
		id: string;
		name: string;
		badgeClass: string;
		icon: IconName;
		premium?: boolean;
		features: Record<string, string>;
	}

	const tiers: Tier[] = [
		{
			id: 'basic',
			name: 'Basic',
			badgeClass: 'tier-basic',
			icon: 'award',
			features: {
				'Saved Cards': '25',
				Marketplaces: 'CardTrader, TCGplayer, Mana Pool',
				'Scan Frequency': 'Once per day',
				'On-Demand Checks': '—',
				'Max Price Caps': 'Included',
				'Price Drop Alerts': 'Included'
			}
		},
		{
			id: 'premium',
			name: 'Premium',
			badgeClass: 'tier-premium',
			icon: 'gem',
			premium: true,
			features: {
				'Saved Cards': '150',
				Marketplaces: 'All supported domestic & international marketplaces',
				'Scan Frequency': 'Every 3 hours (24h for eBay)',
				'On-Demand Checks': 'Included',
				'Max Price Caps': 'Included',
				'Price Drop Alerts': 'Included'
			}
		}
	];

	const featureList = Object.keys(tiers[0].features);

	interface StorefrontInfo {
		name: string;
		region: string;
		icon: IconName;
		notes: string;
		beta?: boolean;
	}

	const supportedMarketplaces: StorefrontInfo[] = [
		{
			name: 'CardTrader',
			region: 'Global',
			icon: MARKETPLACE_ICONS.cardtrader,
			notes: 'Deterministic catalog by printing, finish, and language'
		},
		{
			name: 'TCGplayer',
			region: 'US',
			icon: MARKETPLACE_ICONS.tcgplayer,
			notes: 'Deterministic catalog with condition & finish matching'
		},
		{
			name: 'Mana Pool',
			region: 'US',
			icon: MARKETPLACE_ICONS.manapool,
			notes: 'Deterministic US singles marketplace'
		},
		{
			name: 'Card Kingdom',
			region: 'US',
			icon: MARKETPLACE_ICONS.cardkingdom,
			notes: 'Single-retailer graded inventory (NM / EX / VG / G)'
		},
		{
			name: 'eBay',
			region: 'US',
			icon: MARKETPLACE_ICONS.ebay,
			notes: 'Seller-authored Buy It Now listings (24h scan cycle)'
		},
		{
			name: 'HiMarket',
			region: 'HK',
			icon: MARKETPLACE_ICONS.himarket,
			notes: 'Hong Kong storefront with HKD-to-USD conversion'
		},
		{
			name: 'Hareruya',
			region: 'JP',
			icon: MARKETPLACE_ICONS.hareruya,
			notes: 'Japanese retailer catalog with JPY-to-USD conversion'
		},
		{
			name: 'Ruten',
			region: 'TW',
			icon: MARKETPLACE_ICONS.ruten,
			notes: 'Taiwan seller-authored listings (Traditional Chinese & English)'
		},
		{
			name: 'Cardmarket',
			region: 'EU',
			icon: MARKETPLACE_ICONS.cardmarket,
			notes: 'European marketplace with EUR-to-USD conversion (limited rollout)',
			beta: true
		}
	];

	const slashCommands = [
		{ cmd: '/seeker add', desc: 'Add a card printing, finish, and language to your list' },
		{ cmd: '/seeker price', desc: 'Check live lowest prices across enabled marketplaces' },
		{ cmd: '/seeker history', desc: 'View historical price snapshots for a card' },
		{ cmd: '/seeker digest', desc: 'Send your current in-stock digest to Discord' },
		{ cmd: '/seeker delete', desc: 'Remove a card from your seeking list' },
		{ cmd: '/seeker settings', desc: 'Inspect or toggle alerts and preferences' }
	];
</script>

{#if mounted}
	<div class="about-container">
		<div class="about-content">
			<h1>About Seeker</h1>
			<p class="about-lead">
				Seeker helps Magic: The Gathering collectors track down exact card printings across domestic
				and international storefronts. Whether you're hunting an old-frame foil, a specific foreign
				printing, or a missing Reserve List staple, Seeker checks storefronts every 3 to 24 hours
				and notifies you via Discord when matching stock appears.
			</p>

			<div class="contact-card">
				<div class="contact-icon">
					<Icon name="discord" />
				</div>
				<div class="contact-details">
					<strong>Questions, feedback, or invite requests?</strong>
					<span>
						Reach out to <a
							href="https://discord.com/users/213058259076913152"
							target="_blank"
							rel="noopener noreferrer">@undomian</a
						> on the City of Traitors Discord.
					</span>
				</div>
				{#if !$auth.isAuthenticated}
					<a href="/demo" data-sveltekit-preload-data="off" class="about-demo-cta">
						<Icon name="flask" />
						<span>Try Interactive Demo</span>
					</a>
				{/if}
			</div>

			<h2>Membership Tiers</h2>
			<p>Compare standard watchlist access and expanded multi-store scanning.</p>

			<div class="tier-comparison desktop-only">
				<table>
					<thead>
						<tr>
							<th>Feature</th>
							{#each tiers as tier}
								<th class={tier.premium ? 'premium-col' : ''}>
									<span class="tier-badge {tier.badgeClass}">
										<Icon name={tier.icon} />
										{tier.name}
									</span>
								</th>
							{/each}
						</tr>
					</thead>
					<tbody>
						{#each featureList as feature}
							<tr>
								<td>{feature}</td>
								{#each tiers as tier}
									<td class={tier.premium ? 'premium-col' : ''}>{tier.features[feature]}</td>
								{/each}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			<div class="tier-cards-container mobile-only">
				{#each tiers as tier}
					<div class="tier-card {tier.id} {tier.premium ? 'premium-col' : ''}">
						<div class="tier-card-header">
							<span class="tier-badge {tier.badgeClass}">
								<Icon name={tier.icon} />
								{tier.name}
							</span>
						</div>
						<ul class="tier-card-features">
							{#each featureList as feature}
								<li>
									<span class="feature-label">{feature}</span>
									<span class="feature-value">{tier.features[feature]}</span>
								</li>
							{/each}
						</ul>
					</div>
				{/each}
			</div>

			<h2>Supported Storefronts</h2>
			<p>
				Seeker monitors 9 domestic and international storefronts with exact set, finish, and
				language matching (8 live stores included in the interactive demo; Cardmarket EU is
				currently in limited beta):
			</p>
			<div class="storefronts-table-wrap">
				<table class="storefronts-table">
					<thead>
						<tr>
							<th>Storefront</th>
							<th>Region</th>
							<th>Notes</th>
						</tr>
					</thead>
					<tbody>
						{#each supportedMarketplaces as mk}
							<tr class:beta-row={mk.beta}>
								<td class="store-cell">
									<span class="store-name-wrap">
										<Icon name={mk.icon} class="store-icon" />
										<span class="store-name">{mk.name}</span>
										{#if mk.beta}
											<span class="store-beta-tag" title="Currently in limited beta rollout">
												Beta
											</span>
										{/if}
									</span>
								</td>
								<td class="region-cell">{mk.region}</td>
								<td class="notes-cell">{mk.notes}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			<h2>Discord Bot Commands</h2>
			<p>
				Manage your seeking list and check live prices directly from Discord using
				<code class="inline-code">/seeker</code> slash commands:
			</p>
			<div class="commands-grid">
				{#each slashCommands as item}
					<div class="command-card">
						<code class="command-name">{item.cmd}</code>
						<span class="command-desc">{item.desc}</span>
					</div>
				{/each}
			</div>
		</div>
	</div>
{/if}

<style>
	.about-container {
		padding: 1.75rem 1rem 3rem;
		max-width: 880px;
		margin: 0 auto;
		animation: fadeIn 0.35s ease-out;
	}

	.about-content {
		text-align: left;
		background: var(--color-bg-elevated);
		padding: 2rem 2.25rem;
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-sm);
		border: 1px solid var(--color-border);
	}

	.about-content h1 {
		text-align: left;
		margin: 0 0 0.75rem;
		font-size: 1.6rem;
		font-weight: 700;
		letter-spacing: -0.025em;
		color: var(--color-text-primary);
	}

	.about-lead {
		margin-top: 0;
		font-size: 0.96rem;
		color: var(--color-text-secondary);
		line-height: 1.65;
	}

	.contact-card {
		display: flex;
		align-items: center;
		gap: 0.95rem;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0.95rem 1.15rem;
		margin: 1.4rem 0;
	}

	.contact-icon {
		font-size: 1.45rem;
		color: #5865f2;
		display: flex;
		align-items: center;
		justify-content: center;
		flex-shrink: 0;
	}

	.contact-details {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		font-size: 0.88rem;
	}

	.contact-details strong {
		color: var(--color-text-primary);
		font-weight: 600;
	}

	.contact-details span {
		color: var(--color-text-secondary);
	}

	.about-content h2 {
		margin-top: 2rem;
		margin-bottom: 0.65rem;
		color: var(--color-text-primary);
		font-size: 1.2rem;
		font-weight: 700;
		letter-spacing: -0.015em;
		border-bottom: 1px solid var(--color-border);
		padding-bottom: 0.45rem;
	}

	p {
		color: var(--color-text-secondary);
		font-size: 0.92rem;
		line-height: 1.6;
	}

	a {
		color: var(--color-primary);
		text-decoration: none;
		font-weight: 500;
	}

	a:hover {
		text-decoration: underline;
	}

	.inline-code {
		font-family: var(--font-mono);
		font-size: 0.84em;
		padding: 0.1rem 0.35rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-primary);
	}

	/* Membership Tier Table — Restrained Esper Etherium framing */
	.tier-comparison {
		margin: 1.25rem 0;
	}

	.tier-comparison table {
		width: 100%;
		border-collapse: separate;
		border-spacing: 0;
		border-radius: var(--radius-md);
		overflow: hidden;
		border: 1px solid var(--color-border);
	}

	.tier-comparison th,
	.tier-comparison td {
		padding: 0.85rem 1rem;
		text-align: left;
		border-bottom: 1px solid var(--color-border);
	}

	.tier-comparison th {
		background-color: var(--color-bg-secondary);
		color: var(--color-text-secondary);
		font-family: var(--font-mono);
		font-weight: 600;
		text-transform: uppercase;
		font-size: 0.72rem;
		letter-spacing: 0.06em;
	}

	.tier-comparison tr:last-child td {
		border-bottom: none;
	}

	.tier-comparison td {
		font-size: 0.9rem;
		color: var(--color-text-secondary);
	}

	.tier-comparison td:first-child {
		font-weight: 600;
		color: var(--color-text-primary);
		background-color: var(--color-bg-secondary);
		width: 30%;
	}

	.tier-comparison th:not(:first-child),
	.tier-comparison td:not(:first-child) {
		text-align: center;
	}

	.tier-comparison .premium-col {
		background: var(--color-etherium-bg);
		color: var(--color-text-primary);
		border-left: 1px solid var(--color-etherium-border);
	}

	.tier-comparison td.premium-col {
		font-weight: 500;
	}

	/* Mobile Tier Cards */
	.tier-cards-container {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		margin: 1.25rem 0;
	}

	.tier-card {
		background: var(--color-bg-secondary);
		border-radius: var(--radius-md);
		padding: 1.25rem;
		border: 1px solid var(--color-border);
	}

	.tier-card.premium-col {
		background: var(--color-etherium-bg);
		border: 1px solid var(--color-etherium-border);
	}

	.tier-card-header {
		text-align: center;
		margin-bottom: 1rem;
		padding-bottom: 0.85rem;
		border-bottom: 1px solid var(--color-border);
	}

	.premium-col .tier-card-header {
		border-bottom-color: var(--color-etherium-border);
	}

	.tier-card-features {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
	}

	.tier-card-features li {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.45rem 0;
		border-bottom: 1px solid var(--color-border);
		gap: 1rem;
	}

	.tier-card-features li:last-child {
		border-bottom: none;
	}

	.premium-col .tier-card-features li {
		border-bottom-color: var(--color-etherium-border);
	}

	.feature-label {
		font-weight: 600;
		font-size: 0.84rem;
		color: var(--color-text-secondary);
		flex-shrink: 0;
	}

	.feature-value {
		font-size: 0.88rem;
		color: var(--color-text-primary);
		text-align: right;
		font-weight: 500;
	}

	/* Responsive Visibility */
	.desktop-only {
		display: block;
	}

	.mobile-only {
		display: none;
	}

	/* Supported Storefronts Reference Table */
	.storefronts-table-wrap {
		margin: 1rem 0 1.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		overflow-x: auto;
	}

	.storefronts-table {
		width: 100%;
		border-collapse: collapse;
		text-align: left;
	}

	.storefronts-table th {
		background: var(--color-bg-secondary);
		color: var(--color-text-secondary);
		font-family: var(--font-mono);
		font-size: 0.72rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		padding: 0.65rem 0.9rem;
		border-bottom: 1px solid var(--color-border);
	}

	.storefronts-table td {
		padding: 0.65rem 0.9rem;
		border-bottom: 1px solid var(--color-border-light);
		font-size: 0.86rem;
		vertical-align: middle;
	}

	.storefronts-table tbody tr:last-child td {
		border-bottom: none;
	}

	.storefronts-table tbody tr.beta-row {
		background: var(--color-etherium-bg);
	}

	.store-cell {
		white-space: nowrap;
	}

	.store-name-wrap {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
	}

	.store-name-wrap :global(.store-icon) {
		color: var(--color-text-muted);
		font-size: 0.95rem;
	}

	.beta-row .store-name-wrap :global(.store-icon) {
		color: var(--color-etherium);
	}

	.store-name {
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.store-beta-tag {
		font-family: var(--font-mono);
		font-size: 0.64rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-etherium);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-etherium-border);
		border-radius: var(--radius-xs);
		padding: 0.06rem 0.34rem;
	}

	.region-cell {
		font-family: var(--font-mono);
		font-size: 0.76rem;
		font-weight: 500;
		color: var(--color-text-muted);
		white-space: nowrap;
	}

	.notes-cell {
		color: var(--color-text-secondary);
		line-height: 1.45;
	}

	/* Discord Commands */
	.commands-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
		gap: 0.65rem;
		margin-top: 1rem;
	}

	.command-card {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.35rem;
		padding: 0.8rem 0.9rem;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
	}

	.command-name {
		font-family: var(--font-mono);
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--color-primary);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-xs);
		padding: 0.12rem 0.42rem;
	}

	.command-desc {
		font-size: 0.82rem;
		color: var(--color-text-secondary);
		line-height: 1.45;
	}

	.about-demo-cta {
		margin-left: auto;
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		height: 34px;
		padding: 0 0.85rem;
		border-radius: var(--radius-sm);
		background: var(--color-primary);
		border: 1px solid var(--color-primary);
		color: var(--color-text-on-primary);
		text-decoration: none;
		font-size: 0.82rem;
		font-weight: 600;
		white-space: nowrap;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.about-demo-cta:hover {
		background: var(--color-primary-dark);
		border-color: var(--color-primary-dark);
		text-decoration: none;
	}

	@media (max-width: 600px) {
		.desktop-only {
			display: none;
		}

		.mobile-only {
			display: block;
		}

		.about-container {
			padding: 1rem;
		}

		.about-content {
			padding: 1.35rem;
		}

		.contact-card {
			flex-wrap: wrap;
			padding: 0.9rem 1rem;
		}

		.about-demo-cta {
			margin-left: 0;
			width: 100%;
			justify-content: center;
		}

		.commands-grid {
			grid-template-columns: 1fr;
		}

		.storefronts-table th,
		.storefronts-table td {
			padding: 0.55rem 0.65rem;
			font-size: 0.8rem;
		}

		.storefronts-table th:last-child,
		.notes-cell {
			min-width: 180px;
		}
	}
</style>
