<script>
	import { browser } from '$app/environment';
	import Icon from '$lib/components/Icon.svelte';

	export let message = '';
	export let type = 'info'; // info, warning, error
	export let enabled = false;
	export let updatedAt = '';

	let dismissed = false;

	$: dismissKey = `${type}:${updatedAt || ''}:${message}`;

	// Reset dismissal if the message, type, or version changes
	$: if (message && browser) {
		let savedDismissed = null;
		try {
			savedDismissed = localStorage.getItem('banner_dismissed_message');
		} catch {
			/* ignore storage access errors */
		}
		dismissed = savedDismissed === dismissKey;
	}

	function dismiss() {
		dismissed = true;
		if (browser) {
			try {
				localStorage.setItem('banner_dismissed_message', dismissKey);
			} catch {
				/* ignore storage access errors */
			}
		}
	}
</script>

{#if enabled && message && !dismissed}
	<div class="banner banner-{type}" role="alert">
		<div class="banner-content">
			<div class="banner-message">
				{#if type === 'warning'}
					<Icon name="alert-triangle" />
				{:else if type === 'error'}
					<Icon name="alert-circle" />
				{:else}
					<Icon name="info" />
				{/if}
				<span>{message}</span>
			</div>
			<button type="button" class="dismiss-btn" on:click={dismiss} aria-label="Dismiss banner">
				<Icon name="x" />
			</button>
		</div>
	</div>
{/if}

<style>
	.banner {
		position: relative;
		width: 100%;
		padding: 0.75rem 1rem;
		z-index: 1001;
		display: flex;
		justify-content: center;
		align-items: center;
		transition:
			background-color var(--transition-normal),
			border-color var(--transition-normal),
			color var(--transition-normal),
			opacity var(--transition-normal),
			box-shadow var(--transition-normal);
		box-shadow: var(--shadow-sm);
		border-bottom: 1px solid var(--color-border);
	}

	.banner-content {
		width: 100%;
		max-width: 1540px;
		display: flex;
		justify-content: center;
		align-items: center;
		position: relative;
		padding: 0 2rem;
	}

	.banner-message {
		font-weight: 600;
		font-size: 0.9rem;
		text-align: center;
		display: flex;
		align-items: center;
		gap: 0.75rem;
		line-height: 1.4;
	}

	.banner-message :global(.cot-icon) {
		font-size: 1.1rem;
		flex-shrink: 0;
	}

	.dismiss-btn {
		position: absolute;
		right: 0;
		background: none;
		border: none;
		cursor: pointer;
		padding: 0.5rem;
		display: flex;
		align-items: center;
		justify-content: center;
		color: currentColor;
		opacity: 0.7;
		transition: opacity var(--transition-fast);
	}

	.dismiss-btn:hover {
		opacity: 1;
	}

	/* Banner Types: opaque tinted surface over elevated bg so page pattern never bleeds through */
	.banner-info {
		background:
			linear-gradient(0deg, var(--color-primary-alpha), var(--color-primary-alpha)),
			var(--color-bg-elevated);
		color: var(--color-primary);
		border-bottom-color: var(--color-primary-border);
	}

	.banner-warning {
		background:
			linear-gradient(0deg, var(--color-warning-bg), var(--color-warning-bg)),
			var(--color-bg-elevated);
		color: var(--color-warning);
		border-bottom-color: var(--color-warning-border);
	}

	.banner-error {
		background:
			linear-gradient(0deg, var(--color-error-bg), var(--color-error-bg)), var(--color-bg-elevated);
		color: var(--color-error);
		border-bottom-color: var(--color-error-border);
	}

	@media (max-width: 768px) {
		.banner-content {
			padding: 0 1.5rem;
		}
		.banner-message {
			font-size: 0.85rem;
		}
	}
</style>
