<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';

	export let variant: 'account' | 'seeking' = 'account';
	export let message =
		'Your account has been suspended by an administrator. Automated stock checks, Discord alerts, and adding cards to your seeking list are currently disabled.';
</script>

<div class="suspended-banner variant-{variant}" role="alert">
	<div class="suspended-icon">
		<Icon name="alert-triangle" />
	</div>
	<div class="suspended-body">
		<strong>Account Suspended</strong>
		<p>{message}</p>
	</div>
</div>

<style>
	.suspended-banner {
		display: flex;
		align-items: center;
		gap: 0.85rem;
		background: var(--color-error-bg);
		border: 1px solid var(--color-error-border);
		border-radius: var(--radius-md);
		color: var(--color-text-primary);
		box-sizing: border-box;
	}

	.suspended-banner.variant-account {
		align-items: flex-start;
		gap: 1rem;
		padding: 1.25rem 1.5rem;
		margin-bottom: 2rem;
	}

	.suspended-banner.variant-seeking {
		margin: 1.25rem auto 0.5rem auto;
		width: calc(100% - 2rem);
		max-width: calc(1540px - 2rem);
		padding: 0.85rem 1.25rem;
	}

	.suspended-icon {
		color: var(--color-error);
		font-size: 1.35rem;
		flex-shrink: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.suspended-banner.variant-account .suspended-icon {
		font-size: 1.4rem;
		margin-top: 0.1rem;
	}

	.suspended-body {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		font-size: 0.875rem;
	}

	.suspended-body strong {
		color: var(--color-error);
		font-size: 0.95rem;
	}

	.suspended-banner.variant-account .suspended-body strong {
		font-size: 1.05rem;
	}

	.suspended-body p {
		margin: 0;
		color: var(--color-text-secondary);
		line-height: 1.5;
	}

	@media (max-width: 768px) {
		.suspended-banner.variant-seeking {
			width: calc(100% - 1.5rem);
			max-width: none;
		}
	}
</style>
