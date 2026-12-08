<script>
	import { focusTrap } from '$lib/actions/focusTrap';
	import Icon from '$lib/components/Icon.svelte';

	export let show = false;
	export let onCancel = () => {};
	export let onConfirm = () => {};
</script>

{#if show}
	<!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
	<div class="modal-overlay" on:click={onCancel}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
		<div
			class="modal"
			use:focusTrap
			on:click|stopPropagation
			role="dialog"
			aria-modal="true"
			aria-labelledby="dialog-title"
			tabindex="-1"
		>
			<div class="modal-icon-badge danger">
				<Icon name="alert-triangle" />
			</div>
			<h3 id="dialog-title">Confirm Account Deletion</h3>
			<p>Are you sure you want to delete your account? This action cannot be undone.</p>
			<p class="modal-subtext">
				All your seeking list cards and settings within Seeker will be permanently deleted.
			</p>

			<div class="modal-buttons">
				<button type="button" class="cancel-btn" on:click={onCancel}>Cancel</button>
				<button type="button" class="confirm-btn" on:click={onConfirm}>
					<Icon name="trash" />
					<span>Yes, Delete Account</span>
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.modal-overlay {
		position: fixed;
		z-index: 2000;
		inset: 0;
		background: var(--color-backdrop);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 1rem;
		animation: fadeIn 0.2s ease-out;
	}

	.modal {
		background: var(--color-bg-elevated);
		padding: 2rem;
		border-radius: var(--radius-md);
		box-shadow: var(--shadow-lg);
		max-width: 480px;
		width: 100%;
		border: 1px solid var(--color-border);
		animation: scaleIn 0.2s ease-out;
		text-align: center;
		display: flex;
		flex-direction: column;
		align-items: center;
	}

	.modal-icon-badge {
		font-size: 1.5rem;
		margin-bottom: 0.75rem;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.modal-icon-badge.danger {
		color: var(--color-error);
	}

	.modal h3 {
		margin: 0 0 0.5rem 0;
		color: var(--color-text-primary);
		font-size: 1.2rem;
		font-weight: 700;
	}

	.modal p {
		margin: 0.25rem 0;
		color: var(--color-text-secondary);
		line-height: 1.5;
		font-size: 0.92rem;
	}

	.modal p.modal-subtext {
		font-size: 0.84rem;
		color: var(--color-text-muted);
		margin-top: 0.5rem;
	}

	.modal-buttons {
		display: flex;
		gap: 0.75rem;
		margin-top: 1.75rem;
		width: 100%;
		justify-content: flex-end;
	}

	.cancel-btn {
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		border: 1px solid var(--color-border);
		padding: 0.65rem 1.25rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast);
		font-weight: 600;
		font-size: 0.9rem;
		flex: 1;
	}

	.cancel-btn:hover {
		background-color: var(--color-bg-hover);
		border-color: var(--color-border-hover);
	}

	.confirm-btn {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		background: var(--color-error-bg);
		color: var(--color-error);
		border: 1px solid var(--color-error-border);
		padding: 0.65rem 1.25rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
		font-weight: 600;
		font-size: 0.9rem;
		flex: 1;
	}

	.confirm-btn:hover {
		background: var(--color-error);
		border-color: var(--color-error);
		color: var(--color-text-on-error);
	}
</style>
