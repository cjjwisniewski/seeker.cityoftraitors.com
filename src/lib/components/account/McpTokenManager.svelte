<script>
	import { onMount } from 'svelte';
	import { PUBLIC_GET_SEEKING_LIST_FUNCTION_URL } from '$env/static/public';
	import McpSetupGuide from '$lib/components/account/McpSetupGuide.svelte';
	import Icon from '$lib/components/Icon.svelte';
	import { fetchWithAuth } from '$lib/utils/api';
	import { copyToClipboard } from '$lib/utils/clipboard';

	export let isDemo = false;
	export let token = null;
	export let tokenCount = 0;

	const mcpEndpointUrl = 'https://seeker.azure-api.net/mcp';
	const tokensUrl = (() => {
		try {
			return new URL('tokens', PUBLIC_GET_SEEKING_LIST_FUNCTION_URL).toString();
		} catch {
			return 'https://seeker.azure-api.net/seeker/tokens';
		}
	})();

	let tokens = [];
	let label = 'Gemini CLI';
	let loading = false;
	let creating = false;
	let errorMsg = null;
	let newlyMintedToken = null;
	let newlyMintedTokenId = null;
	let confirmRevokeId = null;
	let revokingId = null;
	let copiedUrl = false;
	let copiedToken = false;
	let copiedConfig = false;

	$: tokenCount = tokens.length;
	$: activeTokenPlaceholder = newlyMintedToken || '<YOUR_SEEKER_TOKEN>';

	async function loadTokens() {
		if (isDemo || !token) return;
		loading = true;
		errorMsg = null;
		try {
			const res = await fetchWithAuth(tokensUrl, { method: 'GET' });
			if (!res || !res.ok) {
				throw new Error(`Failed to load MCP tokens (Status: ${res?.status ?? 'network'})`);
			}
			const data = await res.json();
			tokens = Array.isArray(data?.tokens) ? data.tokens : [];
		} catch (e) {
			errorMsg = e?.message || 'Failed to load MCP tokens.';
		} finally {
			loading = false;
		}
	}

	async function handleCreate() {
		const trimmed = label.trim();
		if (!trimmed || isDemo || !token) return;
		creating = true;
		errorMsg = null;
		try {
			const res = await fetchWithAuth(tokensUrl, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ label: trimmed })
			});
			const data = await res?.json().catch(() => ({}));
			if (!res || !res.ok) {
				throw new Error(data?.message || `Token creation failed (Status: ${res?.status})`);
			}
			newlyMintedToken = data.token;
			newlyMintedTokenId = data.token_id;
			await loadTokens();
		} catch (e) {
			errorMsg = e?.message || 'Token creation failed.';
		} finally {
			creating = false;
		}
	}

	async function handleRevokeClick(tokenId) {
		if (confirmRevokeId !== tokenId) {
			confirmRevokeId = tokenId;
			return;
		}
		confirmRevokeId = null;
		revokingId = tokenId;
		errorMsg = null;
		try {
			const url = `${tokensUrl}?token_id=${encodeURIComponent(tokenId)}`;
			const res = await fetchWithAuth(url, { method: 'DELETE' });
			if (!res || !res.ok) {
				const data = await res?.json().catch(() => ({}));
				throw new Error(data?.message || `Revocation failed (Status: ${res?.status})`);
			}
			if (tokenId === newlyMintedTokenId) {
				newlyMintedToken = null;
				newlyMintedTokenId = null;
			}
			await loadTokens();
		} catch (e) {
			errorMsg = e?.message || 'Revocation failed.';
		} finally {
			revokingId = null;
		}
	}

	async function handleCopyEndpoint() {
		if (await copyToClipboard(mcpEndpointUrl)) {
			copiedUrl = true;
			setTimeout(() => (copiedUrl = false), 2000);
		}
	}

	async function handleCopyToken() {
		if (!newlyMintedToken) return;
		if (await copyToClipboard(newlyMintedToken)) {
			copiedToken = true;
			setTimeout(() => (copiedToken = false), 2000);
		}
	}

	async function handleCopyConfig(snippet) {
		if (await copyToClipboard(snippet)) {
			copiedConfig = true;
			setTimeout(() => (copiedConfig = false), 2000);
		}
	}

	onMount(() => {
		if (!isDemo && token) {
			loadTokens();
		}
	});
</script>

