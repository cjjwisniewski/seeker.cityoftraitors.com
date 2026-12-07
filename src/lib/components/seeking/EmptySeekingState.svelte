<script>
	import { createEventDispatcher } from 'svelte';

	const dispatch = createEventDispatcher();

	const handleOpenImport = () => {
		dispatch('openImport');
	};
</script>

<div class="empty-seeking-container">
	<h2 class="empty-title">Your seeking list is empty</h2>
	<p class="empty-subtitle">
		Add cards by exact printing, finish, and language to track availability and receive Discord DM
		alerts when stock appears below your price cap.
	</p>

	<div class="empty-actions">
		<button type="button" class="empty-btn primary" on:click={handleOpenImport}>
			<i class="fa-solid fa-file-import" aria-hidden="true"></i>
			<span>Import Decklist</span>
		</button>
		<a href="/" class="empty-btn secondary">
			<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
			<span>Search Cards</span>
		</a>
	</div>

	<p class="empty-footnote">
		Configure enabled storefronts, condition floors, and Discord alert preferences in
		<a href="/account">Account Settings</a>.
	</p>
</div>

<style>
	.empty-seeking-container {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: 2.25rem 1.75rem;
		max-width: 600px;
		margin: 2rem auto 3rem;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-top: 2px solid var(--color-primary);
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-sm);
		text-align: center;
	}

	.empty-title {
		font-size: 1.35rem;
		font-weight: 700;
		color: var(--color-text-primary);
		margin: 0 0 0.5rem;
		letter-spacing: -0.02em;
	}

	.empty-subtitle {
		font-size: 0.9rem;
		color: var(--color-text-secondary);
		max-width: 480px;
		line-height: 1.55;
		margin: 0 0 1.5rem;
	}

	.empty-actions {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.65rem;
		flex-wrap: wrap;
		width: 100%;
		margin-bottom: 1.25rem;
	}

	.empty-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.45rem;
		height: 38px;
		padding: 0 1.1rem;
		border-radius: var(--radius-sm);
		font-size: 0.86rem;
		font-weight: 600;
		text-decoration: none;
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.empty-btn.primary {
		background: var(--color-primary);
		border: 1px solid var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.empty-btn.primary:hover {
		background: var(--color-primary-dark);
		border-color: var(--color-primary-dark);
	}

	.empty-btn.secondary {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
	}

	.empty-btn.secondary:hover {
		background: var(--color-bg-hover);
		border-color: var(--color-border-hover);
	}

	.empty-footnote {
		margin: 0;
		font-size: 0.8rem;
		color: var(--color-text-muted);
		line-height: 1.45;
	}

	.empty-footnote a {
		color: var(--color-primary);
		text-decoration: none;
		font-weight: 500;
	}

	.empty-footnote a:hover {
		text-decoration: underline;
	}

	@media (max-width: 640px) {
		.empty-seeking-container {
			padding: 1.75rem 1.15rem;
			margin: 1rem auto 2rem;
		}

		.empty-btn {
			width: 100%;
			min-height: 40px;
		}
	}
</style>
