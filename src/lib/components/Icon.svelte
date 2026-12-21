<script context="module" lang="ts">
	export type IconName =
		| 'activity'
		| 'alert-circle'
		| 'alert-triangle'
		| 'arrow-down'
		| 'arrow-left'
		| 'arrow-right'
		| 'arrow-up'
		| 'award'
		| 'ban'
		| 'bell'
		| 'check'
		| 'check-circle'
		| 'check-double'
		| 'check-square'
		| 'chevron-down'
		| 'chevron-up'
		| 'clipboard'
		| 'clock'
		| 'columns'
		| 'copy'
		| 'crown'
		| 'cube'
		| 'discord'
		| 'dollar-circle'
		| 'droplet'
		| 'ebay'
		| 'edit'
		| 'euro'
		| 'eye'
		| 'file-csv'
		| 'file-import'
		| 'filter'
		| 'filter-x'
		| 'flask'
		| 'gem'
		| 'globe'
		| 'help-circle'
		| 'hourglass'
		| 'id-card'
		| 'info'
		| 'key'
		| 'languages'
		| 'layers'
		| 'line-chart'
		| 'link'
		| 'list-checks'
		| 'loader'
		| 'lock'
		| 'log-in'
		| 'log-out'
		| 'mail'
		| 'megaphone'
		| 'minimize'
		| 'monitor'
		| 'moon'
		| 'more-vertical'
		| 'package'
		| 'palette'
		| 'pause'
		| 'percent'
		| 'pie-chart'
		| 'play'
		| 'plug'
		| 'plus'
		| 'radar'
		| 'refresh'
		| 'rook'
		| 'rotate-ccw'
		| 'save'
		| 'search'
		| 'send'
		| 'shield'
		| 'shield-halved'
		| 'shop'
		| 'signal'
		| 'skull'
		| 'sliders'
		| 'sort-desc'
		| 'sort-down'
		| 'sort-up'
		| 'sparkles'
		| 'sticky-note'
		| 'store'
		| 'sun'
		| 'tag'
		| 'target'
		| 'timer'
		| 'trash'
		| 'trending-down'
		| 'user'
		| 'user-cog'
		| 'user-edit'
		| 'user-x'
		| 'users'
		| 'users-cog'
		| 'wave'
		| 'x'
		| 'x-circle'
		| 'zap';
</script>

<script lang="ts">
	export let name: IconName | string;
	export let size: string | number | undefined = undefined;
	export let spin = false;
	export let label: string | undefined = undefined;
	export let title: string | undefined = undefined;
	let className = '';
	export { className as class };

	$: sizeStyle =
		size !== undefined
			? `width: ${typeof size === 'number' ? `${size}px` : size}; height: ${typeof size === 'number' ? `${size}px` : size};`
			: undefined;

	$: isBrandFill = name === 'discord' || name === 'ebay';
</script>

<svg
	class="cot-icon {className}"
	class:spin
	viewBox="0 0 24 24"
	fill={isBrandFill ? 'currentColor' : 'none'}
	stroke={isBrandFill ? 'none' : 'currentColor'}
	stroke-width={isBrandFill ? undefined : '1.65'}
	stroke-linecap={isBrandFill ? undefined : 'round'}
	stroke-linejoin={isBrandFill ? undefined : 'round'}
	style={sizeStyle}
	aria-hidden={label ? undefined : 'true'}
	aria-label={label}
	role={label ? 'img' : undefined}