<section class="profile-section mcp-panel">
	<div class="section-title-row">
		<div class="section-title-icon">
			<Icon name="lock" />
		</div>
		<h2>MCP API Integration</h2>
	</div>

	<div class="endpoint-box">
		<div class="endpoint-meta">
			<span class="endpoint-lbl mono">MCP Server Endpoint</span>
			<span class="endpoint-badge">Streamable HTTP · Bearer Auth</span>
		</div>
		<div class="endpoint-row">
			<code class="endpoint-url mono">{mcpEndpointUrl}</code>
			<button type="button" class="btn-sec copy-url-btn" on:click={handleCopyEndpoint}>
				<Icon name={copiedUrl ? 'check' : 'copy'} />
				<span>{copiedUrl ? 'Copied' : 'Copy URL'}</span>
			</button>
		</div>
	</div>

	{#if isDemo}
		<div class="demo-notice">
			<Icon name="info" />
			<span>Sign in with Discord to generate and revoke personal MCP API tokens.</span>
		</div>
	{:else}
		{#if errorMsg}
			<div class="error-box" role="alert">
				<Icon name="alert-triangle" />
				<span>{errorMsg}</span>
			</div>
		{/if}

		<form class="create-row" on:submit|preventDefault={handleCreate}>
			<input
				type="text"
				class="token-input"
				bind:value={label}
				maxlength="64"
				placeholder="Token label (e.g. Gemini CLI)"
				aria-label="MCP token label"
				disabled={creating || !token}
			/>
			<button type="submit" class="btn btn-primary" disabled={creating || !label.trim()}>
				<span>{creating ? 'Generating…' : 'Generate Token'}</span>
			</button>
		</form>

		{#if newlyMintedToken}
			<div class="minted-box" role="alert">
				<div class="minted-top">
					<strong>New Token (shown once):</strong>
					<button type="button" class="btn-sec" on:click={handleCopyToken}>
						<Icon name={copiedToken ? 'check' : 'copy'} />
						<span>{copiedToken ? 'Copied' : 'Copy Token'}</span>
					</button>
				</div>
				<code class="mono minted-code">{newlyMintedToken}</code>
			</div>
		{/if}

		{#if loading}
			<p class="muted">Loading tokens…</p>
		{:else if tokens.length === 0}
			<p class="muted">No active MCP tokens issued yet.</p>
		{:else}
			<div class="table-wrap">
				<table class="data-table">
					<thead>
						<tr>
							<th>Label</th>
							<th>Prefix</th>
							<th>Created</th>
							<th></th>
						</tr>
					</thead>
					<tbody>
						{#each tokens as tok (tok.token_id)}
							<tr>
								<td>{tok.label}</td>
								<td class="mono">{tok.token_prefix}…</td>
								<td class="mono">{new Date(tok.created_utc).toLocaleDateString()}</td>
								<td class="act-col">
									<button
										type="button"
										class="btn-revoke"
										class:confirm={confirmRevokeId === tok.token_id}
										disabled={revokingId === tok.token_id}
										on:click={() => handleRevokeClick(tok.token_id)}
										aria-label="Revoke token {tok.label}"
									>
										{#if revokingId === tok.token_id}
											Revoking…
										{:else if confirmRevokeId === tok.token_id}
											Confirm?
										{:else}
											Revoke
										{/if}
									</button>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	{/if}

	<McpSetupGuide
		{mcpEndpointUrl}
		{activeTokenPlaceholder}
		{copiedConfig}
		onCopyConfig={handleCopyConfig}
	/>
</section>

<style>
	.mcp-panel {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	.mono {
		font-family: var(--font-mono);
	}

	.endpoint-box {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding: 0.75rem 0.9rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
	}

	.endpoint-meta {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.endpoint-lbl {
		font-size: 0.72rem;
		font-weight: 600;
		text-transform: uppercase;
		color: var(--color-text-secondary);
	}

	.endpoint-badge {
		font-size: 0.7rem;
		font-weight: 600;
		padding: 0.15rem 0.5rem;
		border-radius: var(--radius-xs);
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		border: 1px solid var(--color-primary);
	}

	.endpoint-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.65rem;
		flex-wrap: wrap;
	}

	.endpoint-url {
		font-size: 0.82rem;
		color: var(--color-text-primary);
		word-break: break-all;
		min-width: 0;
	}

	.btn-sec {
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		background: transparent;
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
		font-size: 0.76rem;
		font-weight: 600;
		padding: 0.28rem 0.65rem;
		border-radius: var(--radius-sm);
		cursor: pointer;
	}

	.btn-sec:hover {
		color: var(--color-primary);
		border-color: var(--color-primary);
		background: var(--color-primary-alpha);
	}

	.copy-url-btn {
		flex-shrink: 0;
	}

	.create-row {
		display: flex;
		gap: 0.55rem;
		flex-wrap: wrap;
	}

	.token-input {
		flex: 1 1 220px;
		min-width: 0;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		background: var(--color-bg-primary);
		color: var(--color-text-primary);
		font-size: 0.88rem;
	}

	.demo-notice,
	.error-box {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		padding: 0.65rem 0.85rem;
		border-radius: var(--radius-sm);
		font-size: 0.84rem;
	}

	.demo-notice {
		background: var(--color-bg-secondary);
		border: 1px solid var(--color-border);
		color: var(--color-text-secondary);
	}

	.error-box {
		background: var(--color-error-bg);
		border: 1px solid var(--color-error-border);
		color: var(--color-error);
	}

	.minted-box {
		padding: 0.75rem 0.9rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-primary);
		background: var(--color-primary-alpha);
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
	}

	.minted-top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		flex-wrap: wrap;
		font-size: 0.84rem;
		color: var(--color-text-primary);
	}

	.minted-code {
		font-size: 0.8rem;
		word-break: break-all;
		color: var(--color-text-primary);
	}

	.muted {
		margin: 0;
		font-size: 0.84rem;
		color: var(--color-text-secondary);
	}

	.table-wrap {
		overflow-x: auto;
	}

	.data-table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.84rem;
	}

	.data-table th,
	.data-table td {
		padding: 0.6rem 0.5rem;
		text-align: left;
		border-bottom: 1px solid var(--color-border-light);
	}

	.data-table th {
		font-size: 0.72rem;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-secondary);
	}

	.act-col {
		text-align: right;
		white-space: nowrap;
	}

	.btn-revoke {
		padding: 0.25rem 0.6rem;
		font-size: 0.76rem;
		font-weight: 600;
		border-radius: var(--radius-xs);
		border: 1px solid var(--color-error-border);
		background: transparent;
		color: var(--color-error);
		cursor: pointer;
	}

	.btn-revoke.confirm,
	.btn-revoke:hover {
		background: var(--color-error-bg);
	}
</style>
