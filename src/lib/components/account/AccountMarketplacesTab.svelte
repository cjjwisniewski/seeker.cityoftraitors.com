<script>
	import { MARKETPLACE_ICONS } from '$lib/utils/marketplaces';
	import Icon from '$lib/components/Icon.svelte';

	export let isUpdatingSetting = false;
	export let isPremiumOrLegacy = false;
	export const isAdmin = false;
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
</script>

<section class="profile-section">
	<div class="section-title-row">
		<div class="section-title-icon">
			<Icon name="store" />
		</div>
		<h2>Marketplace Integrations</h2>
	</div>
	<div class="settings-content marketplace-grid">
		<div class="setting-item">
			<div class="setting-item-left">
				<div class="vendor-avatar ct-badge">
					<Icon name={MARKETPLACE_ICONS.cardtrader} />
				</div>
				<div class="setting-info">
					<span class="setting-title">CardTrader</span>
					<span class="setting-desc">Global storefront · USD/EUR · All languages.</span>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable CardTrader stock checks"
					checked={marketplaceCardtraderEnabled}
					on:change={() =>
						updateSetting('marketplaceCardtraderEnabled', !marketplaceCardtraderEnabled)}
					disabled={isUpdatingSetting}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="vendor-avatar tcg-badge">
					<Icon name={MARKETPLACE_ICONS.tcgplayer} />
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">TCGplayer</span>
					</div>
					<span class="setting-desc">US storefront · USD · All languages.</span>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable TCGplayer stock checks"
					checked={marketplaceTcgplayerEnabled}
					on:change={() =>
						updateSetting('marketplaceTcgplayerEnabled', !marketplaceTcgplayerEnabled)}
					disabled={isUpdatingSetting}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="vendor-avatar manapool-badge">
					<Icon name={MARKETPLACE_ICONS.manapool} />
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">Mana Pool</span>
					</div>
					<span class="setting-desc">US storefront · USD · All languages.</span>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable Mana Pool stock checks"
					checked={marketplaceManapoolEnabled}
					on:change={() => updateSetting('marketplaceManapoolEnabled', !marketplaceManapoolEnabled)}
					disabled={isUpdatingSetting}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="vendor-avatar ebay-badge">
					<Icon name={MARKETPLACE_ICONS.ebay} />
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">eBay</span>
						<span class="ebay-warn-badge">
							<Icon name="alert-triangle" /> High False-Positive Rate
						</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<Icon name="lock" /> Premium
							</span>
						{/if}
					</div>
					<span class="setting-desc"
						>US storefront · USD (24h cadence). <em
							>Seller-authored titles have a higher false-positive rate.</em
						></span
					>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable eBay stock checks"
					checked={marketplaceEbayEnabled}
					on:change={() => updateSetting('marketplaceEbayEnabled', !marketplaceEbayEnabled)}
					disabled={isUpdatingSetting || !isPremiumOrLegacy}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="vendor-avatar cardkingdom-badge">
					<Icon name={MARKETPLACE_ICONS.cardkingdom} />
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">Card Kingdom</span>
						<span class="lang-scope-badge">EN · SPECIALTY PROMOS</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<Icon name="lock" /> Premium
							</span>
						{/if}
					</div>
					<span class="setting-desc"
						>US storefront · USD. Primarily <strong>English</strong> singles and
						<strong>Japanese/Phyrexian specialty promos</strong>.</span
					>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable Card Kingdom stock checks"
					checked={marketplaceCardkingdomEnabled}
					on:change={() =>
						updateSetting('marketplaceCardkingdomEnabled', !marketplaceCardkingdomEnabled)}
					disabled={isUpdatingSetting || !isPremiumOrLegacy}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="vendor-avatar himarket-badge">
					<Icon name={MARKETPLACE_ICONS.himarket} />
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">HiMarket</span>
						<span class="lang-scope-badge">EN · JA · ZHT · ZHS</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<Icon name="lock" /> Premium
							</span>
						{/if}
					</div>
					<span class="setting-desc"
						>Hong Kong · HKD. Primarily <strong>English</strong>, <strong>Japanese</strong>, and
						<strong>Chinese (Traditional &amp; Simplified)</strong>.</span
					>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable HiMarket stock checks"
					checked={marketplaceHimarketEnabled}
					on:change={() => updateSetting('marketplaceHimarketEnabled', !marketplaceHimarketEnabled)}
					disabled={isUpdatingSetting || !isPremiumOrLegacy}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="vendor-avatar hareruya-badge">
					<Icon name={MARKETPLACE_ICONS.hareruya} />
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">Hareruya</span>
						<span class="lang-scope-badge">JA · EN</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<Icon name="lock" /> Premium
							</span>
						{/if}
					</div>
					<span class="setting-desc"
						>Japan · JPY. Primarily <strong>Japanese</strong> and <strong>English</strong> printings.</span
					>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable Hareruya stock checks"
					checked={marketplaceHareruyaEnabled}
					on:change={() => updateSetting('marketplaceHareruyaEnabled', !marketplaceHareruyaEnabled)}
					disabled={isUpdatingSetting || !isPremiumOrLegacy}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="vendor-avatar ruten-badge">
					<Icon name={MARKETPLACE_ICONS.ruten} />
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">Ruten</span>
						<span class="ebay-warn-badge">
							<Icon name="alert-triangle" /> High False-Positive Rate
						</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<Icon name="lock" /> Premium
							</span>
						{/if}
					</div>
					<span class="setting-desc"
						>Taiwan · TWD. Strictly <strong>Traditional Chinese (ZHT)</strong> and
						<strong>English (EN)</strong>.
						<em>Seller-authored titles have a higher false-positive rate.</em></span
					>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable Ruten stock checks"
					checked={marketplaceRutenEnabled}
					on:change={() => updateSetting('marketplaceRutenEnabled', !marketplaceRutenEnabled)}
					disabled={isUpdatingSetting || !isPremiumOrLegacy}
				/>
				<span class="slider round"></span>
			</label>
		</div>

		<div class="setting-item">
			<div class="setting-item-left">
				<div class="vendor-avatar cardmarket-badge">
					<Icon name={MARKETPLACE_ICONS.cardmarket} />
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">Cardmarket</span>
						<span class="lang-scope-badge">BETA · DAILY</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<Icon name="lock" /> Premium
							</span>
						{/if}
					</div>
					<span class="setting-desc"
						>European Union · EUR (24h cadence). <em>Still in beta — scans once a day.</em></span
					>
				</div>
			</div>
			<label class="toggle-switch">
				<input
					type="checkbox"
					aria-label="Enable Cardmarket stock checks"
					checked={marketplaceCardmarketEnabled}
					on:change={() =>
						updateSetting('marketplaceCardmarketEnabled', !marketplaceCardmarketEnabled)}
					disabled={isUpdatingSetting || !isPremiumOrLegacy}
				/>
				<span class="slider round"></span>
			</label>
		</div>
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
	}

	.ct-badge,
	.tcg-badge,
	.ebay-badge,
	.manapool-badge,
	.cardkingdom-badge,
	.himarket-badge,
	.hareruya-badge,
	.ruten-badge {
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
		font-size: 0.66rem;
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
		font-size: 0.66rem;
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
		font-size: 0.66rem;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
</style>
