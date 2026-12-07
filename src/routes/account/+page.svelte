<script>
	import { onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import { fetchWithAuth } from '$lib/utils/api';
	import '$lib/styles/account.css';
	import {
		PUBLIC_DELETE_USER_ACCOUNT_FUNCTION_URL,
		PUBLIC_UPDATE_USER_SETTING_FUNCTION_URL
	} from '$env/static/public';
	import { resetDemoWorkspace } from '$lib/demo/demoStore';
	import DeleteAccountModal from '$lib/components/account/DeleteAccountModal.svelte';
	import AccountPreferencesTab from '$lib/components/account/AccountPreferencesTab.svelte';
	import AccountMarketplacesTab from '$lib/components/account/AccountMarketplacesTab.svelte';
	import AccountProfileTab from '$lib/components/account/AccountProfileTab.svelte';

	// State variables
	let showConfirmDialog = false;
	let deleteError = null;
	let demoResetDone = false;
	let settingsError = null;
	let isUpdatingSetting = false;
	let copiedUserId = false;
	let activeTab = 'preferences'; // 'preferences' | 'marketplaces' | 'profile'
	let accountTabReady = false;

	onMount(() => {
		try {
			const saved = localStorage.getItem('seeker_account_tab');
			if (saved && ['preferences', 'marketplaces', 'profile'].includes(saved)) {
				activeTab = saved;
			}
		} catch (e) {
			/* Ignore storage access errors */
		}
		accountTabReady = true;
	});

	$: if (accountTabReady && typeof localStorage !== 'undefined') {
		try {
			localStorage.setItem('seeker_account_tab', activeTab);
		} catch (e) {
			/* Ignore storage access errors */
		}
	}

	// Reactive declarations based on the auth store
	$: user = $auth.user;
	$: token = $auth.token;
	$: isDemo = Boolean($auth.isDemo);
	$: isLoading = $auth.isLoading;

	// Split the user ID into chunks for readability without adding real spaces (facilitates copying)
	$: userIdChunks = $auth.user?.id?.match(/.{1,4}/g) || [];

	// Default settings derived from user payload (guarded against clobbering in-flight saves)
	$: isAdmin =
		!isDemo &&
		(Boolean($auth.user?.isAdmin) || ($auth.user?.roles?.includes('1352632325640294411') ?? false));
	$: isPremiumOrLegacy =
		$auth.user?.membershipTier === 'Premium' || $auth.user?.membershipTier === 'Legacy';

	let settings = {
		stockAlertEnabled: true,
		stockDigestEnabled: true,
		stockDigestHourUtc: 13,
		priceDropAlertEnabled: true,
		priceDropThreshold: 5,
		preferredLanguage: 'en',
		preferredFinish: 'nonfoil',
		minCondition: 'ANY',
		marketplaceCardtraderEnabled: true,
		marketplaceTcgplayerEnabled: true,
		marketplaceEbayEnabled: false,
		marketplaceManapoolEnabled: true,
		marketplaceCardkingdomEnabled: false,
		marketplaceHimarketEnabled: false,
		marketplaceHareruyaEnabled: false,
		marketplaceRutenEnabled: false,
		marketplaceCardmarketEnabled: false
	};

	$: if (!isUpdatingSetting) {
		const s = $auth.user?.settings;
		settings = {
			stockAlertEnabled: s?.stockAlertEnabled ?? true,
			stockDigestEnabled: s?.stockDigestEnabled ?? true,
			stockDigestHourUtc: s?.stockDigestHourUtc ?? 13,
			priceDropAlertEnabled: s?.priceDropAlertEnabled ?? true,
			priceDropThreshold: s?.priceDropThreshold ?? 5,
			preferredLanguage: s?.preferredLanguage || 'en',
			preferredFinish: s?.preferredFinish || 'nonfoil',
			minCondition: s?.minCondition || 'ANY',
			marketplaceCardtraderEnabled: s?.marketplaceCardtraderEnabled ?? true,
			marketplaceTcgplayerEnabled: s?.marketplaceTcgplayerEnabled ?? true,
			marketplaceEbayEnabled: isPremiumOrLegacy ? (s?.marketplaceEbayEnabled ?? false) : false,
			marketplaceManapoolEnabled: s?.marketplaceManapoolEnabled ?? true,
			marketplaceCardkingdomEnabled: isPremiumOrLegacy
				? (s?.marketplaceCardkingdomEnabled ?? false)
				: false,
			marketplaceHimarketEnabled: isPremiumOrLegacy
				? (s?.marketplaceHimarketEnabled ?? false)
				: false,
			marketplaceHareruyaEnabled: isPremiumOrLegacy
				? (s?.marketplaceHareruyaEnabled ?? false)
				: false,
			marketplaceRutenEnabled: isPremiumOrLegacy ? (s?.marketplaceRutenEnabled ?? false) : false,
			marketplaceCardmarketEnabled: isAdmin ? (s?.marketplaceCardmarketEnabled ?? false) : false
		};
	}

	$: totalMarketplaceCount = isAdmin ? 9 : 8;
	$: enabledMarketplaceCount = [
		settings.marketplaceCardtraderEnabled,
		settings.marketplaceTcgplayerEnabled,
		settings.marketplaceManapoolEnabled,
		settings.marketplaceEbayEnabled,
		settings.marketplaceCardkingdomEnabled,
		settings.marketplaceHimarketEnabled,
		settings.marketplaceHareruyaEnabled,
		settings.marketplaceRutenEnabled,
		...(isAdmin ? [settings.marketplaceCardmarketEnabled] : [])
	].filter(Boolean).length;

	async function copyUserId() {
		if (!user?.id) return;
		try {
			await navigator.clipboard.writeText(user.id);
			copiedUserId = true;
			setTimeout(() => {
				copiedUserId = false;
			}, 2000);
		} catch (e) {
			console.error('Failed to copy user ID:', e);
		}
	}

	function getDigestTimeOptions() {
		const options = [];
		const now = new Date();
		for (let utcHour = 0; utcHour < 24; utcHour++) {
			const d = new Date(
				Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), utcHour, 0, 0)
			);
			const localTimeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
			const isDefault = utcHour === 13;
			const label = isDefault ? `${localTimeStr} (Default)` : localTimeStr;
			options.push({ utcHour, localHour: d.getHours(), label });
		}
		options.sort((a, b) => a.localHour - b.localHour);
		return options;
	}

	const digestTimeOptions = getDigestTimeOptions();

	async function updateSetting(settingName, newValue) {
		if (!token && !$auth.isDemo) return;

		isUpdatingSetting = true;
		settingsError = null;
		const oldValue = settings[settingName];
		settings = { ...settings, [settingName]: newValue };

		try {
			const response = await fetchWithAuth(PUBLIC_UPDATE_USER_SETTING_FUNCTION_URL, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					settingName: settingName,
					settingValue: newValue
				})
			});

			if (!response || !response.ok) {
				const status = response?.status;
				const text = await response?.text().catch(() => '(unreadable)');
				console.error(`Failed to update setting. Status: ${status}, Body: ${text}`);
				settings = { ...settings, [settingName]: oldValue };
				settingsError = 'Error updating setting. Please try again.';
				return;
			}

			auth.updateSettings({ [settingName]: newValue });
		} catch (error) {
			console.error('Error in updateSetting:', error);
			settings = { ...settings, [settingName]: oldValue };
			settingsError = 'Error updating setting. Please try again.';
		} finally {
			isUpdatingSetting = false;
		}
	}

	async function handleDeleteAccount() {
		deleteError = null;

		if ($auth.isDemo) {
			showConfirmDialog = false;
			return;
		}

		if (!token) {
			deleteError = 'Action failed: Authentication token is missing.';
			showConfirmDialog = false;
			return;
		}

		const userIdToDelete = user?.id;
		if (!userIdToDelete) {
			deleteError = 'Action failed: User ID is missing.';
			showConfirmDialog = false;
			return;
		}

		try {
			const response = await fetchWithAuth(PUBLIC_DELETE_USER_ACCOUNT_FUNCTION_URL, {
				method: 'DELETE',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({})
			});

			if (!response) {
				deleteError = 'Authentication failed. Please log in again.';
				showConfirmDialog = false;
				return;
			}

			if (!response.ok) {
				let errorText = await response.text();
				try {
					const errorJson = JSON.parse(errorText);
					errorText = errorJson.message || errorJson.error || JSON.stringify(errorJson);
				} catch (e) {
					// Ignore parse error, use raw text
				}
				throw new Error(`Failed to delete account (Status: ${response.status}): ${errorText}`);
			}

			await auth.logout();
		} catch (e) {
			deleteError = e.message;
			console.error('Error deleting account:', e);
		} finally {
			showConfirmDialog = false;
		}
	}

	function handleResetDemo() {
		const fresh = resetDemoWorkspace();
		auth.updateSettings(fresh);
		demoResetDone = true;
		setTimeout(() => (demoResetDone = false), 3000);
	}

	const ACCOUNT_TABS = ['preferences', 'marketplaces', 'profile'];

	function handleAccountTabKeydown(event) {
		const idx = ACCOUNT_TABS.indexOf(activeTab);
		if (idx === -1) return;
		let nextIdx = idx;
		if (event.key === 'ArrowRight') nextIdx = (idx + 1) % ACCOUNT_TABS.length;
		else if (event.key === 'ArrowLeft')
			nextIdx = (idx - 1 + ACCOUNT_TABS.length) % ACCOUNT_TABS.length;
		else if (event.key === 'Home') nextIdx = 0;
		else if (event.key === 'End') nextIdx = ACCOUNT_TABS.length - 1;
		else return;
		event.preventDefault();
		activeTab = ACCOUNT_TABS[nextIdx];
		document.getElementById(`account-tab-${activeTab}`)?.focus();
	}

	function handleKeydown(event) {
		if (event.key === 'Escape') {
			showConfirmDialog = false;
		}
	}
