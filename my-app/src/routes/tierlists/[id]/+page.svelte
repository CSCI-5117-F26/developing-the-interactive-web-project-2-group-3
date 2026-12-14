<script lang="ts">
    import { page } from '$app/state';
    import { getContext } from 'svelte';
    import Board from '#lib/components/Tiers.svelte';

    type Tier = {
        id: string;
        title: string;
        category: string;
        items: string[];
        archived: boolean;
        color: string;
    };

    const workspace = getContext<{
        tiers: Tier[];
    }>('workspace');

    const tier = $derived(
        workspace.tiers.find((tier) => tier.id === page.params.id)
    );
</script>

<main>
    <a href="/tierlists">← Back to dashboard</a>

    {#if tier}
        <h1>{tier.title}</h1>
        <p>Category: {tier.category}</p>

        <Board {tier} />
    {:else}
        <h1>Tier list not found</h1>
    {/if}
</main>