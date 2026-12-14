<script>
	import Icon from '$lib/components/Icon.svelte';
	import Modal from '$lib/components/ui/Modal.svelte';

	export let show = false;
	export let onCancel = () => {};
	export let onConfirm = () => {};
</script>

<Modal
	open={show}
	ariaLabel="Confirm Account Deletion"
	maxWidth="480px"
	zIndex={2000}
	showCloseButton={false}
	centered={true}
	onClose={onCancel}
>
	<div class="modal-icon-badge danger">
		<Icon name="alert-triangle" />
	</div>
	<h3>Confirm Account Deletion</h3>
	<p>Are you sure you want to delete your account? This action cannot be undone.</p>
	<p class="modal-subtext">
		All your seeking list cards and settings within Seeker will be permanently deleted.
	</p>

	<div class="modal-buttons">
		<button type="button" class="btn btn-secondary" on:click={onCancel}>Cancel</button>
		<button type="button" class="btn btn-danger" on:click={onConfirm}>
			<Icon name="trash" />
			<span>Yes, Delete Account</span>
		</button>
	</div>
</Modal>

<style>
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

	h3 {
		margin: 0 0 0.5rem 0;
		color: var(--color-text-primary);
		font-size: 1.2rem;
		font-weight: 700;
	}

	p {
		margin: 0.25rem 0;
		color: var(--color-text-secondary);
		line-height: 1.5;
		font-size: 0.92rem;
	}

	p.modal-subtext {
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

	.modal-buttons .btn {
		flex: 1;
		padding: 0.65rem 1.25rem;
		font-size: 0.9rem;
	}
</style>
