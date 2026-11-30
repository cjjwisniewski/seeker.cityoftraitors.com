<script lang="ts">
	import { onDestroy } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import { demoAlertsStore, openDemoAlertPreviews, resetDemoWorkspace } from '$lib/demo/demoStore';

	let confirmReset = false;
	let resetSuccess = false;
	let resetTimer: ReturnType<typeof setTimeout> | null = null;

	onDestroy(() => {
		if (resetTimer) {
			clearTimeout(resetTimer);
			resetTimer = null;
		}
	});

	function handleResetClick() {
		if (!confirmReset) {
			confirmReset = true;
			if (resetTimer) clearTimeout(resetTimer);
			resetTimer = setTimeout(() => {
				confirmReset = false;
			}, 4000);
			return;
		}
		confirmReset = false;
		if (resetTimer) clearTimeout(resetTimer);
		const freshSettings = resetDemoWorkspace();
		auth.updateSettings(freshSettings);
		resetSuccess = true;
		resetTimer = setTimeout(() => {
			resetSuccess = false;
		}, 3000);
	}
</script>

{#if $auth.isDemo}
	<div class="demo-banner" role="region" aria-label="Interactive Demo Sandbox Controls">
		<div class="demo-banner-inner">
			<div class="demo-banner-info">
				<span class="demo-tag">
					<i class="fa-solid fa-flask" aria-hidden="true"></i>
					DEMO
				</span>
				<span class="demo-copy">
					Simulated stock seeded from live Scryfall prices &mdash; saved locally in your browser.
				</span>
			</div>

			<div class="demo-banner-actions">
				<button
					type="button"
					class="demo-btn demo-btn-alerts"
					on:click={() => openDemoAlertPreviews(null)}
				>
					<i class="fa-brands fa-discord" aria-hidden="true"></i>
					<span>Alert Previews</span>
					{#if $demoAlertsStore.length > 0}
						<span class="alert-count">{$demoAlertsStore.length}</span>
					{/if}
				</button>

				<button
					type="button"
					class="demo-btn"
					class:confirm-active={confirmReset}
					on:click={handleResetClick}
				>
					<i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
					<span>
						{#if resetSuccess}
							Reset
						{:else if confirmReset}
							Confirm?
						{:else}
							Reset
						{/if}
					</span>
				</button>

				<button type="button" class="demo-btn demo-btn-primary" on:click={() => auth.login()}>
					<i class="fa-brands fa-discord" aria-hidden="true"></i>
					<span>Login</span>
				</button>

				<button
					type="button"
					class="demo-btn demo-btn-exit"
					on:click={() => auth.logout()}
					title="Exit Demo Sandbox"
					aria-label="Exit Demo Sandbox"
				>
					<i class="fa-solid fa-xmark" aria-hidden="true"></i>
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.demo-banner {
		background: var(--color-bg-secondary);
		border-bottom: 1px solid var(--color-border);
		padding: 0.42rem 1rem;
		font-size: 0.8rem;
	}

	.demo-banner-inner {
		max-width: 1540px;
		margin: 0 auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.demo-banner-info {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex: 1 1 280px;
		min-width: 0;
	}

	.demo-tag {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.16rem 0.45rem;
		border-radius: var(--radius-xs, 4px);
		background: var(--color-etherium-bg);
		border: 1px solid var(--color-etherium-border);
		color: var(--color-etherium);
		font-family: var(--font-mono);
		font-weight: 600;
		font-size: 0.68rem;
		letter-spacing: 0.06em;
		white-space: nowrap;
	}

	.demo-copy {
		color: var(--color-text-secondary);
		line-height: 1.35;
	}

	.demo-banner-actions {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		flex-wrap: wrap;
	}

	.demo-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		height: 28px;
		padding: 0 0.62rem;
		border-radius: var(--radius-xs, 4px);
		font-size: 0.76rem;
		font-weight: 600;
		border: 1px solid var(--color-border);
		cursor: pointer;
		transition:
			background-color var(--transition-fast),
			border-color var(--transition-fast),
			color var(--transition-fast);
		background: var(--color-bg-elevated);
		color: var(--color-text-primary);
		white-space: nowrap;
	}

	.demo-btn:hover {
		border-color: var(--color-border-hover);
		background: var(--color-bg-hover);
	}

	.demo-btn-alerts {
		border-color: var(--color-primary);
		background: var(--color-primary-alpha);
		color: var(--color-primary);
	}

	.demo-btn-alerts:hover {
		background: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.demo-btn-alerts:hover .alert-count {
		background: rgba(255, 255, 255, 0.22);
		color: #ffffff;
	}

	.alert-count {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-width: 1.15rem;
		height: 1.1rem;
		padding: 0 0.28rem;
		border-radius: var(--radius-xs, 4px);
		background: var(--color-primary);
		color: #ffffff;
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.68rem;
		font-weight: 600;
	}

	.demo-btn.confirm-active {
		background: var(--color-warning-bg);
		border-color: var(--color-warning-border);
		color: var(--color-warning);
	}

	.demo-btn-primary {
		background: var(--color-primary);
		border-color: var(--color-primary);
		color: var(--color-text-on-primary);
	}

	.demo-btn-primary:hover {
		background: var(--color-primary-dark);
		border-color: var(--color-primary-dark);
	}

	.demo-btn-exit {
		width: 28px;
		padding: 0;
		justify-content: center;
		background: transparent;
		border-color: transparent;
		color: var(--color-text-muted);
	}

	.demo-btn-exit:hover {
		border-color: var(--color-error-border);
		background: var(--color-error-bg);
		color: var(--color-error);
	}
</style>
