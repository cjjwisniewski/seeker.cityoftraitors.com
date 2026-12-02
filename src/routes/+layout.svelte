<script>
	import { onMount } from 'svelte'; // Import onMount
	import { goto } from '$app/navigation';
	import Footer from '$lib/components/Footer.svelte';
	import { page } from '$app/stores'; // Import the page store
	import { auth } from '$lib/stores/auth'; // Import the auth store
	import { browser } from '$app/environment'; // Import browser check
	import ThemeToggle from '$lib/components/ThemeToggle.svelte'; // Import the theme toggle
	import Logo from '$lib/components/Logo.svelte'; // Import Logo component
	import Banner from '$lib/components/Banner.svelte'; // Import Banner component
	import DemoBanner from '$lib/components/demo/DemoBanner.svelte';
	import DemoAlertPreviewModal from '$lib/components/demo/DemoAlertPreviewModal.svelte';
	import { PUBLIC_GET_BANNER_FUNCTION_URL } from '$env/static/public';
	import { sanitizeInternalRedirect } from '$lib/utils/redirectUtils';

	// Self-hosted fonts & icons (GDPR-compliant, no external font/icon CDNs)
	import '@fontsource/ibm-plex-sans/400.css';
	import '@fontsource/ibm-plex-sans/500.css';
	import '@fontsource/ibm-plex-sans/600.css';
	import '@fontsource/ibm-plex-sans/700.css';
	import '@fontsource/ibm-plex-mono/400.css';
	import '@fontsource/ibm-plex-mono/500.css';
	import '@fontsource/ibm-plex-mono/600.css';
	import '@fortawesome/fontawesome-free/css/all.min.css';

	// Import global styles
	import '$lib/styles/theme.css';
	import '$lib/styles/global.css';
	import '$lib/styles/components.css';

	// Remove export let data; - Data now comes from the auth store

	let showDropdown = false;
	$: showChrome = $page.url.pathname !== '/login';

	// Logout function now calls the auth store's logout method
	const logout = () => {
		showDropdown = false; // Close dropdown
		auth.logout();
	};

	let bannerData = { message: '', type: 'info', enabled: false };

	const fetchBanner = async () => {
		if ($auth.isDemo || (browser && window.location.pathname.startsWith('/demo'))) {
			return;
		}
		try {
			const res = await fetch(PUBLIC_GET_BANNER_FUNCTION_URL);
			if (res.ok) {
				bannerData = await res.json();
			}
		} catch (e) {
			console.error('Failed to fetch banner:', e);
		}
	};

	// Handle token from URL fragment after component mounts
	onMount(async () => {
		fetchBanner();
		if (browser) {
			// Remove the static loading spinner
			const loader = document.getElementById('app-loading');
			if (loader) {
				loader.style.opacity = '0';
				setTimeout(() => loader.remove(), 300);
			}

			// Skip layout fragment handling on /callback where callback/+page.svelte handles it
			if (window.location.pathname === '/callback') {
				return;
			}

			const hashParams = new URLSearchParams(window.location.hash.substring(1));
			const token = hashParams.get('token');
			const rawState = hashParams.get('state') || '/';
			const state = sanitizeInternalRedirect(rawState, window.location.origin);

			if (token) {
				console.log('Layout onMount: Found token in URL fragment. Handling callback...');
				// Always strip the sensitive #token=... fragment immediately from the URL.
				// Use native history.replaceState here because SvelteKit's replaceState()
				// throws "Cannot call replaceState(...) before router is initialized"
				// when called synchronously inside root onMount on initial page load.
				window.history.replaceState(
					window.history.state,
					'',
					window.location.pathname + window.location.search
				);

				const callbackResult = await auth.handleCallback(token);

				if (callbackResult.success) {
					console.log('Layout onMount: Callback successful, navigating to state:', state);
					// Use goto for client-side navigation after successful callback
					await goto(state, { replaceState: true, invalidateAll: true });
				} else {
					console.error(
						'Layout onMount: Callback token handling failed, redirecting to login with error.'
					);
					// Redirect to login page with error
					// Use the specific error from the callback result if available
					const errorCode = encodeURIComponent(callbackResult.error || 'callback_failed');
					await goto(`/login?error=${errorCode}`, { replaceState: true });
				}
			}
		}
	});
</script>

