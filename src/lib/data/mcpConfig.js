export const MCP_TOOLS = [
	{
		name: 'list_seeking_cards',
		params: 'query?, language?, in_stock_only?, limit?',
		description:
			'List cards on your Seeker watchlist with current marketplace stock, lowest prices, and filters. Premium/Legacy marketplace data is included only for Premium and Legacy accounts.'
	},
	{
		name: 'add_seeking_card',
		params:
			'name?, set_code?, collector_number?, language?, finish?, min_condition?, max_price_cap_cents?',
		description:
			'Resolve a Magic card printing via Scryfall and add it to your Seeker watchlist, enforcing your tier card limit and duplicate protection.'
	},
	{
		name: 'update_seeking_card',
		params: 'partition_key, row_key, min_condition?, max_price_cap_cents?',
		description:
			'Update alert thresholds (min_condition and/or max_price_cap_cents) on a card already on your Seeker watchlist.'
	},
	{
		name: 'remove_seeking_card',
		params: 'partition_key, row_key',
		description: 'Remove a card from your Seeker watchlist by its partition_key and row_key.'
	},
	{
		name: 'get_price_history',
		params: 'partition_key, row_key',
		description:
			'Retrieve recorded historical price floors for a card on your Seeker watchlist. Premium/Legacy marketplace vendors are returned only for Premium and Legacy accounts.'
	},
	{
		name: 'trigger_stock_check',
		params: 'partition_key, row_key',
		description:
			'Enqueue an on-demand stock check for a sought card across your enabled marketplaces (Premium/Legacy only, 15-minute cooldown per card).'
	}
];

export function getMcpConfigHeader(client) {
	if (client === 'gemini') return 'Gemini CLI / Antigravity (~/.gemini/settings.json)';
	if (client === 'claude') return 'Claude Desktop (claude_desktop_config.json)';
	return 'Cursor / OpenCode (.cursor/mcp.json)';
}

export function buildMcpConfigSnippet(client, endpointUrl, tokenPlaceholder) {
	if (client === 'gemini') {
		return JSON.stringify(
			{
				mcpServers: {
					seeker: {
						httpUrl: endpointUrl,
						headers: { Authorization: `Bearer ${tokenPlaceholder}` }
					}
				}
			},
			null,
			2
		);
	}
	if (client === 'claude') {
		return JSON.stringify(
			{
				mcpServers: {
					seeker: {
						command: 'npx',
						args: [
							'mcp-remote',
							endpointUrl,
							'--header',
							`Authorization: Bearer ${tokenPlaceholder}`
						]
					}
				}
			},
			null,
			2
		);
	}
	return JSON.stringify(
		{
			mcpServers: {
				seeker: {
					url: endpointUrl,
					headers: { Authorization: `Bearer ${tokenPlaceholder}` }
				}
			}
		},
		null,
		2
	);
}
