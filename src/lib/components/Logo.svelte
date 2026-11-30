<script>
	export let size = '2.5rem';
	export let className = '';
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	width={size}
	height={size}
	viewBox="0 0 100 100"
	fill="none"
	shape-rendering="geometricPrecision"
	class={className}
	aria-hidden="true"
>
	<!-- Outer open reticle ring -->
	<path
		d="M 58 89.2 A 42 42 0 1 0 42 89.2"
		stroke="currentColor"
		stroke-width="3.6"
		stroke-linecap="butt"
	/>
	<!-- Inner ring & vertical stem -->
	<circle cx="50" cy="48" r="26.5" stroke="currentColor" stroke-width="4.8" />
	<line x1="50" y1="74.5" x2="50" y2="92.5" stroke="currentColor" stroke-width="6.4" />
	<!-- Hollow 4-point Esper star -->
	<path
		fill="var(--color-etherium, currentColor)"
		fill-rule="evenodd"
		d="M 50 26.5 Q 55.5 42.5 71.5 48 Q 55.5 53.5 50 69.5 Q 44.5 53.5 28.5 48 Q 44.5 42.5 50 26.5 Z M 50 38.5 Q 53.2 44.8 59.5 48 Q 53.2 51.2 50 57.5 Q 46.8 51.2 40.5 48 Q 46.8 44.8 50 38.5 Z"
	/>
</svg>
