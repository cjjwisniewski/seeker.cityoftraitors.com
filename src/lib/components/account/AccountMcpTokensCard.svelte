<script>
	import { onMount } from 'svelte';
	import { PUBLIC_GET_SEEKING_LIST_FUNCTION_URL } from '$env/static/public';
	import { fetchWithAuth } from '$lib/utils/api';
	import { copyToClipboard } from '$lib/utils/clipboard';
	import Icon from '$lib/components/Icon.svelte';

	export let isDemo = false;
	export let token = null;

	const MCP_ENDPOINT_URL = 'https://seeker.azure-api.net/mcp';
	const TOKENS_URL = (() => {
		try {
			return new URL('tokens', PUBLIC_GET_SEEKING_LIST_FUNCTION_URL).toString();
		} catch {
			return 'https://seeker.azure-api.net/seeker/tokens';
		}
	})();

	const TOOL_SUMMARIES = [
		{ name: 'list_seeking_cards', desc: 'List watchlist cards, stock flags, and eligible prices' },
		{ name: 'add_seeking_card', desc: 'Resolve a card via Scryfall and add it to your watchlist' },
		{ name: 'update_seeking_card', desc: 'Update min condition or max price alert cap' },
		{ name: 'remove_seeking_card', desc: 'Delete a card from your watchlist' },
		{ name: 'get_price_history', desc: 'Fetch recorded price floors for a sought card' },
		{ name: 'trigger_stock_check', desc: 'Run an on-demand check (Premium/Legacy, 15m cooldown)' }
	];

	let tokens = [];
	let loading = false;
	let errorMsg = null;
	let newLabel = '';
	let creating = false;
	let newlyCreatedToken = null;
	let copiedEndpoint = false;
	let copiedToken = false;
	let copiedSnippet = false;
	let revokingId = null;

	$: clientConfigSnippet = JSON.stringify(
		{
			mcpServers: {
				seeker: {
					type: 'http',
					url: MCP_ENDPOINT_URL,
					headers: {
						Authorization: `Bearer ${newlyCreatedToken || 'skr_live_YOUR_TOKEN_HERE'}`
					}
				}
			}
		},
		null,
		2
	);

	async function loadTokens() {
		if (isDemo || !token) return;
		loading = true;
		errorMsg = null;
		try {
			const res = await fetchWithAuth(TOKENS_URL, { method: 'GET' });
			if (!res || !res.ok) {
				throw new Error(`Failed to load API tokens (Status: ${res?.status ?? 'network'})`);
			}
			const data = await res.json();
			tokens = Array.isArray(data?.tokens) ? data.tokens : [];
		} catch (e) {
			errorMsg = e?.message || 'Unable to load API tokens.';
		} finally {
			loading = false;
		}
	}

	async function createToken() {
		const trimmed = newLabel.trim();
		if (!trimmed || isDemo || !token) return;
		creating = true;
		errorMsg = null;
		newlyCreatedToken = null;
		try {
			const res = await fetchWithAuth(TOKENS_URL, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ label: trimmed })
			});
			const data = await res?.json().catch(() => ({}));
			if (!res || !res.ok) {
				throw new Error(data?.message || `Failed to create token (Status: ${res?.status})`);
			}
			newlyCreatedToken = data.token;
			newLabel = '';
			await loadTokens();
		} catch (e) {
			errorMsg = e?.message || 'Unable to create API token.';
		} finally {
			creating = false;
		}
	}

	async function revokeToken(tokenId) {
		if (!tokenId || isDemo || !token) return;
		revokingId = tokenId;
		errorMsg = null;
		try {
			const url = `${TOKENS_URL}?token_id=${encodeURIComponent(tokenId)}`;
			const res = await fetchWithAuth(url, { method: 'DELETE' });
			if (!res || !res.ok) {
				const data = await res?.json().catch(() => ({}));
				throw new Error(data?.message || `Failed to revoke token (Status: ${res?.status})`);
			}
			tokens = tokens.filter((t) => t.token_id !== tokenId);
		} catch (e) {
			errorMsg = e?.message || 'Unable to revoke API token.';
		} finally {
			revokingId = null;
		}
	}

	async function copyText(text, target) {
		const ok = await copyToClipboard(text);
		if (!ok) return;
		if (target === 'endpoint') {
			copiedEndpoint = true;
			setTimeout(() => (copiedEndpoint = false), 2000);
		} else if (target === 'token') {
			copiedToken = true;
			setTimeout(() => (copiedToken = false), 2000);
		} else if (target === 'snippet') {
			copiedSnippet = true;
			setTimeout(() => (copiedSnippet = false), 2000);
		}
	}

	function formatDate(iso) {
		if (!iso) return 'Never';
		try {
			return new Date(iso).toLocaleString();
		} catch {
			return iso;
		}
	}

	onMount(() => {
		if (!isDemo && token) {
			loadTokens();
		}
	});