>
	{#if title}
		<title>{title}</title>
	{/if}

	{#if name === 'search'}
		<circle cx="11" cy="11" r="7" />
		<path d="M20 20l-3.8-3.8" />
	{:else if name === 'layers'}
		<polygon points="12 3 3 8 12 13 21 8 12 3" />
		<polyline points="3 12.5 12 17.5 21 12.5" />
		<polyline points="3 16.5 12 21.5 21 16.5" />
	{:else if name === 'info'}
		<circle cx="12" cy="12" r="9" />
		<line x1="12" y1="11" x2="12" y2="16" />
		<circle cx="12" cy="8" r="0.7" fill="currentColor" stroke="none" />
	{:else if name === 'chevron-down'}
		<polyline points="6 9 12 15 18 9" />
	{:else if name === 'chevron-up'}
		<polyline points="18 15 12 9 6 15" />
	{:else if name === 'user'}
		<circle cx="12" cy="8" r="4" />
		<path d="M5 20a7 7 0 0 1 14 0" />
	{:else if name === 'user-x'}
		<circle cx="9.5" cy="8" r="3.5" />
		<path d="M3.5 19.5a6 6 0 0 1 12 0" />
		<path d="M16.5 8.5l4 4m0-4l-4 4" />
	{:else if name === 'user-cog'}
		<circle cx="9.5" cy="8" r="3.5" />
		<path d="M3.5 19.5a6 6 0 0 1 10-4.4" />
		<circle cx="17.5" cy="17.5" r="2.2" />
		<path d="M17.5 13.8v1.2m0 5v1.2m3.7-3.7h-1.2m-5 0h-1.2" />
	{:else if name === 'user-edit'}
		<circle cx="9.5" cy="8" r="3.5" />
		<path d="M3.5 19.5a6 6 0 0 1 8.5-5.4" />
		<path d="M15.5 19.5l4.8-4.8a1.4 1.4 0 0 0-2-2l-4.8 4.8-.5 2.5 2.5-.5z" />
	{:else if name === 'users'}
		<circle cx="9" cy="8.5" r="3.2" />
		<path d="M3 19.5a6 6 0 0 1 12 0" />
		<circle cx="16.5" cy="9.5" r="2.5" />
		<path d="M16.5 14.5a4.5 4.5 0 0 1 4.5 4.5" />
	{:else if name === 'users-cog'}
		<circle cx="8.5" cy="8.5" r="3" />
		<path d="M3 19a5.5 5.5 0 0 1 9.5-3.8" />
		<circle cx="15.5" cy="8.5" r="2.2" />
		<circle cx="17.5" cy="17.5" r="2" />
		<path d="M17.5 14v1.1m0 4.8V21m3.5-3.5h-1.1m-4.8 0H14" />
	{:else if name === 'shield'}
		<path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.4-7.5 9.5-4.4-1.1-7.5-4.9-7.5-9.5V6L12 3z" />
	{:else if name === 'shield-halved'}
		<path d="M12 3l7.5 3v5.5c0 4.6-3.1 8.4-7.5 9.5-4.4-1.1-7.5-4.9-7.5-9.5V6L12 3z" />
		<line x1="12" y1="3.5" x2="12" y2="20.5" />
	{:else if name === 'log-in'}
		<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
		<polyline points="10 16 14 12 10 8" />
		<line x1="4" y1="12" x2="14" y2="12" />
	{:else if name === 'log-out'}
		<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
		<polyline points="15 16 19 12 15 8" />
		<line x1="19" y1="12" x2="9" y2="12" />
	{:else if name === 'flask'}
		<path d="M9 3h6" />
		<path d="M10 3v5.5L5.2 17.6A2 2 0 0 0 7 20.5h10a2 2 0 0 0 1.8-2.9L14 8.5V3" />
		<line x1="7.5" y1="15" x2="16.5" y2="15" />
	{:else if name === 'discord'}
		<path
			d="M19.85 5.33A16.5 16.5 0 0 0 15.72 4a11.3 11.3 0 0 0-.52 1.07 15.2 15.2 0 0 0-4.4 0A11.3 11.3 0 0 0 10.28 4a16.5 16.5 0 0 0-4.13 1.33C3.52 9.28 2.8 13.13 3.16 16.92a16.7 16.7 0 0 0 5.05 2.57 12.6 12.6 0 0 0 1.08-1.76 10.7 10.7 0 0 1-1.7-.82c.14-.1.28-.21.41-.32a11.8 11.8 0 0 0 10 0c.13.11.27.22.41.32-.54.32-1.11.6-1.7.82.31.62.67 1.21 1.08 1.76a16.6 16.6 0 0 0 5.05-2.57c.42-4.4-.72-8.21-3-11.59ZM9.53 14.6c-.98 0-1.79-.91-1.79-2.02s.79-2.02 1.79-2.02c1 0 1.8.91 1.79 2.02 0 1.11-.79 2.02-1.79 2.02Zm4.94 0c-.98 0-1.79-.91-1.79-2.02s.79-2.02 1.79-2.02c1 0 1.8.91 1.79 2.02 0 1.11-.79 2.02-1.79 2.02Z"
		/>
	{:else if name === 'ebay'}
		<path
			d="M2.3 12.6c.15.95.8 1.5 1.75 1.5.72 0 1.22-.25 1.5-.68h1.2c-.4 1.12-1.38 1.78-2.75 1.78-1.85 0-3-1.2-3-3.1 0-1.92 1.18-3.15 2.98-3.15 1.82 0 2.88 1.25 2.88 3.2v.45H2.3Zm3.3-1.05c-.1-.88-.68-1.5-1.58-1.5-.85 0-1.45.58-1.62 1.5H5.6Z"
		/>
		<path
			d="M8.55 15H7.4V7.3h1.22v2.7c.42-.68 1.1-.98 1.92-.98 1.52 0 2.58 1.24 2.58 3.06 0 1.84-1.06 3.12-2.6 3.12-.85 0-1.52-.38-1.97-1.02V15Zm1.67-1.02c.98 0 1.63-.78 1.63-1.9 0-1.14-.65-1.92-1.63-1.92s-1.64.78-1.64 1.92c0 1.12.65 1.9 1.64 1.9Z"
		/>
		<path
			d="M17.2 14.12c-.4.68-1.1 1.08-1.98 1.08-1.22 0-2.02-.72-2.02-1.78 0-1.15.86-1.78 2.4-1.92l1.52-.14v-.28c0-.7-.5-1.1-1.32-1.1-.72 0-1.2.3-1.36.85h-1.15c.16-1.16 1.12-1.88 2.58-1.88 1.55 0 2.45.78 2.45 2.15V15h-1.12v-.88Zm-.08-1.78-1.32.12c-.9.08-1.36.38-1.36.94 0 .52.42.84 1.05.84.95 0 1.63-.6 1.63-1.42v-.48Z"
		/>
		<path
			d="M18.65 9.15h1.28l1.22 4.1 1.18-4.1h1.22l-2.05 6.32c-.42 1.24-.95 1.7-2.05 1.7h-.55v-1.05h.42c.55 0 .82-.22 1.02-.92l.14-.42-1.83-5.63Z"
		/>
	{:else if name === 'alert-triangle'}
		<path d="M12 3.5L21 19.5H3L12 3.5z" />
		<line x1="12" y1="9.5" x2="12" y2="14" />
		<circle cx="12" cy="16.8" r="0.7" fill="currentColor" stroke="none" />
	{:else if name === 'alert-circle'}
		<circle cx="12" cy="12" r="9" />
		<line x1="12" y1="8" x2="12" y2="13" />
		<circle cx="12" cy="16.2" r="0.7" fill="currentColor" stroke="none" />
	{:else if name === 'check-circle'}
		<circle cx="12" cy="12" r="9" />
		<polyline points="8.5 12.2 11 14.7 15.8 9.8" />
	{:else if name === 'x-circle'}
		<circle cx="12" cy="12" r="9" />
		<path d="M9.2 9.2l5.6 5.6m0-5.6l-5.6 5.6" />
	{:else if name === 'help-circle'}
		<circle cx="12" cy="12" r="9" />
		<path d="M9.5 9.3a2.6 2.6 0 0 1 5 1c0 1.6-2.5 2-2.5 3.4" />
		<circle cx="12" cy="16.6" r="0.7" fill="currentColor" stroke="none" />
	{:else if name === 'clock'}
		<circle cx="12" cy="12" r="9" />
		<polyline points="12 7.5 12 12 15.5 13.8" />
	{:else if name === 'rotate-ccw'}
		<path d="M4.5 10a8 8 0 1 1 1.6 7" />
		<polyline points="4 5.5 4.5 10.5 9.5 10" />
	{:else if name === 'refresh'}
		<path d="M20 11a8 8 0 0 0-14.2-4.8L4 8" />
		<polyline points="4 4 4 8 8 8" />
		<path d="M4 13a8 8 0 0 0 14.2 4.8L20 16" />
		<polyline points="20 20 20 16 16 16" />
	{:else if name === 'x'}
		<line x1="6" y1="6" x2="18" y2="18" />
		<line x1="18" y1="6" x2="6" y2="18" />
	{:else if name === 'check'}
		<polyline points="5 12.5 10 17.5 19 7.5" />
	{:else if name === 'check-double'}
		<polyline points="2.5 12.5 7 17 15 8" />
		<polyline points="9.5 15.5 11.5 17.5 21 8" />
	{:else if name === 'check-square'}
		<rect x="4" y="4" width="16" height="16" rx="2.5" />
		<polyline points="8.5 12.3 11 14.8 16 9.5" />
	{:else if name === 'filter'}
		<polygon points="3.5 5 20.5 5 14 12.8 14 19 10 17 10 12.8 3.5 5" />
	{:else if name === 'filter-x'}
		<path d="M3.5 5h17l-6.5 7.5V19l-4-2v-4.5L3.5 5z" />
		<path d="M16.5 15.5l4 4m0-4l-4 4" />
	{:else if name === 'arrow-up'}
		<line x1="12" y1="19" x2="12" y2="5" />
		<polyline points="6.5 10.5 12 5 17.5 10.5" />
	{:else if name === 'arrow-down'}
		<line x1="12" y1="5" x2="12" y2="19" />
		<polyline points="6.5 13.5 12 19 17.5 13.5" />
	{:else if name === 'arrow-left'}
		<line x1="19" y1="12" x2="5" y2="12" />
		<polyline points="10.5 6.5 5 12 10.5 17.5" />
	{:else if name === 'arrow-right'}
		<line x1="5" y1="12" x2="19" y2="12" />
		<polyline points="13.5 6.5 19 12 13.5 17.5" />
	{:else if name === 'sort-desc'}
		<line x1="7" y1="5" x2="7" y2="19" />
		<polyline points="4 16 7 19 10 16" />
		<line x1="13" y1="7" x2="17" y2="7" />
		<line x1="13" y1="12" x2="19" y2="12" />
		<line x1="13" y1="17" x2="21" y2="17" />
	{:else if name === 'trending-down'}
		<polyline points="21 16.5 13.5 9 9.5 13 3 6.5" />
		<polyline points="16 16.5 21 16.5 21 11.5" />
	{:else if name === 'sort-up'}
		<polygon points="7 14 12 8.5 17 14" fill="currentColor" stroke="none" />
	{:else if name === 'sort-down'}
		<polygon points="7 10 12 15.5 17 10" fill="currentColor" stroke="none" />
	{:else if name === 'loader'}
		<path d="M12 3a9 9 0 1 0 9 9" />
	{:else if name === 'crown'}
		<path d="M3.5 17.5L5.5 7.5L10 11.5L12 6L14 11.5L18.5 7.5L20.5 17.5H3.5Z" />
		<line x1="4" y1="20" x2="20" y2="20" />
	{:else if name === 'gem'}
		<polygon points="6.5 4.5 17.5 4.5 21 9.5 12 20 3 9.5 6.5 4.5" />
		<line x1="3" y1="9.5" x2="21" y2="9.5" />
		<polyline points="8.5 4.5 12 20 15.5 4.5" />
	{:else if name === 'ban'}
		<circle cx="12" cy="12" r="9" />
		<line x1="5.8" y1="5.8" x2="18.2" y2="18.2" />
	{:else if name === 'award'}
		<circle cx="12" cy="9.5" r="5.5" />
		<polyline points="8.8 14.2 7.5 21 12 18.8 16.5 21 15.2 14.2" />
	{:else if name === 'sliders'}
		<line x1="4" y1="7" x2="20" y2="7" />
		<line x1="4" y1="12" x2="20" y2="12" />
		<line x1="4" y1="17" x2="20" y2="17" />
		<circle cx="9" cy="7" r="2" fill="var(--color-bg-elevated, currentColor)" />
		<circle cx="15" cy="12" r="2" fill="var(--color-bg-elevated, currentColor)" />
		<circle cx="10" cy="17" r="2" fill="var(--color-bg-elevated, currentColor)" />
	{:else if name === 'store'}
		<path d="M3.5 9.5L5 4.5h14l1.5 5" />
		<path d="M3.5 9.5a2.8 2.8 0 0 0 5.6 0 2.8 2.8 0 0 0 5.8 0 2.8 2.8 0 0 0 5.6 0" />
		<path d="M5 12v7.5h14V12" />
		<path d="M10 19.5V15h4v4.5" />
	{:else if name === 'shop'}
		<rect x="4" y="10" width="16" height="9.5" rx="1" />
		<path d="M3 10l2-5.5h14l2 5.5H3z" />
		<line x1="9" y1="14.5" x2="15" y2="14.5" />
	{:else if name === 'id-card'}
		<rect x="3" y="5" width="18" height="14" rx="2" />
		<circle cx="8.5" cy="10.5" r="1.8" />
		<path d="M6 15.5a2.8 2.8 0 0 1 5 0" />
		<line x1="14" y1="10" x2="18.5" y2="10" />
		<line x1="14" y1="14" x2="17.5" y2="14" />
	{:else if name === 'lock'}
		<rect x="5" y="11" width="14" height="9.5" rx="2" />
		<path d="M8 11V8a4 4 0 0 1 8 0v3" />
	{:else if name === 'pie-chart'}
		<path d="M20.5 13A8.5 8.5 0 1 1 11 3.5V13h9.5z" />
		<path d="M14 3.5A8.5 8.5 0 0 1 20.5 10H14V3.5z" />
	{:else if name === 'line-chart'}
		<polyline points="3.5 4.5 3.5 19.5 20.5 19.5" />
		<polyline points="6.5 15.5 10.5 11.5 14 14 19.5 7.5" />
	{:else if name === 'activity'}
		<polyline points="3 12 7 12 9.5 5.5 14.5 18.5 17 12 21 12" />
	{:else if name === 'megaphone'}
		<path d="M4 13.5v-3a1 1 0 0 1 1-1h3.5L18 5.5v13l-9.5-4H5a1 1 0 0 1-1-1z" />
		<path d="M7.5 14.5l1.2 4.5" />
	{:else if name === 'trash'}
		<polyline points="4 7 20 7" />
		<path d="M9 7V4.5h6V7" />
		<path d="M6.5 7l1 13h9l1-13" />
		<line x1="10" y1="11" x2="10" y2="16.5" />
		<line x1="14" y1="11" x2="14" y2="16.5" />
	{:else if name === 'copy'}
		<rect x="9" y="9" width="11" height="11" rx="2" />
		<path d="M5 15H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 3h9a1.5 1.5 0 0 1 1.5 1.5V6" />
	{:else if name === 'edit'}
		<path d="M12 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V12" />
		<path d="M18.2 3.8a1.8 1.8 0 0 1 2.5 2.5L12 15l-3.5 1 1-3.5 8.7-8.7z" />
	{:else if name === 'more-vertical'}
		<circle cx="12" cy="5.5" r="1.35" fill="currentColor" stroke="none" />
		<circle cx="12" cy="12" r="1.35" fill="currentColor" stroke="none" />
		<circle cx="12" cy="18.5" r="1.35" fill="currentColor" stroke="none" />
	{:else if name === 'tag'}
		<path
			d="M12.5 4H5.5A1.5 1.5 0 0 0 4 5.5v7l7.8 7.8a1.5 1.5 0 0 0 2.1 0l6.4-6.4a1.5 1.5 0 0 0 0-2.1L12.5 4z"
		/>
		<circle cx="8.5" cy="8.5" r="1.1" fill="currentColor" stroke="none" />
	{:else if name === 'key'}
		<circle cx="8" cy="15" r="4" />
		<path d="M11 12 20 3" />
		<path d="m17 6 2.5 2.5" />
		<path d="m14.5 8.5 2 2" />
	{:else if name === 'plug'}
		<path d="M9 3v5" />
		<path d="M15 3v5" />
		<path d="M6 8h12v3a6 6 0 0 1-12 0V8Z" />
		<path d="M12 17v4" />
	{:else if name === 'plus'}
		<line x1="12" y1="5" x2="12" y2="19" />
		<line x1="5" y1="12" x2="19" y2="12" />
	{:else if name === 'sticky-note'}
		<path d="M5 4h14a1 1 0 0 1 1 1v10l-5 5H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
		<polyline points="15 20 15 15 20 15" />
	{:else if name === 'file-import'}
		<path
			d="M14 3.5H6.5A1.5 1.5 0 0 0 5 5v14a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8.5L14 3.5z"
		/>
		<polyline points="14 3.5 14 8.5 19 8.5" />
		<line x1="9" y1="14" x2="15" y2="14" />
		<polyline points="12.5 11.5 15 14 12.5 16.5" />
	{:else if name === 'file-csv'}
		<path
			d="M14 3.5H6.5A1.5 1.5 0 0 0 5 5v14a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V8.5L14 3.5z"
		/>
		<polyline points="14 3.5 14 8.5 19 8.5" />
		<line x1="8.5" y1="13" x2="15.5" y2="13" />
		<line x1="8.5" y1="16.5" x2="15.5" y2="16.5" />
		<line x1="12" y1="13" x2="12" y2="16.5" />
	{:else if name === 'sun'}
		<circle cx="12" cy="12" r="4" />
		<path
			d="M12 3v2m0 14v2M4.9 4.9l1.4 1.4m11.4 11.4l1.4 1.4M3 12h2m14 0h2M4.9 19.1l1.4-1.4m11.4-11.4l1.4-1.4"
		/>
	{:else if name === 'moon'}
		<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z" />
	{:else if name === 'monitor'}
		<rect x="3" y="4.5" width="18" height="12" rx="1.8" />
		<line x1="8.5" y1="20" x2="15.5" y2="20" />
		<line x1="12" y1="16.5" x2="12" y2="20" />
	{:else if name === 'skull'}
		<path d="M6 12a6 6 0 1 1 12 0c0 2.1-1 3.6-2 4.5V19H8v-2.5c-1-.9-2-2.4-2-4.5z" />
		<circle cx="9.5" cy="11.5" r="1.1" fill="currentColor" stroke="none" />
		<circle cx="14.5" cy="11.5" r="1.1" fill="currentColor" stroke="none" />
		<line x1="10.5" y1="16.5" x2="10.5" y2="19" />
		<line x1="13.5" y1="16.5" x2="13.5" y2="19" />
	{:else if name === 'dollar-circle'}
		<circle cx="12" cy="12" r="9" />
		<path
			d="M14.8 9.2c-.4-.9-1.4-1.4-2.8-1.4-1.5 0-2.5.7-2.5 1.8 0 2.4 5.2 1.4 5.2 4.3 0 1.2-1.1 2-2.7 2-1.5 0-2.6-.6-3-1.6"
		/>
		<line x1="12" y1="6.5" x2="12" y2="17.5" />
	{:else if name === 'package'}
		<polygon points="12 3 20 7.5 20 16.5 12 21 4 16.5 4 7.5 12 3" />
		<polyline points="4 7.5 12 12 20 7.5" />
		<line x1="12" y1="12" x2="12" y2="21" />
	{:else if name === 'zap'}
		<polygon points="13 3 5.5 13.5 12 13.5 11 21 18.5 10.5 12 10.5 13 3" />
	{:else if name === 'wave'}
		<polyline points="3 12 6.5 12 6.5 6.5 12 6.5 12 17.5 17.5 17.5 17.5 12 21 12" />
	{:else if name === 'sparkles'}
		<path d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6-5.6-1.9 5.6-1.9L12 3.5z" />
		<path d="M18.5 4.5v3m-1.5-1.5h3" />
	{:else if name === 'columns'}
		<rect x="3.5" y="4.5" width="17" height="15" rx="2" />
		<line x1="12" y1="4.5" x2="12" y2="19.5" />
		<line x1="3.5" y1="9.5" x2="20.5" y2="9.5" />
	{:else if name === 'timer'}
		<line x1="9.5" y1="3" x2="14.5" y2="3" />
		<circle cx="12" cy="13.5" r="7.5" />
		<line x1="12" y1="13.5" x2="15" y2="10.5" />
		<line x1="17.5" y1="6.5" x2="19" y2="8" />
	{:else if name === 'signal'}
		<line x1="5" y1="19" x2="5" y2="15" />
		<line x1="9.5" y1="19" x2="9.5" y2="12" />
		<line x1="14" y1="19" x2="14" y2="9" />
		<line x1="18.5" y1="19" x2="18.5" y2="5.5" />
	{:else if name === 'radar'}
		<path d="M12 12l5.5-5.5" />
		<circle cx="12" cy="12" r="8.5" />
		<circle cx="12" cy="12" r="4.5" />
		<circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
	{:else if name === 'play'}
		<polygon points="7 5 19 12 7 19 7 5" />
	{:else if name === 'pause'}
		<rect x="6" y="5" width="4" height="14" rx="1" />
		<rect x="14" y="5" width="4" height="14" rx="1" />
	{:else if name === 'percent'}
		<line x1="18.5" y1="5.5" x2="5.5" y2="18.5" />
		<circle cx="7.5" cy="7.5" r="2.2" />
		<circle cx="16.5" cy="16.5" r="2.2" />
	{:else if name === 'clipboard'}
		<rect x="5" y="5" width="14" height="16" rx="2" />
		<path d="M9 5V3.5h6V5" />
		<line x1="8.5" y1="11" x2="15.5" y2="11" />
		<line x1="8.5" y1="15" x2="13.5" y2="15" />
	{:else if name === 'send'}
		<polygon points="20.5 4 3.5 11 10.5 13.5 13 20.5 20.5 4" />
		<line x1="10.5" y1="13.5" x2="20.5" y2="4" />
	{:else if name === 'palette'}
		<path
			d="M12 3.5a8.5 8.5 0 1 0 0 17h1.2a2.2 2.2 0 0 0 1.6-3.7 1.8 1.8 0 0 1 1.3-3h1.4a3 3 0 0 0 3-3A7.3 7.3 0 0 0 12 3.5z"
		/>
		<circle cx="8" cy="10.5" r="1" fill="currentColor" stroke="none" />
		<circle cx="11.5" cy="7.8" r="1" fill="currentColor" stroke="none" />
		<circle cx="15.2" cy="9.2" r="1" fill="currentColor" stroke="none" />
	{:else if name === 'list-checks'}
		<polyline points="3.5 7.5 5 9 7.8 6" />
		<line x1="11" y1="7.5" x2="20.5" y2="7.5" />
		<polyline points="3.5 12.5 5 14 7.8 11" />
		<line x1="11" y1="12.5" x2="20.5" y2="12.5" />
		<polyline points="3.5 17.5 5 19 7.8 16" />
		<line x1="11" y1="17.5" x2="20.5" y2="17.5" />
	{:else if name === 'link'}
		<path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1.5 1.5" />
		<path d="M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1.5-1.5" />
	{:else if name === 'languages'}
		<line x1="4" y1="6.5" x2="13" y2="6.5" />
		<line x1="8.5" y1="4" x2="8.5" y2="6.5" />
		<path d="M11 6.5c-.6 3.5-2.8 6.4-6 8" />
		<path d="M6.5 9.5c1.2 1.8 2.8 3.3 4.8 4.4" />
		<path d="M13.5 19.5l3.2-8.5 3.3 8.5" />
		<line x1="14.7" y1="16.5" x2="18.8" y2="16.5" />
	{:else if name === 'hourglass'}
		<line x1="6" y1="3.5" x2="18" y2="3.5" />
		<line x1="6" y1="20.5" x2="18" y2="20.5" />
		<path d="M7.5 3.5v3.2a4.5 4.5 0 0 0 2.2 3.8L12 12l2.3-1.5a4.5 4.5 0 0 0 2.2-3.8V3.5" />
		<path d="M7.5 20.5v-3.2a4.5 4.5 0 0 1 2.2-3.8L12 12l2.3 1.5a4.5 4.5 0 0 1 2.2 3.8v3.2" />
	{:else if name === 'globe'}
		<circle cx="12" cy="12" r="9" />
		<ellipse cx="12" cy="12" rx="4" ry="9" />
		<line x1="3.3" y1="9.5" x2="20.7" y2="9.5" />
		<line x1="3.3" y1="14.5" x2="20.7" y2="14.5" />
	{:else if name === 'save'}
		<path d="M5 4h11l3.5 3.5V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" />
		<polyline points="8 4 8 9 14.5 9 14.5 4" />
		<rect x="7.5" y="13.5" width="9" height="6.5" />
	{:else if name === 'eye'}
		<path d="M2.5 12s3.8-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.8 6.5-9.5 6.5S2.5 12 2.5 12z" />
		<circle cx="12" cy="12" r="2.8" />
	{:else if name === 'euro'}
		<path d="M17.5 6.5a6.5 6.5 0 1 0 0 11" />
		<line x1="5" y1="10" x2="14.5" y2="10" />
		<line x1="5" y1="14" x2="14.5" y2="14" />
	{:else if name === 'mail'}
		<rect x="3.5" y="5.5" width="17" height="13" rx="2" />
		<polyline points="4 6.5 12 13 20 6.5" />
	{:else if name === 'droplet'}
		<path d="M12 3.5c3.8 4.8 6.5 8 6.5 11a6.5 6.5 0 1 1-13 0c0-3 2.7-6.2 6.5-11z" />
	{:else if name === 'cube'}
		<polygon points="12 3.5 19.5 7.8 19.5 16.2 12 20.5 4.5 16.2 4.5 7.8 12 3.5" />
		<polyline points="4.5 7.8 12 12 19.5 7.8" />
		<line x1="12" y1="12" x2="12" y2="20.5" />
	{:else if name === 'minimize'}
		<polyline points="4 10 10 10 10 4" />
		<polyline points="20 14 14 14 14 20" />
		<line x1="10" y1="10" x2="4" y2="4" />
		<line x1="14" y1="14" x2="20" y2="20" />
	{:else if name === 'rook'}
		<path d="M6 4.5h2.5v2h2.25v-2h2.5v2h2.25v-2H18v4l-2 2v6.5l1.5 2H6.5L8 17v-6.5l-2-2v-4z" />
		<line x1="5" y1="20.5" x2="19" y2="20.5" />
	{:else if name === 'target'}
		<circle cx="12" cy="12" r="8.5" />
		<circle cx="12" cy="12" r="4.5" />
		<circle cx="12" cy="12" r="1.2" fill="currentColor" stroke="none" />
	{:else if name === 'bell'}
		<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5H4.5L6 16.5z" />
		<path d="M10 18.5a2 2 0 0 0 4 0" />
	{:else}
		<circle cx="12" cy="12" r="8" />
	{/if}
</svg>

<style>
	.cot-icon {
		display: inline-block;
		width: 1em;
		height: 1em;
		vertical-align: -0.125em;
		flex-shrink: 0;
		overflow: visible;
	}

	.cot-icon.spin {
		animation: cot-icon-spin 1s linear infinite;
	}

	@keyframes cot-icon-spin {
		to {
			transform: rotate(360deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.cot-icon.spin {
			animation: none !important;
		}
	}
</style>
