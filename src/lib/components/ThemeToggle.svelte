<script>
	import theme from '$lib/stores/theme';
	import Icon from '$lib/components/Icon.svelte';

	export let compactMobile = false;

	const themes = [
		{ value: 'light', label: 'Light', icon: 'sun' },
		{ value: 'dark', label: 'Dark', icon: 'moon' },
		{ value: 'system', label: 'System', icon: 'monitor' }
	];

	function cycleTheme() {
		const order = ['light', 'dark', 'system'];
		const nextIndex = (order.indexOf($theme) + 1) % order.length;
		$theme = order[nextIndex];
	}

	$: activeIcon = $theme === 'light' ? 'sun' : $theme === 'dark' ? 'moon' : 'monitor';
</script>

<div
	class="theme-toggle"
	class:compact-mobile={compactMobile}
	role="radiogroup"
	aria-label="Color theme selector"
>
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

{#if compactMobile}
	<button
		type="button"
		class="theme-cycle"
		on:click={cycleTheme}
		aria-label="Color theme: {$theme}. Switch theme"
		title="Theme: {$theme} (click to switch)"
	>
		<Icon name={activeIcon} />
	</button>
{/if}

<style>
	.theme-toggle {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.25rem;
		height: 34px;
		background-color: var(--color-bg-secondary);
		border-radius: var(--radius-sm);
		padding: 0.2rem;
		border: 1px solid var(--color-border);
	}

	.theme-option {
		flex: 1;
		height: 100%;
		padding: 0 0.5rem;
		border: 1px solid transparent;
		background: none;
		cursor: pointer;
		border-radius: var(--radius-xs);
		color: var(--color-text-muted);
		font-size: 0.8rem;
		text-align: center;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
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

	.theme-cycle {
		display: none;
		align-items: center;
		justify-content: center;
		width: 34px;
		height: 34px;
		padding: 0;
		background-color: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		color: var(--color-text-muted);
		font-size: 0.85rem;
		cursor: pointer;
		flex-shrink: 0;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
	}

	.theme-cycle:hover {
		background-color: var(--color-bg-hover);
		color: var(--color-text-primary);
		border-color: var(--color-border-hover);
	}

	@media (max-width: 640px) {
		.theme-toggle.compact-mobile {
			display: none;
		}

		.theme-cycle {
			display: inline-flex;
		}
	}
</style>
