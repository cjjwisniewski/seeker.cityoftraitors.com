<script>
	import Icon from '$lib/components/Icon.svelte';
	import { buildMcpConfigSnippet, getMcpConfigHeader, MCP_TOOLS } from '$lib/data/mcpConfig';

	export let mcpEndpointUrl;
	export let activeTokenPlaceholder;
	export let copiedConfig = false;
	export let onCopyConfig = () => {};

	let activeClient = 'gemini';

	const CLIENTS = [
		{ id: 'gemini', label: 'Gemini CLI / Antigravity' },
		{ id: 'claude', label: 'Claude Desktop' },
		{ id: 'cursor', label: 'Cursor / OpenCode' }
	];

	function handleTabKeydown(event, idx) {
		let nextIdx = idx;
		if (event.key === 'ArrowRight') nextIdx = (idx + 1) % CLIENTS.length;
		else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + CLIENTS.length) % CLIENTS.length;
		else if (event.key === 'Home') nextIdx = 0;
		else if (event.key === 'End') nextIdx = CLIENTS.length - 1;
		else return;
		event.preventDefault();
		activeClient = CLIENTS[nextIdx].id;
		document.getElementById(`mcp-client-tab-${activeClient}`)?.focus();
	}

	$: configHeaderLabel = getMcpConfigHeader(activeClient);
	$: activeConfigSnippet = buildMcpConfigSnippet(
		activeClient,
		mcpEndpointUrl,
		activeTokenPlaceholder
	);
</script>

<div class="snippet-box">
	<div class="client-tabs" role="tablist" aria-label="MCP client presets">
		{#each CLIENTS as client, idx (client.id)}
			<button
				type="button"
				id="mcp-client-tab-{client.id}"
				role="tab"
				aria-selected={activeClient === client.id}
				aria-controls="mcp-client-panel"
				tabindex={activeClient === client.id ? 0 : -1}
				class="client-tab"
				class:active={activeClient === client.id}
				on:click={() => (activeClient = client.id)}
				on:keydown={(e) => handleTabKeydown(e, idx)}
			>
				{client.label}
			</button>
		{/each}
	</div>

	<div id="mcp-client-panel" role="tabpanel" aria-labelledby="mcp-client-tab-{activeClient}">
		<div class="snippet-head">
			<div class="snippet-lbl mono">{configHeaderLabel}</div>
			<button type="button" class="btn-sec sm" on:click={() => onCopyConfig(activeConfigSnippet)}>
				<Icon name={copiedConfig ? 'check' : 'copy'} />
				<span>{copiedConfig ? 'Copied' : 'Copy JSON'}</span>
			</button>
		</div>
		<pre class="mono">{activeConfigSnippet}</pre>
	</div>
	<p class="auth-note">
		Auth header: <code class="mono">Authorization: Bearer &lt;token&gt;</code>. Requires an MCP
		client that supports Bearer headers (OAuth-only web connectors are not supported).
	</p>
</div>

<div class="tools-section">
	<div class="tools-head">
		<h3>Exposed MCP Tools ({MCP_TOOLS.length})</h3>
		<span class="tools-sub">Authenticated tools exposed over JSON-RPC 2.0</span>
	</div>
	<div class="tools-list">
		{#each MCP_TOOLS as tool (tool.name)}
			<div class="tool-card">
				<div class="tool-top">
					<code class="tool-name mono">{tool.name}</code>
					<span class="tool-params mono">({tool.params})</span>
				</div>
				<p class="tool-desc">{tool.description}</p>
			</div>
		{/each}
	</div>
</div>

<style>
	.client-tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
		margin-bottom: 0.25rem;
	}

	.client-tab {
		height: 30px;
		padding: 0 0.7rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-secondary);
		font-size: 0.78rem;
		font-weight: 500;
		cursor: pointer;
	}

	.client-tab:hover {
		color: var(--color-text-primary);
		background: var(--color-bg-hover);
	}

	.client-tab.active {
		border-color: var(--color-primary);
		background: var(--color-primary-alpha);
		color: var(--color-primary);
		font-weight: 600;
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

	.mono {
		font-family: var(--font-mono);
	}

	.auth-note {
		margin: 0.2rem 0 0;
		font-size: 0.78rem;
		color: var(--color-text-secondary);
		line-height: 1.45;
	}

	.tools-section {
		display: flex;
		flex-direction: column;
		gap: 0.65rem;
		padding-top: 0.65rem;
		border-top: 1px solid var(--color-border-light);
	}

	.tools-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.tools-head h3 {
		margin: 0;
		font-size: 0.94rem;
		color: var(--color-text-primary);
	}

	.tools-sub {
		font-size: 0.78rem;
		color: var(--color-text-secondary);
	}

	.tools-list {
		display: flex;
		flex-direction: column;
		border-top: 1px solid var(--color-border-light);
	}

	.tool-card {
		padding: 0.65rem 0;
		background: transparent;
		border: none;
		border-bottom: 1px solid var(--color-border-light);
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}

	.tool-top {
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	.tool-name {
		font-size: 0.82rem;
		font-weight: 700;
		color: var(--color-primary);
	}

	.tool-params {
		font-size: 0.74rem;
		color: var(--color-text-secondary);
		word-break: break-word;
	}

	.tool-desc {
		margin: 0;
		font-size: 0.82rem;
		color: var(--color-text-secondary);
		line-height: 1.45;
	}

	.snippet-box {
		display: flex;
		flex-direction: column;
		gap: 0.45rem;
		padding-top: 0.65rem;
		border-top: 1px solid var(--color-border-light);
		min-width: 0;
		max-width: 100%;
	}

	.snippet-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
		flex-wrap: wrap;
	}

	.snippet-lbl {
		font-size: 0.74rem;
		color: var(--color-text-secondary);
		text-transform: uppercase;
	}

	.snippet-box pre {
		margin: 0;
		padding: 0.75rem;
		border-radius: var(--radius-sm);
		border: 1px solid var(--color-border);
		background: var(--color-bg-secondary);
		color: var(--color-text-primary);
		font-size: 0.76rem;
		overflow-x: auto;
	}

	@media (max-width: 640px) {
		.client-tab {
			min-height: 36px;
		}
	}
</style>
