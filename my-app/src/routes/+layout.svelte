<script lang="ts">
	import './layout.css';
	import { Button } from "#lib/components/ui/button/index.js";
	import favicon from '#lib/assets/192_192.png';
	import type { LayoutProps } from './$types';
	import { setContext } from 'svelte';
	import { authClient } from '#lib/auth.client.ts';
	import { goto } from '$app/navigation';
	const session = authClient.useSession();

	let { data, children }: LayoutProps = $props();

</script>

<svelte:head><link rel="icon" type="image/png" href={favicon} /></svelte:head>

<main>
	{@render children()}
</main>

<style>
	main {
		display: flex;
		justify-content: center;
	}
</style>
