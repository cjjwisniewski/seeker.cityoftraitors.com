<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import type { IconName } from '$lib/components/Icon.svelte';

	export let icon: IconName | null = null;
	export let title = '';
	export let subtitle = '';
</script>

<div class="empty-state">
	{#if icon}
		<Icon name={icon} />
	{/if}
	{#if title}
		<p class="empty-title">{title}</p>
	{/if}
	{#if subtitle}
		<p class="empty-sub">{subtitle}</p>
	{/if}
	<slot />
</div>

<style>
	.empty-state {
		text-align: center;
		padding: 2rem 1rem;
		background: var(--color-bg-secondary);
		border-radius: var(--radius-md);
		border: 1px dashed var(--color-border);
		color: var(--color-text-secondary);
	}

	.empty-state :global(.cot-icon) {
		font-size: 1.5rem;
		margin-bottom: 0.45rem;
		opacity: 0.65;
	}

	.empty-title {
		margin: 0 0 0.35rem 0;
		font-size: 0.95rem;
		font-weight: 600;
		color: var(--color-text-primary);
	}

	.empty-sub {
		margin: 0;
		font-size: 0.84rem;
		color: var(--color-text-secondary);
		line-height: 1.45;
	}
</style>
