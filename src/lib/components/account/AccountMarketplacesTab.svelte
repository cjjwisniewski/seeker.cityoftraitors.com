<script>
	import { ACCOUNT_MARKETPLACE_ORDER, MARKETPLACE_BY_KEY } from '$lib/utils/marketplaces';
	import Icon from '$lib/components/Icon.svelte';

	export let settingsError = null;
	export let isUpdatingSetting = false;
	export let isPremiumOrLegacy = false;
	export let isDemo = false;
	export let marketplaceCardtraderEnabled = true;
	export let marketplaceTcgplayerEnabled = true;
	export let marketplaceManapoolEnabled = true;
	export let marketplaceEbayEnabled = false;
	export let marketplaceCardkingdomEnabled = false;
	export let marketplaceHimarketEnabled = false;
	export let marketplaceHareruyaEnabled = false;
	export let marketplaceRutenEnabled = false;
	export let marketplaceCardmarketEnabled = false;
	export let updateSetting;

	const DESCRIPTIONS = {
		cardtrader: { text: 'Global storefront · USD/EUR · All languages.' },
		tcgplayer: { text: 'US storefront · USD · All languages.' },
		manapool: { text: 'US storefront · USD · All languages.' },
		ebay: {
			text: 'US storefront · USD · 24h cadence. ',
			emphasis: 'Seller-authored titles have a higher false-positive rate.'
		},
		cardkingdom: {
			text: 'US storefront · USD. Primarily English singles and Japanese/Phyrexian specialty promos.'
		},
		himarket: {
			text: 'Hong Kong · HKD. Primarily English, Japanese, and Chinese (Traditional & Simplified).'
		},
		hareruya: {
			text: 'Japan · JPY. Primarily Japanese and English printings.'
		},
		ruten: {
			text: 'Taiwan · TWD. Strictly Traditional Chinese (ZHT) and English (EN). ',
			emphasis: 'Seller-authored titles have a higher false-positive rate.'
		},
		cardmarket: {
			text: 'European Union · EUR · 24h cadence · All languages.'
		}
	};

	const ORDERED_MARKETPLACES = ACCOUNT_MARKETPLACE_ORDER.map((k) => MARKETPLACE_BY_KEY[k]);

	$: enabledMap = {
		cardtrader: marketplaceCardtraderEnabled,
		tcgplayer: marketplaceTcgplayerEnabled,
		manapool: marketplaceManapoolEnabled,
		ebay: marketplaceEbayEnabled,
		cardkingdom: marketplaceCardkingdomEnabled,
		himarket: marketplaceHimarketEnabled,
		hareruya: marketplaceHareruyaEnabled,
		ruten: marketplaceRutenEnabled,
		cardmarket: marketplaceCardmarketEnabled
	};
</script>

<section class="profile-section">
	<div class="section-title-row">
		<div class="section-title-icon">
			<Icon name="store" />
		</div>
		<h2>Marketplace Integrations</h2>
	</div>
	{#if settingsError}
		<div class="alert-banner error mini spaced" role="alert">
			<Icon name="alert-triangle" />
			<span>{settingsError}</span>
		</div>
	{/if}
	<div class="settings-content marketplace-grid">
		{#each ORDERED_MARKETPLACES as m (m.key)}
			{@const isChecked = enabledMap[m.key]}
			{@const desc = DESCRIPTIONS[m.key]}
			{@const isDemoExcluded = isDemo && m.key === 'cardmarket'}
			<div class="setting-item">
				<div class="setting-item-left">
					<div class="vendor-avatar {m.badgeClass}-badge">
						<Icon name={m.icon} />
					</div>
					<div class="setting-info">
						<div class="label-with-tier">
							<span class="setting-title">{m.label}</span>
							{#if m.warnBadge}
								<span class="ebay-warn-badge">
									<Icon name="alert-triangle" />
									{m.warnBadge}
								</span>
							{/if}
							{#if m.langScopeBadge}
								<span class="lang-scope-badge">{m.langScopeBadge}</span>
							{/if}
							{#if isDemoExcluded}
								<span class="tier-pill-locked">
									<Icon name="lock" /> Live Only
								</span>
							{:else if m.premiumOnly && !isPremiumOrLegacy}
								<span class="tier-pill-locked">
									<Icon name="lock" /> Premium
								</span>
							{/if}
						</div>
						<span class="setting-desc">
							{desc.text}{#if desc.emphasis}<em>{desc.emphasis}</em>{/if}
						</span>
					</div>
				</div>
				<label class="toggle-switch">
					<input
						type="checkbox"
						aria-label="Enable {m.label} stock checks"
						checked={isChecked}
						on:change={() => updateSetting(m.settingKey, !isChecked)}
						disabled={isUpdatingSetting || isDemoExcluded || (m.premiumOnly && !isPremiumOrLegacy)}
					/>
					<span class="slider round"></span>
				</label>
			</div>
		{/each}
	</div>
</section>

<style>
	.vendor-avatar {
		width: 24px;
		height: 24px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 0.95rem;
		flex-shrink: 0;
		margin-top: 2px;
		color: var(--color-text-muted);
	}

	.ebay-badge {
		font-size: 1.15rem;
	}

	.cardmarket-badge {
		color: var(--color-etherium);
	}

	.lang-scope-badge {
		display: inline-flex;
		align-items: center;
		background: var(--color-primary-alpha);
		border: 1px solid var(--color-primary-border);
		color: var(--color-primary);
		padding: 0.1rem 0.4rem;
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		letter-spacing: 0.04em;
	}

	.ebay-warn-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.28rem;
		background: var(--color-warning-bg);
		border: 1px solid var(--color-warning-border);
		color: var(--color-warning);
		padding: 0.1rem 0.4rem;
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		letter-spacing: 0.02em;
	}

	.label-with-tier {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.tier-pill-locked {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		background: var(--color-etherium-bg);
		border: 1px solid var(--color-etherium-border);
		color: var(--color-etherium);
		padding: 0.12rem 0.45rem;
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-size: 0.6875rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
</style>
