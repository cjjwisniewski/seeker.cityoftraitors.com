<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { auth } from '$lib/stores/auth';

	onMount(() => {
		if ($auth.isAuthenticated && !$auth.isDemo) {
			goto('/seeking', { replaceState: true });
			return;
		}
		auth.enterDemoMode(false);
		goto('/seeking', { replaceState: true });
	});
</script>

<svelte:head>
	<title>Demo | Seeker</title>
</svelte:head>

<div class="demo-entry">
	<div class="demo-entry-card">
		<div class="loading-spinner demo-spinner" aria-hidden="true"></div>
		<h1>Opening Seeker Demo</h1>
		<p>Loading sample tracking data in your browser…</p>
		<a href="/seeking" class="btn btn-primary">Open Demo</a>
	</div>
</div>

<style>
	.demo-entry {
		min-height: calc(100vh - 10rem);
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 2rem;
	}

	.demo-entry-card {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: 2rem 2.25rem;
		text-align: center;
		max-width: 440px;
		width: 100%;
		box-shadow: var(--shadow-md);
	}

	.demo-entry-card h1 {
		margin: 1rem 0 0.5rem;
		font-size: 1.25rem;
		color: var(--color-text-primary);
	}

	.demo-entry-card p {
		margin: 0 0 1.25rem;
		color: var(--color-text-secondary);
		font-size: 0.925rem;
	}

	.demo-spinner {
		margin: 0 auto;
	}
</style>
