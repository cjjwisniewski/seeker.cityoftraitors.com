<script>
	import { MARKETPLACE_ICONS } from '$lib/utils/marketplaces';

	export let isUpdatingSetting = false;
	export let isPremiumOrLegacy = false;
	export let isAdmin = false;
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
			<i class="fa-solid fa-store"></i>
		</div>
		<h2>Marketplace Integrations</h2>
	</div>
	<div class="settings-content marketplace-grid">
		<div class="setting-item">
			<div class="setting-item-left">
				<div class="vendor-avatar ct-badge">
					<i class={MARKETPLACE_ICONS.cardtrader}></i>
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
					<i class={MARKETPLACE_ICONS.tcgplayer}></i>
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
					<i class={MARKETPLACE_ICONS.manapool}></i>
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
					<i class={MARKETPLACE_ICONS.ebay}></i>
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">eBay</span>
						<span class="ebay-warn-badge">
							<i class="fa-solid fa-triangle-exclamation"></i> High False-Positive Rate
						</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<i class="fa-solid fa-lock"></i> Premium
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
					<i class={MARKETPLACE_ICONS.cardkingdom}></i>
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">Card Kingdom</span>
						<span class="lang-scope-badge">EN · SPECIALTY PROMOS</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<i class="fa-solid fa-lock"></i> Premium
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
					<i class={MARKETPLACE_ICONS.himarket}></i>
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">HiMarket</span>
						<span class="lang-scope-badge">EN · JA · ZHT · ZHS</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<i class="fa-solid fa-lock"></i> Premium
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
					<i class={MARKETPLACE_ICONS.hareruya}></i>
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">Hareruya</span>
						<span class="lang-scope-badge">JA · EN</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<i class="fa-solid fa-lock"></i> Premium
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
					<i class={MARKETPLACE_ICONS.ruten}></i>
				</div>
				<div class="setting-info">
					<div class="label-with-tier">
						<span class="setting-title">Ruten</span>
						<span class="lang-scope-badge">ZHT · EN ONLY</span>
						<span class="ebay-warn-badge">
							<i class="fa-solid fa-triangle-exclamation"></i> High False-Positive Rate
						</span>
						{#if !isPremiumOrLegacy}
							<span class="tier-pill-locked">
								<i class="fa-solid fa-lock"></i> Premium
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

		{#if isAdmin}
			<div class="setting-item">
				<div class="setting-item-left">
					<div class="vendor-avatar cardmarket-badge">
						<i class={MARKETPLACE_ICONS.cardmarket}></i>
					</div>
					<div class="setting-info">
						<div class="label-with-tier">
							<span class="setting-title">Cardmarket</span>
							<span class="lang-scope-badge">ADMIN ONLY</span>
						</div>
						<span class="setting-desc">European Union · EUR · Admin-enabled beta.</span>
					</div>
				</div>
				<label class="toggle-switch">
					<input
						type="checkbox"
						aria-label="Enable Cardmarket stock checks"
						checked={marketplaceCardmarketEnabled}
						on:change={() =>
							updateSetting('marketplaceCardmarketEnabled', !marketplaceCardmarketEnabled)}
						disabled={isUpdatingSetting}
					/>
					<span class="slider round"></span>
				</label>
			</div>
		{/if}
	</div>
</section>

<style>
	.vendor-avatar {
		width: 36px;
		height: 36px;
		border-radius: var(--radius-sm);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1rem;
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
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-primary);
	}

	.ebay-badge {
		font-size: 1.25rem;
	}

	.cardmarket-badge {
		background: var(--color-etherium-bg);
		border: 1px solid var(--color-etherium-border);
		color: var(--color-etherium);
	}

	.lang-scope-badge {
		display: inline-flex;
		align-items: center;
		background: var(--color-primary-alpha);
		border: 1px solid rgba(77, 136, 229, 0.3);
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
