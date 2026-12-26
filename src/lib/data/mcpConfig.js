export const MCP_TOOLS = [
	{
		name: 'list_seeking_cards',
		params: 'query?, language?, in_stock_only?, limit?',
		description:
			'List cards on your seeking list with current stock, lowest prices, and filters. Premium storefront data is included for eligible accounts.'
	},
	{
		name: 'add_seeking_card',
		params:
			'name?, set_code?, collector_number?, language?, finish?, min_condition?, max_price_cap_cents?',
		description:
			'Resolve a Magic printing via Scryfall and add it to your seeking list, respecting your tier limit and duplicate checks.'
	},
	{
		name: 'update_seeking_card',
		params: 'partition_key, row_key, min_condition?, max_price_cap_cents?',
		description:
			'Update the minimum condition or max price cap for a card on your seeking list (keys come from list_seeking_cards).'
	},
	{
		name: 'remove_seeking_card',
		params: 'partition_key, row_key',
		description:
			'Remove a card from your seeking list using the card identifiers returned by list_seeking_cards.'
	},
	{
		name: 'get_price_history',
		params: 'partition_key, row_key',
		description:
			'Fetch recorded historical price floors for a card on your seeking list. Premium storefront history is included for eligible accounts.'
	},
	{
		name: 'trigger_stock_check',
		params: 'partition_key, row_key',
		description:
			'Queue an on-demand stock check across your enabled storefronts (Premium only, 15-minute cooldown per card).'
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