</script>

<svelte:window on:keydown={showConfirmDialog ? handleKeydown : null} />

<svelte:head>
	<title>Account - Seeker</title>
</svelte:head>

{#if isLoading}
	<div class="loading-container">
		<div class="loading-spinner"></div>
		<p>Loading account profile...</p>
	</div>
{:else if !user}
	<div class="error-container">
		<div class="error-icon-box">
			<i class="fa-solid fa-user-xmark"></i>
		</div>
		<p>Could not load user account. You may need to log in again.</p>
		<button class="primary-btn" on:click={() => auth.login()}>
			<i class="fa-solid fa-right-to-bracket"></i>
			<span>Login</span>
		</button>
	</div>
{:else}
	<div class="profile-container">
		<!-- Profile Header Card -->
		<div class="profile-header">
			<div class="profile-left">
				<div class="avatar-wrapper">
					{#if user.id && user.avatar}
						<img
							src="https://cdn.discordapp.com/avatars/{encodeURIComponent(
								String(user.id || '')
							)}/{encodeURIComponent(String(user.avatar || ''))}.png?size=128"
							alt="{user.username}'s avatar"
							class="profile-avatar"
							loading="lazy"
						/>
					{:else}
						<div class="profile-avatar placeholder-avatar">
							<i class="fa-solid fa-user"></i>
						</div>
					{/if}
				</div>
				<div class="profile-title">
					<div class="username-wrapper">
						<h1>{user.globalName || user.global_name || user.username || 'User'}</h1>
						<span class="tier-badge tier-{(user.membershipTier || 'Basic').toLowerCase()}">
							<i
								class="fa-solid {user.membershipTier === 'Legacy'
									? 'fa-crown'
									: user.membershipTier === 'Premium'
										? 'fa-gem'
										: (user.membershipTier || '').toLowerCase() === 'banned'
											? 'fa-ban'
											: 'fa-certificate'}"
							></i>
							{user.membershipTier || 'Basic'}
						</span>
					</div>
					{#if (user.globalName || user.global_name) && user.username}
						<span class="handle-text">@{user.username}</span>
					{/if}
				</div>
			</div>

			<div class="profile-right">
				{#if isDemo}
					<div class="discord-status-badge">
						<i class="fa-solid fa-flask"></i>
						<span>Demo Sandbox</span>
					</div>
				{:else}
					<div class="discord-status-badge">
						<i class="fa-brands fa-discord"></i>
						<span>Discord Connected</span>
					</div>
				{/if}
			</div>
		</div>

		{#if (user.membershipTier || '').toLowerCase() === 'banned'}
			<div class="account-suspended-banner">
				<div class="suspended-icon">
					<i class="fa-solid fa-triangle-exclamation"></i>
				</div>
				<div class="suspended-text">
					<h3>Account Suspended</h3>
					<p>
						Your account has been suspended by an administrator. Automated stock checks, Discord
						alerts, and adding cards to your seeking list are currently disabled.
					</p>
				</div>
			</div>
		{/if}

		<!-- Account Navigation Tabs -->
		<div
			class="account-tabs"
			role="tablist"
			tabindex="-1"
			aria-label="Account Settings Sections"
			on:keydown={handleAccountTabKeydown}
		>
			<button
				id="account-tab-preferences"
				type="button"
				role="tab"
				aria-selected={activeTab === 'preferences'}
				aria-controls="account-panel-preferences"
				tabindex={activeTab === 'preferences' ? 0 : -1}
				class="account-tab"
				class:active={activeTab === 'preferences'}
				on:click={() => (activeTab = 'preferences')}
			>
				<i class="fa-solid fa-sliders"></i>
				<span>Preferences</span>
			</button>
			<button
				id="account-tab-marketplaces"
				type="button"
				role="tab"
				aria-selected={activeTab === 'marketplaces'}
				aria-controls="account-panel-marketplaces"
				tabindex={activeTab === 'marketplaces' ? 0 : -1}
				class="account-tab"
				class:active={activeTab === 'marketplaces'}
				on:click={() => (activeTab = 'marketplaces')}
			>
				<i class="fa-solid fa-store"></i>
				<span>Marketplaces</span>
				<span class="tab-badge">{enabledMarketplaceCount}/{totalMarketplaceCount}</span>
			</button>
			<button
				id="account-tab-profile"
				type="button"
				role="tab"
				aria-selected={activeTab === 'profile'}
				aria-controls="account-panel-profile"
				tabindex={activeTab === 'profile' ? 0 : -1}
				class="account-tab"
				class:active={activeTab === 'profile'}
				on:click={() => (activeTab = 'profile')}
			>
				<i class="fa-solid fa-id-card"></i>
				<span>Account</span>
			</button>
		</div>

		<!-- Profile Sections Grid -->
		<div
			class="profile-content"
			role="tabpanel"
			id="account-panel-{activeTab}"
			aria-labelledby="account-tab-{activeTab}"
		>
			{#if activeTab === 'preferences'}
				<AccountPreferencesTab
					{settingsError}
					{isUpdatingSetting}
					stockAlertEnabled={settings.stockAlertEnabled}
					stockDigestEnabled={settings.stockDigestEnabled}
					stockDigestHourUtc={settings.stockDigestHourUtc}
					priceDropAlertEnabled={settings.priceDropAlertEnabled}
					priceDropThreshold={settings.priceDropThreshold}
					preferredLanguage={settings.preferredLanguage}
					preferredFinish={settings.preferredFinish}
					minCondition={settings.minCondition}
					{digestTimeOptions}
					{updateSetting}
				/>
			{/if}

			{#if activeTab === 'marketplaces'}
				<AccountMarketplacesTab
					{isUpdatingSetting}
					{isPremiumOrLegacy}
					{isAdmin}
					marketplaceCardtraderEnabled={settings.marketplaceCardtraderEnabled}
					marketplaceTcgplayerEnabled={settings.marketplaceTcgplayerEnabled}
					marketplaceManapoolEnabled={settings.marketplaceManapoolEnabled}
					marketplaceEbayEnabled={settings.marketplaceEbayEnabled}
					marketplaceCardkingdomEnabled={settings.marketplaceCardkingdomEnabled}
					marketplaceHimarketEnabled={settings.marketplaceHimarketEnabled}
					marketplaceHareruyaEnabled={settings.marketplaceHareruyaEnabled}
					marketplaceRutenEnabled={settings.marketplaceRutenEnabled}
					marketplaceCardmarketEnabled={settings.marketplaceCardmarketEnabled}
					{updateSetting}
				/>
			{/if}

			{#if activeTab === 'profile'}
				<AccountProfileTab
					{user}
					{token}
					{isDemo}
					{userIdChunks}
					{copiedUserId}
					{demoResetDone}
					{copyUserId}
					onResetDemo={handleResetDemo}
					onRequestDelete={() => (showConfirmDialog = true)}
				/>
			{/if}

			{#if deleteError}
				<div class="error-message" role="alert">
					<i class="fa-solid fa-circle-exclamation"></i>
					<div>
						<strong>Error:</strong>
						{deleteError}
					</div>
				</div>
			{/if}
		</div>
	</div>

	<!-- Delete Account Confirmation Modal -->
	<DeleteAccountModal
		show={showConfirmDialog}
		onCancel={() => (showConfirmDialog = false)}
		onConfirm={handleDeleteAccount}
	/>
{/if}

<style>
	.loading-container,
	.error-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 280px;
		text-align: center;
		padding: 2.5rem 1rem;
		gap: 1rem;
	}

	.loading-spinner {
		width: 44px;
		height: 44px;
		border: 3px solid var(--color-border);
		border-radius: 50%;
		border-top-color: var(--color-primary);
		animation: spin 1s cubic-bezier(0.55, 0.15, 0.45, 0.85) infinite;
	}

	@keyframes spin {
		to {
			transform: rotate(360deg);
		}
	}

	.error-icon-box {
		width: 56px;
		height: 56px;
		border-radius: var(--radius-md);
		background: rgba(239, 68, 68, 0.12);
		color: var(--color-error);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.5rem;
	}

	.primary-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		background: var(--color-primary);
		color: var(--color-text-on-primary);
		border: 1px solid var(--color-primary);
		padding: 0.6rem 1.15rem;
		border-radius: var(--radius-sm);
		font-weight: 600;
		font-size: 0.9rem;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.primary-btn:hover {
		background: var(--color-primary-dark);
		border-color: var(--color-primary-dark);
	}

	.profile-container {
		max-width: 860px;
		margin: 0 auto;
		padding: 1.5rem 1.25rem;
		animation: fadeIn 0.35s ease-out;
	}

	/* Profile Header Card */
	.profile-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1.25rem;
		margin-bottom: 1.5rem;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-top: 2px solid var(--color-primary);
		border-radius: var(--radius-md);
		padding: 1.35rem 1.5rem;
		box-shadow: var(--shadow-sm);
		flex-wrap: wrap;
	}

	.account-suspended-banner {
		display: flex;
		align-items: flex-start;
		gap: 1rem;
		background: rgba(239, 68, 68, 0.12);
		border: 1px solid rgba(239, 68, 68, 0.35);
		border-radius: var(--radius-md);
		padding: 1.25rem 1.5rem;
		margin-bottom: 2rem;
		color: var(--color-text-primary);
	}

	.suspended-icon {
		width: 40px;
		height: 40px;
		border-radius: var(--radius-sm);
		background: rgba(239, 68, 68, 0.2);
		color: var(--color-error);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.25rem;
		flex-shrink: 0;
	}

	.suspended-text h3 {
		margin: 0 0 0.35rem 0;
		color: var(--color-error);
		font-size: 1.05rem;
		font-weight: 700;
	}

	.suspended-text p {
		margin: 0;
		color: var(--color-text-secondary);
		font-size: 0.9rem;
		line-height: 1.45;
	}

	.profile-left {
		display: flex;
		align-items: center;
		gap: 1.25rem;
		flex-wrap: wrap;
	}

	.profile-right {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.avatar-wrapper {
		position: relative;
		width: 72px;
		height: 72px;
		flex-shrink: 0;
	}

	.profile-avatar {
		width: 72px;
		height: 72px;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		box-shadow: var(--shadow-sm);
		object-fit: cover;
		background-color: var(--color-bg-secondary);
	}

	.placeholder-avatar {
		display: flex;
		align-items: center;
		justify-content: center;
		background-color: var(--color-bg-secondary);
		color: var(--color-text-secondary);
		font-size: 1.75rem;
	}

	.profile-title {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}

	.username-wrapper {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.profile-title h1 {
		margin: 0;
		font-size: 1.55rem;
		font-weight: 700;
		letter-spacing: -0.025em;
		color: var(--color-text-primary);
		text-align: left;
	}

	.handle-text {
		font-family: var(--font-mono);
		font-size: 0.84rem;
		font-weight: 500;
		color: var(--color-text-secondary);
	}

	.discord-status-badge {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.42rem 0.78rem;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		border-radius: var(--radius-sm);
		font-family: var(--font-mono);
		font-size: 0.76rem;
		font-weight: 600;
		letter-spacing: 0.02em;
	}

	.profile-content {
		display: flex;
		flex-direction: column;
		gap: 1.25rem;
	}

	.account-tabs {
		display: flex;
		align-items: center;
		gap: 0.35rem;
		margin-bottom: 1.5rem;
		border-bottom: 1px solid var(--color-border);
		overflow-x: auto;
		scrollbar-width: none;
	}

	.account-tabs::-webkit-scrollbar {
		display: none;
	}

	.account-tab {
		display: inline-flex;
		align-items: center;
		gap: 0.48rem;
		padding: 0.68rem 1rem;
		border: none;
		border-bottom: 2px solid transparent;
		border-radius: 0;
		background: transparent;
		color: var(--color-text-secondary);
		font-size: 0.9rem;
		font-weight: 500;
		cursor: pointer;
		white-space: nowrap;
		transition:
			color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.account-tab:hover {
		color: var(--color-text-primary);
		background: transparent;
	}

	.account-tab.active {
		color: var(--color-primary);
		border-bottom-color: var(--color-primary);
		background: transparent;
		font-weight: 600;
	}

	.tab-badge {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 20px;
		height: 19px;
		padding: 0 0.45rem;
		border-radius: var(--radius-xs);
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.72rem;
		font-weight: 600;
		background: var(--color-bg-secondary);
		color: inherit;
	}

	.account-tab.active .tab-badge {
		background: var(--color-primary-alpha);
		color: var(--color-primary);
	}

	.error-message {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		color: var(--color-error);
		background-color: var(--color-error-bg);
		margin-top: 1rem;
		padding: 0.9rem 1.2rem;
		border: 1px solid rgba(239, 68, 68, 0.3);
		border-radius: var(--radius-md);
		font-size: 0.9rem;
	}

	@media (max-width: 640px) {
		.profile-container {
			padding: 1rem 0.85rem;
		}

		.profile-header {
			flex-direction: column;
			align-items: flex-start;
			gap: 0.9rem;
			padding: 1.05rem;
		}

		.avatar-wrapper,
		.profile-avatar {
			width: 56px;
			height: 56px;
		}

		.profile-title h1 {
			font-size: 1.25rem;
		}

		.account-tabs {
			gap: 0.2rem;
		}

		.account-tab {
			padding: 0.6rem 0.75rem;
			font-size: 0.84rem;
		}
	}
</style>
