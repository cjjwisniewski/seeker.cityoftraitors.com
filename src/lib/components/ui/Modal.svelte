<script lang="ts" context="module">
	let modalIdCounter = 0;
</script>

<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { focusTrap } from '$lib/actions/focusTrap';
	import Icon from '$lib/components/Icon.svelte';

	const titleId = `ui-modal-title-${++modalIdCounter}`;

	export let open = false;
	export let title = '';
	export let ariaLabel = '';
	export let maxWidth = '480px';
	export let closeOnBackdrop = true;
	export let closeOnEscape = true;
	export let showCloseButton = true;
	export let closeDisabled = false;
	export let zIndex = 1100;
	export let centered = false;
	export let onClose: (() => void) | undefined = undefined;

	const dispatch = createEventDispatcher<{ close: void }>();

	function requestClose() {
		if (closeDisabled) return;
		onClose?.();
		dispatch('close');
	}

	function handleKeydown(event: KeyboardEvent) {
		if (open && closeOnEscape && event.key === 'Escape') {
			event.stopImmediatePropagation();
			requestClose();
		}
	}

	function handleBackdropClick() {
		if (closeOnBackdrop) {
			requestClose();
		}
	}
</script>

<svelte:window on:keydown={handleKeydown} />

{#if open}
	<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
	<div class="ui-modal-backdrop" style="--modal-z: {zIndex};" on:click={handleBackdropClick}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
		<div
			class="ui-modal-box"
			class:ui-modal-centered={centered}
			style="--modal-max-width: {maxWidth};"
			use:focusTrap
			role="dialog"
			aria-modal="true"
			aria-label={ariaLabel || undefined}
			aria-labelledby={!ariaLabel && title ? titleId : undefined}
			tabindex="-1"
			on:click|stopPropagation
		>
			{#if title || $$slots.header || showCloseButton}
				<div class="ui-modal-header" class:no-border={!title && !$$slots.header}>
					<div class="ui-modal-header-main">
						{#if $$slots.header}
							<slot name="header" />
						{:else if title}
							<h2 id={titleId}>{title}</h2>
						{/if}
					</div>
					{#if showCloseButton}
						<button
							type="button"
							class="ui-modal-close"
							aria-label="Close modal"
							disabled={closeDisabled}
							on:click={requestClose}
						>
							<Icon name="x" />
						</button>
					{/if}
				</div>
			{/if}

			<div class="ui-modal-body">
				<slot />
			</div>

			{#if $$slots.footer}
				<div class="ui-modal-footer">
					<slot name="footer" />
				</div>
			{/if}
		</div>
	</div>
{/if}

<style>
	.ui-modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: var(--modal-z, 1100);
		background: var(--color-backdrop);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.75rem;
		box-sizing: border-box;
		animation: fadeIn 0.2s ease;
	}

	.ui-modal-box {
		position: relative;
		width: 100%;
		max-width: var(--modal-max-width, 480px);
		max-height: calc(100dvh - 1.5rem);
		overflow-y: auto;
		box-sizing: border-box;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 1.2rem 1.25rem;
		box-shadow: var(--shadow-lg);
		animation: scaleIn 0.2s ease-out;
		display: flex;
		flex-direction: column;
		text-align: left;
	}

	.ui-modal-box.ui-modal-centered {
		text-align: center;
		align-items: center;
		padding: 1.75rem 1.5rem;
	}

	.ui-modal-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		padding-bottom: 0.75rem;
		margin-bottom: 1rem;
		border-bottom: 1px solid var(--color-border);
		width: 100%;
	}

	.ui-modal-header.no-border {
		border-bottom: none;
		padding-bottom: 0;
		margin-bottom: 0.25rem;
	}

	.ui-modal-header-main {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
		flex: 1;
	}

	.ui-modal-header-main h2 {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
		color: var(--color-text-primary);
		letter-spacing: -0.01em;
	}

	.ui-modal-close {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		flex-shrink: 0;
		background: none;
		border: none;
		border-radius: var(--radius-sm);
		color: var(--color-text-muted);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			color var(--transition-fast);
	}

	.ui-modal-close:hover:not(:disabled) {
		background: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.ui-modal-close:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}

	.ui-modal-body {
		display: flex;
		flex-direction: column;
		width: 100%;
	}

	.ui-modal-centered .ui-modal-body {
		align-items: center;
	}

	.ui-modal-footer {
		display: flex;
		justify-content: flex-end;
		align-items: center;
		gap: 0.6rem;
		margin-top: 1.1rem;
		padding-top: 0.85rem;
		border-top: 1px solid var(--color-border);
		width: 100%;
	}

	@media (max-width: 580px) {
		.ui-modal-box {
			padding: 1rem;
		}

		.ui-modal-footer {
			margin-top: 1rem;
		}

		.ui-modal-footer :global(.btn) {
			flex: 1;
			min-height: 40px;
		}
	}
</style>
