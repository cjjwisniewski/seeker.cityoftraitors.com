<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { auth } from '$lib/stores/auth'; // Import the auth store
	import Logo from '$lib/components/Logo.svelte'; // Import Logo component

	// Remove redirectTo logic - it's handled by auth store now
	let errorMessage = '';

	onMount(() => {
		// Error handling: strictly map error codes from an allowlist (never render arbitrary ?message= query text)
		const error = $page.url.searchParams.get('error');

		if (error) {
			console.log('Login error detected:', { error });
			switch (error) {
				case 'server_required':
					errorMessage = 'Login failed: You must be a member of the required Discord server.';
					break;
				case 'role_required':
					errorMessage =
						'Login failed: You do not have the required "Seeker" role in the Discord server.';
					break;
				case 'callback_failed':
					errorMessage =
						'Authentication failed after callback. This might be due to missing roles or an issue fetching user details. Please ensure you have the "Seeker" role in Discord.';
					break;
				case 'discord_api_error':
					errorMessage = 'Communication error with Discord. Please try again later.';
					break;
				case 'config_error':
					errorMessage = 'Server configuration error prevents login.';
					break;
				case 'no_code':
					errorMessage = 'Authorization code missing from Discord callback.';
					break;
				case 'invalid_state':
					errorMessage = 'Your login session expired or was invalid. Please try again.';
					break;
				case 'access_denied':
					errorMessage =
						'Access was denied. Please ensure you authorized Discord login and hold the required role.';
					break;
				case 'invalid_token':
					errorMessage =
						'Your authentication token was invalid or expired. Please try logging in again.';
					break;
				case 'no_token':
					errorMessage =
						'No authentication token was received from the login callback. Please try again.';
					break;
				case 'invalid_callback':
					errorMessage = 'The login callback parameters were invalid. Please try logging in again.';
					break;
				default:
					errorMessage = 'An unknown authentication error occurred. Please try logging in again.';
			}
		}
	});
</script>

<svelte:head>
	<title>Login - Seeker</title>
</svelte:head>

<div class="login-container">
	<div class="login-box">
		<div class="login-logo">
			<Logo size="4rem" />
		</div>
		<h2>Welcome to Seeker</h2>
		<p class="subtitle">Track down your missing pieces.</p>

		{#if errorMessage}
			<div class="error" role="alert">
				{errorMessage}
			</div>
		{/if}

		<button on:click={() => auth.login()} class="login-button">
			<i class="fa-brands fa-discord" aria-hidden="true"></i>
			Login with Discord
		</button>

		<div class="demo-divider"><span>or explore without signing in</span></div>

		<button
			type="button"
			class="demo-button"
			on:click={() => {
				auth.enterDemoMode(true);
				goto('/seeking');
			}}
		>
			<i class="fa-solid fa-flask" aria-hidden="true"></i>
			Try Interactive Demo (No Login Required)
		</button>
		<p class="demo-hint">
			Browse 12 curated cards across 8 marketplaces in demo mode, test live Scryfall search/import,
			and preview Discord alerts locally.
		</p>
	</div>
</div>

<style>
	.login-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: calc(100vh - 4rem);
		padding: 2rem;
		background: transparent;
		animation: fadeIn 0.35s ease-out;
	}

	.login-box {
		background-color: var(--color-bg-elevated);
		padding: 2rem;
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-md);
		text-align: center;
		max-width: 410px;
		width: 100%;
		margin-bottom: 2rem;
		border: 1px solid var(--color-border);
		border-top: 2px solid var(--color-primary);
	}

	.login-logo {
		margin-bottom: 1.25rem;
		color: var(--color-primary);
		display: flex;
		justify-content: center;
	}

	.login-box h2 {
		margin: 0;
		font-size: 1.65rem;
		font-weight: 700;
		letter-spacing: -0.025em;
		color: var(--color-text-primary);
	}

	.subtitle {
		color: var(--color-text-secondary);
		font-size: 0.92rem;
		margin: 0.4rem 0 1.5rem;
	}

	.login-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.65rem;
		height: 42px;
		padding: 0 1.4rem;
		background-color: #5865f2; /* Discord Blurple */
		color: #ffffff;
		text-decoration: none;
		border-radius: var(--radius-sm);
		font-weight: 600;
		font-size: 0.92rem;
		transition: background-color var(--transition-fast);
		width: 100%;
		border: 1px solid #4752c4;
		cursor: pointer;
	}

	.login-button:hover {
		background-color: #4752c4;
	}

	.login-button i {
		font-size: 1.1rem;
	}

	.error {
		background-color: var(--color-error-bg);
		border: 1px solid var(--color-error-border);
		color: var(--color-error);
		padding: 0.85rem 1rem;
		border-radius: var(--radius-sm);
		margin: 1rem 0;
		font-size: 0.86rem;
		line-height: 1.45;
		text-align: center;
	}

	.demo-divider {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin: 1.25rem 0 1rem;
		color: var(--color-text-muted);
		font-family: var(--font-mono);
		font-size: 0.7rem;
		text-transform: uppercase;
		letter-spacing: 0.06em;
	}

	.demo-divider::before,
	.demo-divider::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--color-border);
	}

	.demo-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.55rem;
		height: 42px;
		padding: 0 1.2rem;
		background: var(--color-etherium-bg);
		color: var(--color-etherium);
		border: 1px solid var(--color-etherium-border);
		border-radius: var(--radius-sm);
		font-weight: 600;
		font-size: 0.88rem;
		width: 100%;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.demo-button:hover {
		background: var(--color-etherium);
		border-color: var(--color-etherium);
		color: var(--color-text-on-etherium);
	}

	.demo-hint {
		margin: 0.65rem 0 0;
		font-size: 0.78rem;
		color: var(--color-text-muted);
		line-height: 1.45;
	}

	@media (max-width: 480px) {
		.login-container {
			padding: 1rem;
		}

		.login-box {
			padding: 1.5rem 1.15rem;
		}

		.login-box h2 {
			font-size: 1.45rem;
		}

		.demo-button {
			font-size: 0.84rem;
		}
	}
</style>
