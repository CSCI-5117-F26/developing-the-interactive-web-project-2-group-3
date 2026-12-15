<script lang="ts">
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
    let rankedItems = $state<TierItem[]>(tier.items.map((item) => ({ ...item })));
    let draggedItemId = $state<string | null>(null);
    let hoveredRank = $state<string | null>(null);

    function startDrag(event: DragEvent, id: string){
        draggedItemId = id;
        event.dataTransfer?.setData('text/plain', String(id));
    }

    function dragOver(event: DragEvent, rank: string) {
        event.preventDefault();
        hoveredRank = rank;
    }
    function dropItem(event: DragEvent, rank: TierItem['rank']) {
        event.preventDefault();
        if (draggedItemId === null) return;
        rankedItems = rankedItems.map((item) => item.id === draggedItemId ? { ...item, rank } :item);
        onUpdate({...tier, items: rankedItems});
        endDrag();
    }
    function endDrag() {
        draggedItemId = null;
        hoveredRank = null;
    }
</script>
<div class="tier-board">
    {#each ranks as rank (rank.label)}
        <div class="tier-row">
            <div class="tier-label" style:background={rank.color}>
                {rank.label}
            </div>

            <div class="tier-items" class:drag-over={hoveredRank === rank.label} role="group" aria-label={`${rank.label} tier`}
                ondragover={(event) => dragOver(event, rank.label)}
                ondrop={(event) => dropItem(event, rank.label)}>

                {#each rankedItems.filter(item => item.rank === rank.label) as item (item.id)}
                    <div class="rank-item" draggable="true" role="group" ondragstart={(event) => startDrag(event, item.id)} ondragend={endDrag}>
                        {item.name}
                    </div>
                {/each}
            </div>
        </div>
    {/each}
</div>
<section class="unranked-section">
    <div
        class="unranked-items"
        class:drag-over={hoveredRank === 'unranked'}
        role="group"
        aria-label="Unranked items"
        ondragover={(event) => dragOver(event, 'unranked')}
        ondrop={(event) => dropItem(event, 'unranked')}
    >
        {#each rankedItems.filter(item => item.rank === 'unranked') as item (item.id)}
            <div
                class="rank-item"
                draggable="true"
                role="group"
                ondragstart={(event) => startDrag(event, item.id)}
                ondragend={endDrag}
            >
                {item.name}
            </div>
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