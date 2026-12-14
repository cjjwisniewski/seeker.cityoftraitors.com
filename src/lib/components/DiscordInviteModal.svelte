<script lang="ts">
	import { createEventDispatcher } from 'svelte';
	import { sanitizeExternalUrl } from '$lib/utils/seekingUtils';
	import Modal from '$lib/components/ui/Modal.svelte';

	const DEFAULT_DISCORD_INVITE = 'https://discord.gg/a5Kyrfekxd';
	export let open = false;
	export let inviteUrl = DEFAULT_DISCORD_INVITE;

	$: safeInviteUrl =
		sanitizeExternalUrl(inviteUrl, DEFAULT_DISCORD_INVITE) || DEFAULT_DISCORD_INVITE;

	const dispatch = createEventDispatcher<{ close: void }>();

	function close() {
		dispatch('close');
	}
</script>

<Modal
	{open}
	title="Join the City of Traitors Discord"
	maxWidth="460px"
	zIndex={2000}
	onClose={close}
>
	<p class="invite-body">
		This link is a <strong>temporary invite</strong> to the City of Traitors Discord server. Once
		you arrive, please <strong>select a role</strong> in the server so your membership sticks permanently.
	</p>

	<svelte:fragment slot="footer">
		<button type="button" class="btn btn-secondary" on:click={close}>Cancel</button>
		<a
			href={safeInviteUrl}
			class="btn btn-primary"
			target="_blank"
			rel="noopener noreferrer"
			on:click={close}
		>
			<span>Continue to Discord</span>
		</a>
	</svelte:fragment>
</Modal>

<style>
	.invite-body {
		margin: 0;
		font-size: 0.94rem;
		line-height: 1.6;
		color: var(--color-text-secondary);
	}

	.invite-body strong {
		color: var(--color-text-primary);
	}
</style>
