<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';

	export let type: 'success' | 'warning' | 'error' = 'success';
	export let message = '';
	export let onDismiss: (() => void) | undefined = undefined;
</script>

{#if message}
	<div class="seeker-toast {type}" role="status">
		<Icon
			name={type === 'success' ? 'check-circle' : type === 'warning' ? 'clock' : 'alert-circle'}
			class="toast-status-icon"
		/>
		<span>{message}</span>
		<slot name="actions" />
		{#if onDismiss}
			<button
				type="button"
				class="toast-dismiss-btn"
				aria-label="Dismiss notification"
				on:click={onDismiss}
			>
				<Icon name="x" />
			</button>
		{/if}
	</div>
{/if}

<style>
	.seeker-toast {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: calc(100% - 2rem);
		max-width: calc(1540px - 2rem);
		box-sizing: border-box;
		margin: 0 auto 0.85rem auto;
		padding: 0.65rem 1rem;
		border-radius: var(--radius-md);
		font-size: 0.86rem;
		font-weight: 500;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		box-shadow: var(--shadow-md);
	}

	.seeker-toast.success {
		border-color: var(--color-success-border);
		background: var(--color-success-bg);
		color: var(--color-text-primary);
	}

	.seeker-toast.success :global(.toast-status-icon) {
		color: var(--color-success);
	}

	.seeker-toast.warning {
		border-color: var(--color-warning-border);
		background: var(--color-warning-bg);
		color: var(--color-text-primary);
	}

	.seeker-toast.warning :global(.toast-status-icon) {
		color: var(--color-warning);
	}

	.seeker-toast.error {
		border-color: var(--color-error-border);
		background: var(--color-error-bg);
		color: var(--color-text-primary);
	}

	.seeker-toast.error :global(.toast-status-icon) {
		color: var(--color-error);
	}

	.toast-dismiss-btn {
		margin-left: auto;
		background: transparent;
		border: none;
		color: var(--color-text-secondary);
		cursor: pointer;
		padding: 0.2rem 0.35rem;
		border-radius: var(--radius-xs);
	}

	.toast-dismiss-btn:hover {
		color: var(--color-text-primary);
	}

	@media (max-width: 768px) {
		.seeker-toast {
			width: calc(100% - 1.5rem);
			max-width: none;
		}
	}
</style>
