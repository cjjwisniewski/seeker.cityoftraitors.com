<script>
	export let size = '2.5rem';
	export let className = '';
	// 'sm' for navbars/buttons (<~44px): heavier strokes, larger star cutout.
	// 'lg' for hero/branding (48px+): the original detailed version.
	export let variant = 'lg';
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	style="width: {size}; height: {size};"
	viewBox="0 0 100 100"
	fill="none"
	shape-rendering="geometricPrecision"
	class={className}
	aria-hidden="true"
>
	{#if variant === 'sm'}
		<!-- Small-size tuning: heavier strokes so lines survive at 24-44px -->
		<path
			d="M 58.5 89.14 A 42.5 42.5 0 1 0 41.5 89.14"
			stroke="currentColor"
			stroke-width="5"
			stroke-linecap="butt"
		/>
		<circle cx="50" cy="47.5" r="27.5" stroke="currentColor" stroke-width="5" />
		<line x1="50" y1="75" x2="50" y2="93" stroke="currentColor" stroke-width="5" />
		<!-- Hollow 4-point star (colorless mana symbol): larger cutout so it stays open when small -->
		<path
			fill="currentColor"
			fill-rule="evenodd"
			d="M 50 27.5 Q 55.5 42 70 47.5 Q 55.5 53 50 67.5 Q 44.5 53 30 47.5 Q 44.5 42 50 27.5 Z M 50 37.5 Q 53.2 44.3 60 47.5 Q 53.2 50.7 50 57.5 Q 46.8 50.7 40 47.5 Q 46.8 44.3 50 37.5 Z"
		/>
	{:else}
		<!-- Detailed version for 48px+ displays -->
		<path
			d="M 58 89.2 A 42 42 0 1 0 42 89.2"
			stroke="currentColor"
			stroke-width="3.6"
			stroke-linecap="butt"
		/>
		<circle cx="50" cy="48" r="26.5" stroke="currentColor" stroke-width="4.8" />
		<line x1="50" y1="74.5" x2="50" y2="92.5" stroke="currentColor" stroke-width="6.4" />
		<path
			fill="currentColor"
			fill-rule="evenodd"
			d="M 50 26.5 Q 55.5 42.5 71.5 48 Q 55.5 53.5 50 69.5 Q 44.5 53.5 28.5 48 Q 44.5 42.5 50 26.5 Z M 50 38.5 Q 53.2 44.8 59.5 48 Q 53.2 51.2 50 57.5 Q 46.8 51.2 40.5 48 Q 46.8 44.8 50 38.5 Z"
		/>
	{/if}
</svg>