<svelte:window
	on:click={(e) => {
		if (showDropdown && !e.target?.closest?.('.user-dropdown')) {
			showDropdown = false;
		}
	}}
	on:keydown={(e) => {
		if (e.key === 'Escape' && showDropdown) {
			showDropdown = false;
		}
	}}
/>

<div class="layout" class:has-chrome={showChrome}>
	{#if showChrome}
		<Banner {...bannerData} />
		<nav class="navbar" aria-label="Main navigation">
			<div class="nav-content">
				<div class="nav-left">
					<a href="/" class="brand-link">
						<Logo size="1.75rem" className="nav-logo" />
						<span class="brand-name">Seeker</span>
					</a>
				</div>
				<div class="nav-right">
					<a
						href="/"
						class="nav-link search-link"
						class:active={$page.url.pathname === '/'}
						aria-current={$page.url.pathname === '/' ? 'page' : undefined}
						title="Search Cards"
						aria-label="Search Cards"
					>
						<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
						<span class="nav-label">Search</span>
					</a>
					<a
						href="/seeking"
						class="nav-link seeking-link"
						class:active={$page.url.pathname === '/seeking'}
						aria-current={$page.url.pathname === '/seeking' ? 'page' : undefined}
						title="Seeking List"
						aria-label="Seeking List"
					>
						<i class="fa-solid fa-layer-group" aria-hidden="true"></i>
						<span class="nav-label">Seeking</span>
					</a>
					<a
						href="/about"
						class="nav-link about-link"
						class:active={$page.url.pathname === '/about'}
						aria-current={$page.url.pathname === '/about' ? 'page' : undefined}
						title="About"
						aria-label="About"
					>
						<i class="fa-solid fa-circle-info" aria-hidden="true"></i>
						<span class="nav-label">About</span>
					</a>
					{#if $auth.isAuthenticated && $auth.user}
						<div class="user-dropdown">
							<button
								class="user-button"
								on:click={() => (showDropdown = !showDropdown)}
								aria-expanded={showDropdown}
								aria-haspopup="menu"
							>
								{#if $auth.user.avatar}
									<img
										src="https://cdn.discordapp.com/avatars/{encodeURIComponent(
											String($auth.user.id || '')
										)}/{encodeURIComponent(String($auth.user.avatar || ''))}.png"
										alt="{$auth.user.username}'s avatar"
										class="user-avatar"
									/>
								{:else}
									<!-- Placeholder or default avatar if none exists -->
									<div class="user-avatar default-avatar">
										{$auth.user.username.charAt(0).toUpperCase()}
									</div>
								{/if}
								<span class="username">{$auth.user.username}</span>
								<i class="fa-solid fa-chevron-down" aria-hidden="true"></i>
							</button>
							{#if showDropdown}
								<div class="dropdown-menu" role="menu" tabindex="-1">
									<a
										href="/account"
										class="dropdown-item"
										class:active={$page.url.pathname === '/account'}
										role="menuitem"
										on:click={() => (showDropdown = false)}
									>
										<i class="fa-solid fa-user" aria-hidden="true"></i>
										Account
									</a>
									<a
										href="/about"
										class="dropdown-item mobile-only-item"
										class:active={$page.url.pathname === '/about'}
										role="menuitem"
										on:click={() => (showDropdown = false)}
									>
										<i class="fa-solid fa-circle-info" aria-hidden="true"></i>
										About
									</a>
									<!-- Check admin flag from the normalized auth store user object -->
									{#if !$auth.isDemo && $auth.user?.isAdmin}
										<a
											href="/admin"
											class="dropdown-item"
											class:active={$page.url.pathname === '/admin'}
											role="menuitem"
											on:click={() => (showDropdown = false)}
										>
											<i class="fa-solid fa-shield" aria-hidden="true"></i>
											Admin
										</a>
									{/if}
									{#if $auth.isDemo}
										<a
											href="/login"
											class="dropdown-item"
											role="menuitem"
											on:click={() => (showDropdown = false)}
										>
											<i class="fa-solid fa-right-to-bracket" aria-hidden="true"></i>
											Login with Discord
										</a>
									{/if}
									<button on:click={logout} class="dropdown-item" role="menuitem">
										<i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i>
										{$auth.isDemo ? 'Exit Demo' : 'Logout'}
									</button>
									<!-- Add Theme Toggle Here -->
									<div class="dropdown-divider"></div>
									<div class="theme-toggle-container">
										<ThemeToggle />
									</div>
								</div>
							{/if}
						</div>
					{:else if !$auth.isLoading}
						<div class="public-theme-toggle">
							<ThemeToggle />
						</div>
						<!-- Offer both Demo Sandbox and Discord Login for public visitors -->
						<a
							href="/demo"
							data-sveltekit-preload-data="off"
							class="login-button demo-nav-btn"
							title="Try Demo"
							aria-label="Try Demo"
						>
							<span class="demo-try-prefix">Try</span>
							<span>Demo</span>
						</a>
						<a href="/login" class="login-button">Login</a>
					{/if}
				</div>
			</div>
		</nav>
		<DemoBanner />
	{/if}

	<main class={!showChrome ? 'no-padding-top' : ''}>
		{#if !$auth.isLoading}
			<slot />
		{:else}
			<!-- Optional: Show a loading indicator while auth is resolving -->
			<div class="loading-indicator">Loading...</div>
		{/if}
	</main>
	<DemoAlertPreviewModal />
	{#if showChrome}
		<nav class="mobile-bottom-nav" aria-label="Mobile navigation">
			{#if $auth.isAuthenticated && $auth.user}
				<a
					href="/"
					class="mob-tab"
					class:active={$page.url.pathname === '/'}
					aria-current={$page.url.pathname === '/' ? 'page' : undefined}
				>
					<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
					<span>Search</span>
				</a>
				<a
					href="/seeking"
					class="mob-tab"
					class:active={$page.url.pathname === '/seeking'}
					aria-current={$page.url.pathname === '/seeking' ? 'page' : undefined}
				>
					<i class="fa-solid fa-layer-group" aria-hidden="true"></i>
					<span>Seeking</span>
				</a>
				<a
					href="/account"
					class="mob-tab"
					class:active={$page.url.pathname === '/account'}
					aria-current={$page.url.pathname === '/account' ? 'page' : undefined}
				>
					<i class="fa-solid fa-user" aria-hidden="true"></i>
					<span>Account</span>
				</a>
			{:else if !$auth.isLoading}
				<a
					href="/"
					class="mob-tab"
					class:active={$page.url.pathname === '/'}
					aria-current={$page.url.pathname === '/' ? 'page' : undefined}
				>
					<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
					<span>Search</span>
				</a>
				<a href="/demo" data-sveltekit-preload-data="off" class="mob-tab mob-demo-tab">
					<i class="fa-solid fa-flask" aria-hidden="true"></i>
					<span>Demo</span>
				</a>
				<a
					href="/about"
					class="mob-tab"
					class:active={$page.url.pathname === '/about'}
					aria-current={$page.url.pathname === '/about' ? 'page' : undefined}
				>
					<i class="fa-solid fa-circle-info" aria-hidden="true"></i>
					<span>About</span>
				</a>
			{:else}
				<a
					href="/"
					class="mob-tab"
					class:active={$page.url.pathname === '/'}
					aria-current={$page.url.pathname === '/' ? 'page' : undefined}
				>
					<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
					<span>Search</span>
				</a>
				<a
					href="/about"
					class="mob-tab"
					class:active={$page.url.pathname === '/about'}
					aria-current={$page.url.pathname === '/about' ? 'page' : undefined}
				>
					<i class="fa-solid fa-circle-info" aria-hidden="true"></i>
					<span>About</span>
				</a>
			{/if}
		</nav>
		<Footer />
	{/if}
</div>

<style>
	/* Define nav height as variable (adjust value as needed) */

	.navbar {
		position: sticky;
		top: 0;
		left: 0;
		right: 0;
		height: var(--nav-height);
		padding: 0 1rem;
		background: var(--color-bg-elevated);
		z-index: 1000;
		border-top: 2px solid var(--color-primary);
		border-bottom: 1px solid var(--color-border);
		display: flex;
		align-items: center;
		transition:
			background-color var(--transition-normal),
			border-color var(--transition-normal);
	}

	.nav-content {
		width: 100%;
		max-width: 1540px;
		margin: 0 auto;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
	}

	.nav-left {
		flex-shrink: 0;
	}

	.brand-link {
		text-decoration: none;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		color: var(--color-primary);
	}

	.brand-name {
		margin: 0;
		font-size: 1.15rem;
		font-weight: 700;
		color: var(--color-text-primary);
		letter-spacing: -0.025em;
	}

	.nav-right {
		display: flex;
		gap: 0.45rem;
		align-items: center;
	}

	/* Links in nav-right */
	.nav-link {
		color: var(--color-text-secondary);
		text-decoration: none;
		height: 34px;
		padding: 0 0.72rem;
		border-radius: var(--radius-sm);
		border: 1px solid transparent;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.4rem;
		font-size: 0.84rem;
		font-weight: 500;
		white-space: nowrap;
	}

	.nav-link i {
		font-size: 0.8rem;
		opacity: 0.82;
	}

	.nav-link:hover {
		color: var(--color-text-primary);
		background: var(--color-bg-hover);
	}

	.nav-link.active {
		color: var(--color-primary);
		background: var(--color-primary-alpha);
		border-color: var(--color-primary-alpha);
		font-weight: 600;
	}

	.nav-link.active i {
		opacity: 1;
	}

	/* User Dropdown */
	.user-dropdown {
		position: relative;
		display: inline-block;
	}

	.user-button {
		display: flex;
		align-items: center;
		gap: 0.55rem;
		height: 36px;
		padding: 0 0.65rem 0 0.3rem;
		border: 1px solid transparent;
		background: transparent;
		cursor: pointer;
		border-radius: var(--radius-sm);
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.user-button:hover,
	.user-button[aria-expanded='true'] {
		background: var(--color-bg-hover);
		border-color: var(--color-border);
	}

	.user-button i.fa-chevron-down {
		font-size: 0.68em;
		margin-left: 0.15rem;
		transition: transform var(--transition-fast);
		color: var(--color-text-muted);
	}
	.user-button[aria-expanded='true'] i.fa-chevron-down {
		transform: rotate(180deg);
	}

	.user-avatar {
		width: 28px;
		height: 28px;
		border-radius: var(--radius-xs);
		object-fit: cover;
		border: 1px solid var(--color-border);
	}

	/* Style for default avatar placeholder */
	.default-avatar {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 28px;
		height: 28px;
		border-radius: var(--radius-xs);
		background: var(--color-primary);
		color: var(--color-text-on-primary);
		font-weight: 600;
		font-size: 0.85rem;
		border: 1px solid var(--color-primary-dark);
	}

	.username {
		color: var(--color-text-primary);
		font-size: 0.85rem;
		font-weight: 600;
		max-width: 140px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.dropdown-menu {
		position: absolute;
		top: calc(100% + 0.45rem);
		right: 0;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-lg);
		min-width: 185px;
		padding: 0.4rem;
		z-index: 1001;
		transform-origin: top right;
		animation: scaleIn 0.14s ease-out forwards;
	}

	@keyframes scaleIn {
		from {
			opacity: 0;
			transform: scale(0.97);
		}
		to {
			opacity: 1;
			transform: scale(1);
		}
	}

	/* Styling for the divider and container */
	.dropdown-divider {
		height: 1px;
		background-color: var(--color-border);
		margin: 0.4rem 0;
	}

	.theme-toggle-container {
		padding: 0 0.25rem;
		margin-top: 0.2rem;
		display: flex;
		justify-content: center;
	}

	/* Invisible area to prevent menu from closing when moving mouse to it */
	.dropdown-menu::before {
		content: '';
		position: absolute;
		top: -0.5rem;
		left: 0;
		right: 0;
		height: 0.5rem;
	}

	.dropdown-item {
		display: flex;
		align-items: center;
		gap: 0.65rem;
		width: 100%;
		padding: 0.5rem 0.75rem;
		border: none;
		background: none;
		cursor: pointer;
		color: var(--color-text-secondary);
		text-align: left;
		text-decoration: none;
		font-size: 0.85rem;
		white-space: nowrap;
		border-radius: var(--radius-xs);
		transition:
			background-color var(--transition-fast),
			color var(--transition-fast);
		font-weight: 500;
	}

	.dropdown-item i {
		width: 1.15em;
		text-align: center;
		color: var(--color-text-muted);
		transition: color var(--transition-fast);
	}

	.dropdown-item:hover {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.dropdown-item:hover i {
		color: var(--color-primary);
	}

	.dropdown-item.active {
		color: var(--color-primary);
		background: var(--color-primary-alpha);
		font-weight: 600;
	}

	.dropdown-item.active i {
		color: var(--color-primary);
	}

	/* Public Auth / Demo CTAs — restrained primary & secondary hierarchy */
	.login-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.3em;
		height: 34px;
		padding: 0 0.9rem;
		background: var(--color-primary);
		color: var(--color-text-on-primary);
		border: 1px solid var(--color-primary);
		border-radius: var(--radius-sm);
		text-decoration: none;
		font-size: 0.84rem;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
		flex-shrink: 0;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}
	.login-button:hover {
		background: var(--color-primary-dark);
		border-color: var(--color-primary-dark);
	}
	.demo-nav-btn {
		background: var(--color-etherium-bg);
		color: var(--color-etherium);
		border-color: var(--color-etherium-border);
	}
	.demo-nav-btn:hover {
		background: var(--color-etherium);
		border-color: var(--color-etherium);
		color: var(--color-text-on-etherium);
	}

	/* Layout structure */
	.layout {
		display: flex;
		flex-direction: column;
		min-height: 100vh;
	}

	main {
		background: transparent;
		flex: 1;
		animation: fadeIn 0.35s ease-out;
	}

	/* Class to remove padding when navbar is hidden */
	main.no-padding-top {
		padding-top: 0;
	}

	.loading-indicator {
		display: flex;
		justify-content: center;
		align-items: center;
		height: 100%;
		font-size: 1rem;
		color: var(--color-text-secondary);
	}

	.mobile-only-item {
		display: none;
	}

	.mobile-bottom-nav {
		display: none;
	}

	@media (max-width: 768px) {
		.navbar {
			padding: 0 0.75rem;
		}

		.layout.has-chrome {
			padding-bottom: calc(60px + env(safe-area-inset-bottom));
		}

		.nav-content {
			gap: 0.5rem;
		}

		.brand-link {
			gap: 0.35rem;
		}

		.nav-right {
			gap: 0.35rem;
			min-width: 0;
		}

		.nav-link,
		.demo-nav-btn,
		.username,
		.nav-label {
			display: none;
		}

		.mobile-only-item {
			display: flex;
		}

		.user-button {
			gap: 0.35rem;
			padding: 0 0.45rem 0 0.25rem;
		}

		.login-button {
			padding: 0 0.72rem;
			font-size: 0.8rem;
		}

		.mobile-bottom-nav {
			position: fixed;
			bottom: 0;
			left: 0;
			right: 0;
			z-index: 1000;
			background: var(--color-bg-elevated);
			border-top: 1px solid var(--color-border);
			display: grid;
			grid-auto-flow: column;
			grid-auto-columns: minmax(0, 1fr);
			padding: 0.25rem 0.25rem calc(0.25rem + env(safe-area-inset-bottom));
			gap: 0.15rem;
		}

		.mob-tab {
			display: flex;
			flex-direction: column;
			align-items: center;
			justify-content: center;
			gap: 0.2rem;
			min-height: 50px;
			padding: 0.3rem 0.2rem;
			border: 1px solid transparent;
			border-radius: var(--radius-sm);
			background: transparent;
			color: var(--color-text-secondary);
			font-size: 0.69rem;
			font-weight: 500;
			text-decoration: none;
			cursor: pointer;
			line-height: 1.1;
		}

		.mob-tab i {
			font-size: 0.96rem;
		}

		.mob-tab:hover {
			text-decoration: none;
			color: var(--color-text-primary);
		}

		.mob-tab.active {
			color: var(--color-primary);
			background: var(--color-primary-alpha);
			font-weight: 600;
		}

		.mob-demo-tab {
			color: var(--color-etherium);
			border-color: var(--color-etherium-border);
			background: var(--color-etherium-bg);
			font-weight: 600;
		}
	}

	@media (max-width: 480px) {
		.navbar {
			padding: 0 0.625rem;
		}

		.nav-content {
			gap: 0.35rem;
		}

		.brand-name {
			font-size: 1.02rem;
		}

		.nav-right {
			gap: 0.25rem;
		}

		.login-button {
			height: 32px;
			padding: 0 0.6rem;
			font-size: 0.78rem;
		}
	}
</style>
