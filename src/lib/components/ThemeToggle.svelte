<script>
	import theme from '$lib/stores/theme'; // Import the theme store
	import Icon from '$lib/components/Icon.svelte';

	// Define the available theme options
	const themes = [
		{ value: 'light', label: 'Light', icon: 'sun' },
		{ value: 'dark', label: 'Dark', icon: 'moon' },
		{ value: 'system', label: 'System', icon: 'monitor' }
	];
</script>

<div class="theme-toggle" role="radiogroup" aria-label="Color theme selector">
	{#each themes as { value, label, icon } (value)}
		<button
			type="button"
			class="theme-option"
			class:active={$theme === value}
			role="radio"
			aria-checked={$theme === value}
			on:click={() => ($theme = value)}
			aria-label="Set theme to {label}"
			title="Set theme to {label}"
		>
			<Icon name={icon} />
		</button>
	{/each}
</div>

<style>
	.theme-toggle {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.25rem; /* Small gap between buttons */
		background-color: var(--color-bg-secondary, #f0f0f0); /* Use theme variable */
		border-radius: var(--radius-sm);
		padding: 0.2rem;
		border: 1px solid var(--color-border, #ccc); /* Optional border */
	}

	.theme-option {
		flex: 1; /* Distribute space equally */
		padding: 0.35rem 0.5rem;
		border: 1px solid transparent;
		background: none;
		cursor: pointer;
		border-radius: var(--radius-xs);
		color: var(--color-text-muted);
		font-size: 0.8rem; /* Slightly smaller icon */
		text-align: center;
		transition:
			background-color 0.2s ease,
			border-color 0.2s ease,
			color 0.2s ease;
		display: flex;
		justify-content: center;
		align-items: center;
	}

	.theme-option :global(.cot-icon) {
		width: 1em;
		height: 1em;
	}

	.theme-option:hover:not(.active) {
		background-color: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.theme-option.active {
		background-color: var(--color-bg-elevated);
		color: var(--color-text-primary);
		border-color: var(--color-border-hover);
		box-shadow: var(--shadow-sm);
	}
</style>
