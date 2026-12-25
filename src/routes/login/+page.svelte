<script>
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/stores';
	import { auth } from '$lib/stores/auth'; // Import the auth store
	import Logo from '$lib/components/Logo.svelte'; // Import Logo component
	import Icon from '$lib/components/Icon.svelte';

	const DISCORD_INVITE_URL = 'https://discord.gg/a5Kyrfekxd';
	let errorCode = '';
	let errorMessage = '';

	onMount(() => {
		// Error handling: strictly map error codes from an allowlist (never render arbitrary ?message= query text)
		const error = $page.url.searchParams.get('error');
		errorCode = error || '';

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
				case 'service_unavailable':
					errorMessage =
						'Authentication service is temporarily unavailable. Please try again shortly.';
					break;
				case 'banned':
					errorMessage = 'Your account has been suspended.';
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
		<h1>Sign in to Seeker</h1>
		<p class="subtitle">
			Monitor 9 US, EU, JP, HK &amp; TW storefronts—including Cardmarket EU—with Discord DM alerts.
		</p>

		<div class="prereq-note">
			<p class="prereq-heading">
				<Icon name="shield" />
				<span>Discord Server &amp; Role Required</span>
			</p>
			<p class="prereq-body">
				Sign-in requires membership in the
				<a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer"
					>City of Traitors Discord</a
				>
				with the <strong>Seeker</strong> role. The invite link is temporary—select a role after joining
				so your membership sticks permanently.
			</p>
		</div>

		{#if errorMessage}
			<div class="error" role="alert">
				<div>{errorMessage}</div>
				{#if errorCode === 'server_required' || errorCode === 'role_required'}
					<a href={DISCORD_INVITE_URL} target="_blank" rel="noopener noreferrer" class="join-btn">
						<Icon name="discord" />
						<span>Join City of Traitors Discord</span>
					</a>
				{/if}
			</div>
		{/if}

		<button on:click={() => auth.login()} class="login-button">
			<Icon name="discord" />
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
			<Icon name="flask" />
			Open Demo
		</button>
		<p class="demo-hint">
			Explore a sample watchlist, test Scryfall import, and preview Discord alerts locally.
		</p>
		<a href="/" class="back-link">&larr; Back to Seeker</a>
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
	}

	.login-logo {
		margin-bottom: 1.25rem;
		color: var(--color-primary);
		display: flex;
		justify-content: center;
	}

	.login-box h1 {
		margin: 0;
		font-size: 1.55rem;
		font-weight: 700;
		letter-spacing: -0.025em;
		color: var(--color-text-primary);
	}

	.subtitle {
		color: var(--color-text-secondary);
		font-size: 0.9rem;
		line-height: 1.45;
		margin: 0.4rem 0 1.15rem;
	}

	.prereq-note {
		text-align: left;
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0.75rem 0.85rem;
		margin: 0 0 1.15rem;
	}

	.prereq-heading {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin: 0 0 0.3rem;
		font-family: var(--font-mono);
		font-size: 0.7rem;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.05em;
		color: var(--color-primary);
	}

	.prereq-body {
		margin: 0;
		font-size: 0.8rem;
		line-height: 1.5;
		color: var(--color-text-secondary);
	}

	.prereq-body strong {
		color: var(--color-text-primary);
		font-weight: 600;
	}

	.prereq-body a {
		color: var(--color-primary);
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 2px;
	}

	.login-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.65rem;
		height: 42px;
		padding: 0 1.4rem;
		background-color: var(--color-discord);
		color: var(--color-text-on-discord);
		text-decoration: none;
		border-radius: var(--radius-sm);
		font-weight: 600;
		font-size: 0.92rem;
		transition: background-color var(--transition-fast);
		width: 100%;
		border: 1px solid var(--color-discord-hover);
		cursor: pointer;
	}

	.login-button:hover {
		background-color: var(--color-discord-hover);
	}

	.login-button :global(.cot-icon) {
		font-size: 1.15rem;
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
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.65rem;
	}

	.join-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45rem;
		padding: 0.45rem 0.85rem;
		border-radius: var(--radius-xs);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-error-border);
		color: var(--color-text-primary);
		font-size: 0.8rem;
		font-weight: 600;
		text-decoration: none;
	}

	.join-btn:hover {
		background: var(--color-bg-hover);
		text-decoration: none;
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

	.back-link {
		display: inline-block;
		margin-top: 1rem;
		font-size: 0.8rem;
		font-weight: 500;
		color: var(--color-text-secondary);
		text-decoration: none;
	}

	.back-link:hover {
		color: var(--color-primary);
		text-decoration: underline;
	}

	@media (max-width: 480px) {
		.login-container {
			padding: 1rem;
		}

		.login-box {
			padding: 1.5rem 1.15rem;
		}

		.demo-button {
			font-size: 0.84rem;
		}
	}
</style>
