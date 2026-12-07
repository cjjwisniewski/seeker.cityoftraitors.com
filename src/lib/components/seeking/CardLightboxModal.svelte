<script>
	import { focusTrap } from '$lib/actions/focusTrap';

	export let enlargedCardImage = null;

	function close() {
		enlargedCardImage = null;
	}
</script>

{#if enlargedCardImage}
	<!-- svelte-ignore a11y-click-events-have-key-events -->
	<!-- svelte-ignore a11y-no-static-element-interactions -->
	<div class="overlay-backdrop" on:click={close}>
		<!-- svelte-ignore a11y-no-noninteractive-element-interactions a11y-click-events-have-key-events -->
		<div
			class="lightbox-dialog"
			role="dialog"
			aria-modal="true"
			aria-label="Enlarged card preview"
			tabindex="-1"
			use:focusTrap
			on:click|stopPropagation
		>
			<button
				type="button"
				class="lightbox-close-btn"
				aria-label="Close enlarged card preview"
				on:click={close}
			>
				<i class="fa-solid fa-xmark"></i>
			</button>
			<img src={enlargedCardImage} alt="Enlarged card" class="enlarged-card" />
		</div>
	</div>
{/if}

<style>
	.overlay-backdrop {
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background-color: rgba(0, 0, 0, 0.85);
		z-index: 1100;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.75rem;
		box-sizing: border-box;
		cursor: zoom-out;
		animation: fadeIn 0.3s ease;
	}

	.lightbox-dialog {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		outline: none;
	}

	.lightbox-close-btn {
		position: absolute;
		top: -0.75rem;
		right: -0.75rem;
		width: 34px;
		height: 34px;
		border-radius: 50%;
		border: 1px solid rgba(255, 255, 255, 0.25);
		background: rgba(15, 23, 42, 0.9);
		color: #ffffff;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		z-index: 1102;
		transition: background-color var(--transition-fast);
	}

	.lightbox-close-btn:hover {
		background: rgba(30, 41, 59, 1);
	}

	.enlarged-card {
		max-width: 90vw;
		max-height: 90vh;
		object-fit: contain;
		border-radius: 4.5% / 3.5%;
		box-shadow: 0 0 20px rgba(0, 0, 0, 0.5);
		z-index: 1101;
		cursor: default;
		animation: scaleIn 0.3s ease;
	}
</style>
