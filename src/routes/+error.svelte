<script>
	import { page } from '$app/stores';
</script>

<svelte:head>
	<title>{$page.status} - Seeker</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<section class="error-shell" aria-labelledby="error-heading">
	<div class="error-card">
		<span class="status-code">{$page.status}</span>
		<h1 id="error-heading">
			{$page.status === 404 ? 'Out of Stock' : 'Search Interrupted'}
		</h1>
		<p class="flavor">
			{$page.status === 404
				? 'Nothing turned up in this corner of the binder.'
				: 'An unexpected error occurred while loading this page.'}
		</p>
		{#if $page.error?.message && $page.status !== 404}
			<p class="detail">{$page.error.message}</p>
		{/if}
		<div class="actions">
			<a href="/" class="btn-primary">Return to Search</a>
			<a href="/demo" class="btn-secondary">Open Demo</a>
		</div>
	</div>
</section>

<style>
	.error-shell {
		max-width: 640px;
		margin: 3.5rem auto;
		padding: 0 1.25rem;
	}

	.error-card {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 2.75rem 2rem;
		text-align: center;
		box-shadow: var(--shadow-sm);
	}

	.status-code {
		display: inline-block;
		font-family: var(--font-mono);
		font-size: 0.85rem;
		font-weight: 600;
		letter-spacing: 0.06em;
		color: var(--color-etherium);
		background: var(--color-etherium-bg);
		border: 1px solid var(--color-etherium-border);
		border-radius: var(--radius-xs);
		padding: 0.2rem 0.6rem;
		margin-bottom: 1rem;
	}

	h1 {
		margin: 0 0 0.65rem;
		font-size: 1.75rem;
		color: var(--color-text-primary);
	}

	.flavor {
		margin: 0 auto 1.5rem;
		max-width: 42ch;
		color: var(--color-text-secondary);
		font-size: 0.96rem;
		line-height: 1.55;
	}

	.detail {
		margin: -0.75rem auto 1.5rem;
		font-family: var(--font-mono);
		font-size: 0.8rem;
		color: var(--color-text-muted);
	}

	.actions {
		display: flex;
		justify-content: center;
		flex-wrap: wrap;
		gap: 0.75rem;
	}

	.btn-primary,
	.btn-secondary {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		padding: 0.55rem 1.15rem;
		border-radius: var(--radius-sm);
		font-size: 0.88rem;
		font-weight: 600;
		text-decoration: none;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
	}

	.btn-primary {
		background: var(--color-primary);
		color: var(--color-text-on-primary);
		border: 1px solid var(--color-primary);
	}

	.btn-primary:hover {
		background: var(--color-primary-dark);
		border-color: var(--color-primary-dark);
	}

	.btn-secondary {
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		border: 1px solid var(--color-border);
	}

	.btn-secondary:hover {
		background: var(--color-bg-hover);
		border-color: var(--color-border-hover);
	}
</style>
