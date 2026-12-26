<script>
	import { PUBLIC_VERSION } from '$env/static/public';
	import DiscordInviteModal from './DiscordInviteModal.svelte';

	let showDiscordModal = false;
</script>

<footer>
	<div class="footer-inner">
		<div class="footer-left">
			<div class="footer-suite" aria-label="City of Traitors suite">
				<a
					href="https://cityoftraitors.com"
					class="suite-item"
					target="_blank"
					rel="noopener noreferrer"
				>
					<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
						<path d="M16 3L28 16L16 29L4 16L16 3Z" stroke="currentColor" stroke-width="2" />
						<path
							d="M16 9L22 16L16 23L10 16L16 9Z"
							stroke="currentColor"
							stroke-opacity="0.6"
							stroke-width="1.4"
						/>
						<circle cx="16" cy="16" r="1.75" fill="currentColor" />
					</svg>
					<span>City of Traitors</span>
				</a>
				<span class="suite-sep" aria-hidden="true">/</span>
				<a href="/" class="suite-item current" aria-current="page">
					<svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
						<path d="M 58 89.2 A 42 42 0 1 0 42 89.2" stroke="currentColor" stroke-width="4.5" />
						<circle cx="50" cy="48" r="26.5" stroke="currentColor" stroke-width="5.5" />
						<line x1="50" y1="74.5" x2="50" y2="92.5" stroke="currentColor" stroke-width="7" />
						<path
							fill="currentColor"
							fill-rule="evenodd"
							d="M 50 26.5 Q 55.5 42.5 71.5 48 Q 55.5 53.5 50 69.5 Q 44.5 53.5 28.5 48 Q 44.5 42.5 50 26.5 Z M 50 38.5 Q 53.2 44.8 59.5 48 Q 53.2 51.2 50 57.5 Q 46.8 51.2 40.5 48 Q 46.8 44.8 50 38.5 Z"
						/>
					</svg>
					<span>Seeker</span>
				</a>
				<span class="suite-sep" aria-hidden="true">/</span>
				<a
					href="https://lattice.cityoftraitors.com"
					class="suite-item"
					target="_blank"
					rel="noopener noreferrer"
				>
					<svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
						<polygon
							points="50,9 91,50 50,91 9,50"
							stroke="currentColor"
							stroke-width="6.5"
							stroke-linejoin="miter"
						/>
						<line x1="29.5" y1="29.5" x2="41.5" y2="41.5" stroke="currentColor" stroke-width="5" />
						<line x1="58.5" y1="58.5" x2="70.5" y2="70.5" stroke="currentColor" stroke-width="5" />
						<line x1="70.5" y1="29.5" x2="58.5" y2="41.5" stroke="currentColor" stroke-width="5" />
						<line x1="41.5" y1="58.5" x2="29.5" y2="70.5" stroke="currentColor" stroke-width="5" />
						<path
							fill="currentColor"
							fill-rule="evenodd"
							d="M 50 33 L 67 50 L 50 67 L 33 50 Z M 50 42 L 58 50 L 50 58 L 42 50 Z"
						/>
					</svg>
					<span>Lattice</span>
				</a>
			</div>
			<span class="footer-sep" aria-hidden="true">&middot;</span>
			<button type="button" class="footer-discord-btn" on:click={() => (showDiscordModal = true)}>
				Join Discord
			</button>
			<span class="footer-sep" aria-hidden="true">&middot;</span>
			<a href="/about">About</a>
		</div>
		<span class="version">v{PUBLIC_VERSION}</span>
	</div>
	<p class="footer-legal">
		&copy; {new Date().getFullYear()} City of Traitors &middot;
		<a href="https://cityoftraitors.com/privacy/" target="_blank" rel="noopener noreferrer"
			>Privacy</a
		>
		&middot;
		<a href="https://cityoftraitors.com/terms/" target="_blank" rel="noopener noreferrer">Terms</a>
		&middot; Seeker is unofficial Fan Content permitted under the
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
		padding: 0.85rem 1.25rem;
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
		gap: 0.5rem 0.75rem;
		flex-wrap: wrap;
	}

	.footer-left {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem 0.6rem;
	}

	.footer-suite {
		display: inline-flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem 0.55rem;
		font-family: var(--font-mono);
		font-size: 0.76rem;
		letter-spacing: 0.02em;
	}

	.suite-item {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		color: var(--color-text-muted);
		text-decoration: none;
		transition: color var(--transition-fast);
	}

	.suite-item svg {
		width: 13px;
		height: 13px;
		flex-shrink: 0;
	}

	.suite-item.current {
		color: var(--color-text-primary);
		font-weight: 600;
	}

	.suite-item.current svg {
		color: var(--color-primary);
	}

	.suite-item:hover {
		color: var(--color-primary);
		text-decoration: none;
	}

	.suite-sep {
		color: var(--color-border-hover);
	}

	.footer-sep {
		opacity: 0.5;
	}

	.footer-left > a,
	.footer-discord-btn,
	.footer-legal a {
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

	.footer-left > a:hover,
	.footer-discord-btn:hover,
	.footer-legal a:hover {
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
		margin: 0.45rem auto 0;
		font-size: 0.7rem;
		line-height: 1.4;
		color: var(--color-text-muted);
	}

	@media (max-width: 600px) {
		footer {
			padding: 0.55rem 0.75rem;
		}

		.footer-inner {
			justify-content: center;
			text-align: center;
			gap: 0.25rem 0.5rem;
		}

		.footer-left {
			justify-content: center;
			gap: 0.2rem 0.5rem;
			font-size: 0.7rem;
		}

		.footer-suite {
			width: 100%;
			justify-content: center;
			flex-wrap: nowrap;
			gap: 0.3rem;
			font-size: 0.6875rem;
			white-space: nowrap;
		}

		.suite-item {
			gap: 0.25rem;
		}

		.suite-item svg {
			width: 11px;
			height: 11px;
		}

		.footer-left > .footer-sep:first-of-type {
			display: none;
		}

		.version {
			font-size: 0.6875rem;
		}

		.footer-legal {
			text-align: center;
			font-size: 0.6875rem;
			line-height: 1.35;
			margin-top: 0.3rem;
		}
	}
</style>
