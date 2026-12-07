<script>
	import { PUBLIC_VERSION } from '$env/static/public';
	import DiscordInviteModal from './DiscordInviteModal.svelte';

	let showDiscordModal = false;
</script>

<footer>
	<div class="footer-inner">
		<div class="footer-meta">
			<span class="footer-brand">Seeker</span>
			<span class="footer-sep" aria-hidden="true">&middot;</span>
			<span>
				Part of the
				<a href="https://cityoftraitors.com" target="_blank" rel="noopener noreferrer"
					>City of Traitors</a
				>
				community
			</span>
			<span class="footer-sep" aria-hidden="true">&middot;</span>
			<a href="https://lattice.cityoftraitors.com" target="_blank" rel="noopener noreferrer">
				Lattice
			</a>
			<span class="footer-sep" aria-hidden="true">&middot;</span>
			<button type="button" class="footer-discord-btn" on:click={() => (showDiscordModal = true)}>
				Join Discord
			</button>
		</div>
		<span class="version">v{PUBLIC_VERSION}</span>
	</div>
	<p class="footer-legal">
		Seeker is unofficial Fan Content permitted under the
		<a
			href="https://company.wizards.com/en/legal/fancontentpolicy"
			target="_blank"
			rel="noopener noreferrer">Fan Content Policy</a
		>. Not approved/endorsed by Wizards. Portions of the materials used are property of Wizards of
		the Coast. &copy;Wizards of the Coast LLC.
	</p>
</footer>

<DiscordInviteModal open={showDiscordModal} on:close={() => (showDiscordModal = false)} />

<style>
	footer {
		margin-top: auto;
		padding: 0.9rem 1.25rem;
		background: var(--color-bg-elevated);
		color: var(--color-text-muted);
		font-size: 0.78rem;
		border-top: 1px solid var(--color-border);
		transition:
			background-color var(--transition-normal),
			border-color var(--transition-normal),
			color var(--transition-normal);
	}

	.footer-inner {
		max-width: 1540px;
		margin: 0 auto;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.footer-meta {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.45rem;
	}

	.footer-brand {
		font-weight: 600;
		color: var(--color-text-secondary);
	}

	.footer-sep {
		opacity: 0.5;
	}

	a,
	.footer-discord-btn {
		background: none;
		border: none;
		padding: 0;
		font: inherit;
		color: var(--color-text-secondary);
		cursor: pointer;
		text-decoration: underline;
		text-decoration-color: var(--color-border-hover);
		text-underline-offset: 2px;
		transition:
			color var(--transition-fast),
			text-decoration-color var(--transition-fast);
	}

	a:hover,
	.footer-discord-btn:hover {
		color: var(--color-primary);
		text-decoration-color: var(--color-primary);
	}

	.version {
		font-family: var(--font-mono);
		font-variant-numeric: tabular-nums;
		font-size: 0.72rem;
		color: var(--color-text-muted);
	}

	.footer-legal {
		max-width: 1540px;
		margin: 0.5rem auto 0;
		font-size: 0.7rem;
		line-height: 1.4;
		color: var(--color-text-muted);
	}

	@media (max-width: 600px) {
		.footer-inner {
			justify-content: center;
			text-align: center;
		}

		.footer-meta {
			justify-content: center;
		}
	}
</style>
