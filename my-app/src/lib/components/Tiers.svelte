<script lang="ts">
    type Tier = {
        id: string;
        title: string;
        category: string;
        items: string[];
        archived: boolean;
        color: string;
    };

    let { tier }: { tier: Tier } = $props();

    const ranks = [
        { label: 'S', color: '#ff7f7f' },
        { label: 'A', color: '#ffbf7f' },
        { label: 'B', color: '#ffdf7f' },
        { label: 'C', color: '#ffff7f' },
        { label: 'D', color: '#bfff7f' },
        { label: 'F', color: '#7fbfff' }
    ];
</script>
<div class="tier-board">
    {#each ranks as rank (rank.label)}
        <div class="tier-row">
            <div class="tier-label" style:background={rank.color}>
                {rank.label}
            </div>

            <div class="tier-items"></div>
        </div>
    {/each}
</div>
<section class="unranked-section">
    <div class="unranked-items">
        {#each tier.items as item}
            <div class="rank-item">{item}</div>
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
    .unranked-section h2 {
        font-size: 18px;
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
</style>