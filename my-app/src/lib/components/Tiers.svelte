<script lang="ts">
import { dndzone,TRIGGERS,type DndEvent } from 'svelte-dnd-action';
    type TierItem = {
        id: string;
        name: string;
        rank: 'S' | 'A' | 'B' | 'C' | 'D' | 'F' | 'unranked';
    };
    type Tier = {
        id: string;
        title: string;
        category: string;
        items: TierItem[];
        archived: boolean;
        color: string;
    };

    let { tier, onUpdate }: {
        tier: Tier;
        onUpdate: (tier: Tier) => Promise<void>;
    } = $props();

    const ranks = [
        { label: 'S', color: '#ff7f7f' },
        { label: 'A', color: '#ffbf7f' },
        { label: 'B', color: '#ffdf7f' },
        { label: 'C', color: '#ffff7f' },
        { label: 'D', color: '#bfff7f' },
        { label: 'F', color: '#7fbfff' }
    ] as const;
    type Rank=TierItem['rank']

    let previewByRank = $state<Partial<Record<Rank,TierItem[]>>>({});
    function itemsFor(rank: Rank) {
    return previewByRank[rank] ?? tier.items.filter((item) => item.rank === rank);
}

function previewDrop(rank: Rank, event: CustomEvent<DndEvent<TierItem>>) {

    previewByRank[rank] = event.detail.items;
}
function saveDrop(rank: Rank, event: CustomEvent<DndEvent<TierItem>>) {
    const { items, info } =event.detail;
    const itemIsInRow= items.some((item) =>item.id === info.id);

    if (info.trigger ===TRIGGERS.DROPPED_INTO_ANOTHER && !itemIsInRow){
        return;
    }
    
    previewByRank = {};

    const movedItem = tier.items.find((item) => item.id === info.id);
    if (!itemIsInRow || !movedItem || movedItem.rank === rank){
        return;
    }
    void onUpdate({
        ...tier,
        items: tier.items.map((item) =>
            item.id === movedItem.id ? { ...item, rank } : item
        )
    });
}

    
</script>
<div class="tier-board">
    {#each ranks as rank (rank.label)}
        <div class="tier-row">
            <div class="tier-label" style:background={rank.color}>
                {rank.label}
            </div>

            <div class="tier-items"  role="group" aria-label={`${rank.label} tier`}
               use:dndzone={{ items: itemsFor(rank.label), delayTouchStart: true }}
                onconsider={(event) => previewDrop(rank.label, event)}
                onfinalize={(event) => saveDrop(rank.label, event)}>

                {#each itemsFor(rank.label) as item (item.id)}
                    <div class="rank-item">{item.name}</div>
                {/each}
            </div>
        </div>
    {/each}
</div>
<section class="unranked-section">
    <div
        class="unranked-items"
        role="group"
        aria-label="Unranked items"
        use:dndzone={{ items: itemsFor('unranked'),delayTouchStart: true }}
        onconsider={(event) => previewDrop('unranked', event)}
        onfinalize={(event) => saveDrop('unranked', event)}
    >
        {#each itemsFor('unranked') as item (item.id)}
            <div class="rank-item">{item.name}</div>
        {/each}
    </div>
</section>

<style>
    .tier-board {
        display: flex;
        flex-direction: column;
        gap: 3px;
    }
    .tier-row {
        display: flex;
        min-height: 100px;
        gap: 3px;
    }
    .tier-label {
        display: flex;
        width: 100px;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        font-size: 24px;
        font-weight: 600;
    }
    .tier-items {
        display: flex;
        flex: 1;
        flex-wrap: wrap;
        background: #252525;
    }
    .unranked-section {
        margin-top: 24px;
    }
    .unranked-items {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        min-height: 100px;
        padding: 12px;
        border: 1px solid #ddd;
        border-radius: 4px;
    }
    .rank-item {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 12px;
        background: #edf2f8;
        color: #183153;
        border-radius: 4px;
    }
    .rank-item {
        cursor: grab;
        user-select: none;
    }

    .rank-item:active {
        cursor: grabbing;
    }

    .tier-items {
        align-items: flex-start;
        gap: 8px;
        padding: 8px;
    }

    .drag-over {
        outline: 2px dashed #7599bc;
        outline-offset: -2px;
    }
</style>