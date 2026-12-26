<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';

	export let show = false;
	export let offsetBottom = false;
	export let label = 'Scroll to top';

	function scrollToTop() {
		window.scrollTo({ top: 0, behavior: 'smooth' });
	}
</script>

{#if show}
	<button
		type="button"
		class="scroll-top-btn"
		class:has-offset={offsetBottom}
		on:click={scrollToTop}
		title={label}
		aria-label={label}
	>
		<Icon name="arrow-up" />
	</button>
{/if}

<style>
	.scroll-top-btn {
		position: fixed;
		bottom: 1.5rem;
		right: 1.5rem;
		width: 42px;
		height: 42px;
		border-radius: var(--radius-md);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		color: var(--color-text-primary);
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1rem;
		box-shadow: var(--shadow-md);
		cursor: pointer;
		z-index: 850;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast),
			opacity var(--transition-fast),
			box-shadow var(--transition-fast);
		opacity: 0.9;
	}

	.scroll-top-btn:hover {
		opacity: 1;
		border-color: var(--color-primary);
		color: var(--color-primary);
		box-shadow: var(--shadow-lg);
	}

	.scroll-top-btn.has-offset {
		bottom: 5.5rem;
	}

	@media (max-width: 768px) {
		.scroll-top-btn {
			bottom: calc(72px + env(safe-area-inset-bottom));
			right: 1rem;
		}
		.scroll-top-btn.has-offset {
			display: none;
		}
	}
</style>