</script>

<section class="profile-section mcp-section">
	<div class="section-title-row">
		<div class="section-title-icon">
			<Icon name="link" />
		</div>
		<h2>MCP API Tokens</h2>
	</div>

	<p class="mcp-desc">
		Connect AI assistants (Claude Desktop, Cursor, etc.) directly to your Seeker watchlist using
		the remote Streamable HTTP MCP server. Permissions mirror your live membership tier and account
		status.
	</p>

	<div class="mcp-endpoint-row">
		<span class="mcp-label">Endpoint</span>
		<code class="mcp-code-pill">{MCP_ENDPOINT_URL}</code>
		<button
			type="button"
			class="copy-btn"
			on:click={() => copyText(MCP_ENDPOINT_URL, 'endpoint')}
			aria-label="Copy MCP endpoint URL"
		>
			<Icon name={copiedEndpoint ? 'check' : 'copy'} />
			<span>{copiedEndpoint ? 'Copied' : 'Copy'}</span>
		</button>
	</div>

	{#if isDemo}
		<div class="mcp-notice">
			<Icon name="info" />
			<span>Sign in with Discord to create and manage personal MCP API tokens.</span>
		</div>
	{:else}
		{#if errorMsg}
			<div class="mcp-error" role="alert">
				<Icon name="alert-triangle" />
				<span>{errorMsg}</span>
			</div>
		{/if}

		{#if newlyCreatedToken}
			<div class="mcp-new-token">
				<div class="mcp-new-token-head">
					<strong>Token created — copy it now (it won't be shown again)</strong>
				</div>
				<div class="mcp-new-token-row">
					<code class="mcp-code-pill">{newlyCreatedToken}</code>
					<button
						type="button"
						class="copy-btn"
						on:click={() => copyText(newlyCreatedToken, 'token')}
					>
						<Icon name={copiedToken ? 'check' : 'copy'} />
						<span>{copiedToken ? 'Copied' : 'Copy'}</span>
					</button>
				</div>
			</div>
		{/if}

		<form class="mcp-create-form" on:submit|preventDefault={createToken}>
			<input
				type="text"
				class="mcp-input"
				bind:value={newLabel}
				maxlength="64"
				placeholder="Token label (e.g., Claude Desktop)"
				aria-label="MCP API token label"
				disabled={creating || !token}
			/>
			<button type="submit" class="btn btn-primary" disabled={creating || !newLabel.trim()}>
				<Icon name="plus" />
				<span>{creating ? 'Creating…' : 'Create Token'}</span>
			</button>
		</form>

		<div class="mcp-token-list">
			{#if loading}
				<p class="mcp-muted">Loading tokens…</p>
			{:else if tokens.length === 0}
				<p class="mcp-muted">No active API tokens yet.</p>
			{:else}
				{#each tokens as t (t.token_id)}
					<div class="mcp-token-row">
						<div class="mcp-token-info">
							<span class="mcp-token-label">{t.label}</span>
							<span class="mcp-token-meta">
								<code>{t.token_prefix}…</code> · Created {formatDate(t.created_utc)} · Last used
								{formatDate(t.last_used_utc)}
							</span>
						</div>
						<button
							type="button"
							class="btn btn-danger revoke-btn"
							on:click={() => revokeToken(t.token_id)}
							disabled={revokingId === t.token_id}
							aria-label={`Revoke token ${t.label}`}
						>
							<Icon name="trash" />
							<span>{revokingId === t.token_id ? 'Revoking…' : 'Revoke'}</span>
						</button>
					</div>
				{/each}
			{/if}
		</div>

		<details class="mcp-details">
			<summary>Client configuration &amp; available tools ({TOOL_SUMMARIES.length})</summary>
			<div class="mcp-snippet-wrap">
				<button
					type="button"
					class="copy-btn snippet-copy"
					on:click={() => copyText(clientConfigSnippet, 'snippet')}
				>
					<Icon name={copiedSnippet ? 'check' : 'copy'} />
					<span>{copiedSnippet ? 'Copied' : 'Copy JSON'}</span>
				</button>
				<pre class="mcp-pre"><code>{clientConfigSnippet}</code></pre>
			</div>
			<ul class="mcp-tools-list">
				{#each TOOL_SUMMARIES as tool}
					<li><code>{tool.name}</code> — {tool.desc}</li>
				{/each}
			</ul>
		</details>
	{/if}
</section>

<style>
	.mcp-desc {
		color: var(--color-text-secondary);
		font-size: 0.88rem;
		line-height: 1.45;
		margin: 0 0 1rem;
	}

	.mcp-endpoint-row {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		flex-wrap: wrap;
		margin-bottom: 1rem;
	}

	.mcp-label {
		font-size: 0.78rem;
		font-weight: 600;
		text-transform: uppercase;
		color: var(--color-text-secondary);
		letter-spacing: 0.05em;
	}

	.mcp-code-pill {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-xs);
		padding: 0.25rem 0.55rem;
		font-family: var(--font-mono);
		font-size: 0.82rem;
		color: var(--color-text-primary);
		word-break: break-all;
	}

	.copy-btn {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
		background: transparent;
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		font-size: 0.75rem;
		font-weight: 600;
		padding: 0.22rem 0.55rem;
		border-radius: var(--radius-xs);
		cursor: pointer;
	}

	.copy-btn:hover {
		color: var(--color-primary);
		border-color: var(--color-primary);
		background: var(--color-primary-alpha);
	}

	.mcp-notice,
	.mcp-error {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.65rem 0.85rem;
		border-radius: var(--radius-sm);
		font-size: 0.86rem;
		margin-bottom: 1rem;
	}

	.mcp-notice {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
	}

	.mcp-error {
		background: var(--color-error-bg);
		border: 1px solid var(--color-error-border);
		color: var(--color-error);
	}

	.mcp-new-token {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-primary);
		border-radius: var(--radius-sm);
		padding: 0.75rem;
		margin-bottom: 1rem;
	}

	.mcp-new-token-head {
		font-size: 0.82rem;
		margin-bottom: 0.45rem;
		color: var(--color-text-primary);
	}

	.mcp-new-token-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.mcp-create-form {
		display: flex;
		gap: 0.6rem;
		flex-wrap: wrap;
		margin-bottom: 1rem;
	}

	.mcp-input {
		flex: 1 1 220px;
		min-width: 0;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-bg-primary);
		color: var(--color-text-primary);
		font-size: 0.88rem;
	}

	.mcp-token-list {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin-bottom: 1rem;
	}

	.mcp-token-row {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
		padding: 0.65rem 0.75rem;
		border: 1px solid var(--color-border-light);
		border-radius: var(--radius-sm);
		background: var(--color-bg-secondary);
	}

	.mcp-token-info {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		min-width: 0;
	}

	.mcp-token-label {
		font-weight: 600;
		font-size: 0.9rem;
		color: var(--color-text-primary);
	}

	.mcp-token-meta,
	.mcp-muted {
		font-size: 0.78rem;
		color: var(--color-text-secondary);
		margin: 0;
	}

	.revoke-btn {
		padding: 0.3rem 0.65rem;
		font-size: 0.8rem;
	}

	.mcp-details {
		border-top: 1px solid var(--color-border-light);
		padding-top: 0.75rem;
		font-size: 0.85rem;
	}

	.mcp-details summary {
		cursor: pointer;
		font-weight: 600;
		color: var(--color-text-primary);
		margin-bottom: 0.5rem;
	}

	.mcp-snippet-wrap {
		position: relative;
		margin: 0.5rem 0 0.75rem;
	}

	.snippet-copy {
		position: absolute;
		top: 0.45rem;
		right: 0.45rem;
	}

	.mcp-pre {
		margin: 0;
		padding: 0.75rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		overflow-x: auto;
		font-family: var(--font-mono);
		font-size: 0.78rem;
		color: var(--color-text-primary);
	}

	.mcp-tools-list {
		margin: 0;
		padding-left: 1.2rem;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
		color: var(--color-text-secondary);
		font-size: 0.82rem;
	}
</style>
