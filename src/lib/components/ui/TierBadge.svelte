<script lang="ts">
	import Icon from '$lib/components/Icon.svelte';
	import type { IconName } from '$lib/components/Icon.svelte';

	export let tier: string | null | undefined = 'Basic';

	$: normalized = String(tier || 'Basic').toLowerCase();
	$: displayLabel = tier || 'Basic';
	$: iconName = (
		normalized === 'legacy'
			? 'crown'
			: normalized === 'premium'
				? 'gem'
				: normalized === 'banned'
					? 'ban'
					: 'award'
	) as IconName;
</script>

<span class="tier-badge tier-{normalized}">
	<Icon name={iconName} />
	<span>{displayLabel}</span>
</span>
