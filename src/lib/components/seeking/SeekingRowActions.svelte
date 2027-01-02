<script>
	import { createEventDispatcher } from 'svelte';
	import { formatExactTimestamp, formatCooldownRemaining } from '$lib/utils/seekingUtils.js';
	import { handleMenuKeydown } from '$lib/utils/menuKeyboard';
	import Icon from '$lib/components/Icon.svelte';

	const dispatch = createEventDispatcher();

	export let card;
	export let isMenuOpen = false;
	export let isDropUp = false;
	export let isSelected = false;
	export let canManualCheckStock = false;
	export let isCheckingCard = false;
	export let cooldownSec = 0;
	export let isAuthenticated = true;
</script>

<td data-label="Actions" class="actions-column col-actions">
	<div class="kebab-menu-container">
		<button
			type="button"
			class="kebab-button"
			aria-label="Actions menu"
			aria-haspopup="menu"
			aria-expanded={isMenuOpen}
			on:click={(e) => {
				e.stopPropagation();
				dispatch('toggleMenu', e);
			}}
		>
			<Icon name="more-vertical" />
		</button>
		{#if isMenuOpen}
			<div
				class="kebab-dropdown"
				class:drop-up={isDropUp}
				role="menu"
				tabindex="-1"
				on:click|stopPropagation
				on:keydown={(e) => {
					e.stopPropagation();
					handleMenuKeydown(e);
				}}
			>
				<button
					type="button"
					class="dropdown-item"
					role="menuitem"
					on:click={() => {
						dispatch('toggleSelect');
						dispatch('closeMenu');
					}}
				>
					<Icon name={isSelected ? 'check-square' : 'check-double'} />
					{isSelected ? 'Deselect' : 'Select'}
				</button>
				{#if canManualCheckStock}
					<button
						type="button"
						class="dropdown-item"
						role="menuitem"
						disabled={isCheckingCard || cooldownSec > 0}
						title={cooldownSec > 0
							? `Checked recently (${formatExactTimestamp(card?.last_manual_check)}). Available again in ${formatCooldownRemaining(cooldownSec)}.`
							: 'Queue an on-demand stock check across enabled marketplaces'}
						on:click={() => {
							dispatch('manualStockCheck');
							dispatch('closeMenu');
						}}
					>
						{#if isCheckingCard}
							<Icon name="refresh" spin /> Checking...
						{:else if cooldownSec > 0}
							<Icon name="clock" /> Checked ({formatCooldownRemaining(cooldownSec)})
						{:else}
							<Icon name="refresh" /> Check Stock Now
						{/if}
					</button>
				{/if}
				<button
					type="button"
					class="dropdown-item"
					role="menuitem"
					on:click={() => {
						dispatch('copyLine');
						dispatch('closeMenu');
					}}
				>
					<Icon name="copy" /> Copy Line
				</button>
				<button
					type="button"
					class="dropdown-item"
					role="menuitem"
					on:click={() => {
						dispatch('openHistory');
						dispatch('closeMenu');
					}}
				>
					<Icon name="line-chart" /> Price History
				</button>
				<button
					type="button"
					class="dropdown-item"
					role="menuitem"
					on:click={() => {
						dispatch('openSettings');
						dispatch('closeMenu');
					}}
				>
					<Icon name="edit" /> Edit Card
				</button>
				<button
					type="button"
					class="dropdown-item text-error"
					role="menuitem"
					on:click={() => {
						dispatch('deleteCard');
						dispatch('closeMenu');
					}}
					disabled={!isAuthenticated}
				>
					<Icon name="trash" /> Delete
				</button>
			</div>
		{/if}
	</div>
</td>

<style>
	@media (min-width: 769px) {
		.actions-column {
			width: 48px;
			min-width: 48px;
			max-width: 48px;
			text-align: center;
			vertical-align: middle;
		}
	}

	.kebab-menu-container {
		position: relative;
		display: inline-block;
	}

	.kebab-button {
		background: none;
		border: none;
		color: var(--color-text-muted);
		cursor: pointer;
		padding: 0.45rem;
		border-radius: var(--radius-xs);
		transition:
			background-color var(--transition-fast),
			color var(--transition-fast);
		text-align: center;
		width: 30px;
		height: 30px;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.kebab-button:hover {
		background-color: var(--color-bg-hover);
		color: var(--color-text-primary);
	}

	.kebab-dropdown {
		position: absolute;
		right: 0;
		top: 100%;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		box-shadow: var(--shadow-lg);
		min-width: 150px;
		z-index: 50;
		display: flex;
		flex-direction: column;
		padding: 0.35rem;
		margin-top: 0.25rem;
		animation: fadeIn 0.14s ease-out;
	}

	.kebab-dropdown.drop-up {
		top: auto;
		bottom: 100%;
		margin-top: 0;
		margin-bottom: 0.25rem;
	}

	.dropdown-item {
		background: none;
		border: none;
		padding: 0.5rem 0.75rem;
		border-radius: var(--radius-xs);
		text-align: left;
		cursor: pointer;
		color: var(--color-text-primary);
		font-size: 0.9rem;
		transition: background-color var(--transition-fast);
		display: flex;
		align-items: center;
		gap: 0.5rem;
		width: 100%;
	}

	.dropdown-item :global(.cot-icon) {
		width: 16px;
		height: 16px;
	}

	.dropdown-item:hover:not(:disabled) {
		background-color: var(--color-bg-hover);
	}

	.dropdown-item:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	.dropdown-item.text-error {
		color: var(--color-error);
	}

	.dropdown-item.text-error:hover:not(:disabled) {
		background-color: var(--color-error-bg);
		color: var(--color-error);
	}

	@media (max-width: 768px) {
		td.actions-column[data-label='Actions'] {
			position: absolute;
			top: 0.6rem;
			right: 0.55rem;
			border: none;
			padding: 0;
			margin: 0;
			background: none;
			width: auto;
			min-width: 0;
			max-width: none;
			text-align: right;
			z-index: 2;
		}
	}
</style>
