<script>
	import { onDestroy, onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { auth } from '$lib/stores/auth';
	import { browser } from '$app/environment';
	import { sanitizeInternalRedirect } from '$lib/utils/redirectUtils';

	let message = 'Processing login...';
	let error = null;
	let redirectTimer = null;

	onDestroy(() => {
		if (redirectTimer) {
			clearTimeout(redirectTimer);
			redirectTimer = null;
		}
	});

	onMount(async () => {
		if (!browser) return; // Should not run server-side, but safeguard

		const hashParams = new URLSearchParams(window.location.hash.substring(1));
		const token = hashParams.get('token');
		const state = hashParams.get('state'); // Original path user intended to visit
		const errorCode = hashParams.get('error'); // Check for potential errors passed from backend

		// Clear the hash from the URL for cleanliness and security.
		// Use native history.replaceState here because SvelteKit's replaceState()
		// throws "Cannot call replaceState(...) before router is initialized"
		// when called synchronously inside onMount on initial page load.
		window.history.replaceState(
			window.history.state,
			'',
			window.location.pathname + window.location.search
		);

		if (errorCode) {
			console.error('Callback received error code:', errorCode);
			const ALLOWED_ERROR_CODES = new Set([
				'server_required',
				'role_required',
				'callback_failed',
				'discord_api_error',
				'config_error',
				'no_code',
				'invalid_state',
				'access_denied',
				'invalid_token',
				'no_token',
				'invalid_callback',
				'service_unavailable',
				'banned'
			]);
			const safeCode = ALLOWED_ERROR_CODES.has(errorCode) ? errorCode : 'callback_failed';
			if (safeCode === 'access_denied') {
				message = 'Login cancelled or failed. Redirecting...';
				error = 'Access was denied. You might be missing required roles.';
			} else if (safeCode === 'service_unavailable') {
				message = 'Service temporarily unavailable. Redirecting...';
				error = 'Unable to verify account status right now. Please try again shortly.';
			} else if (safeCode === 'banned') {
				message = 'Account suspended. Redirecting...';
				error = 'Your account has been suspended.';
			} else {
				message = 'Login failed. Redirecting...';
				error = 'An error occurred during login. Please try again.';
			}
			// Redirect to login page after a delay, showing the error
			redirectTimer = setTimeout(() => {
				goto('/login?error=' + encodeURIComponent(safeCode), { replaceState: true });
			}, 3000); // Show error for 3 seconds
			return;
		}

		if (token) {
			console.log('Callback: Token found in hash, calling auth.handleCallback...');
			const result = await auth.handleCallback(token);

			if (result?.success) {
				message = 'Login successful. Redirecting...';
				const rawState = state || '/';
				const redirectTo = sanitizeInternalRedirect(rawState, window.location.origin);
				console.log('Callback: Redirecting to:', redirectTo);
				// Use replaceState: true if you don't want the callback page in history
				goto(redirectTo, { replaceState: true });
			} else {
				message = 'Login failed. Could not validate token. Redirecting...';
				error = result?.error || 'Failed to process token.';
				console.error('Callback: auth.handleCallback failed.', error);
				// Redirect to login page after a delay, showing the error
				redirectTimer = setTimeout(() => {
					goto('/login?error=' + encodeURIComponent(error), { replaceState: true });
				}, 3000); // Show error for 3 seconds
			}
		} else {
			message = 'No token found in callback. Redirecting to login...';
			error = 'Invalid callback parameters.';
			console.error('Callback: No token found in URL hash.');
			// Redirect immediately if no token
			goto('/login?error=invalid_callback', { replaceState: true });
		}
	});
</script>

<div class="callback-container">
	<h2>{message}</h2>
	{#if error}
		<p class="error-message">Error: {error}</p>
	{/if}
	<div class="loading-spinner callback-spinner"></div>
</div>

<style>
	.callback-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		min-height: 80vh;
		text-align: center;
	}
	.error-message {
		color: var(--color-error);
		margin-top: 1rem;
		padding: 0.65rem 1rem;
		border: 1px solid var(--color-error-border);
		border-radius: var(--radius-xs);
		background-color: var(--color-error-bg);
	}
	.callback-spinner {
		margin-top: 1rem;
	}
</style>
