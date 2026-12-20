<script>
    import ItemImagePicker from './ItemImagePicker.svelte';
    import { newItem } from '#lib/tierItems.ts';
    let { tier, onEdit, onArchive, onUpdate } = $props();
    let imageBusy = $state(false);
    let imageDraft = $state('');
    let imageName = $state('');
    let itemDraft = $state('');
    function addItem(event) {
        event.preventDefault();
        const text = itemDraft.trim() || (imageDraft ? imageName : '');
        if (imageBusy || !text) return;
        onUpdate({
            ...tier,
            items: [...tier.items, newItem(tier.items, text, imageDraft || undefined)]
        });

        itemDraft = '';
        imageDraft = '';
        imageName = '';
    }

    function deleteItem(index) {
        onUpdate({
            ...tier,
            items: tier.items.filter((_, i) => i !== index)
        });
    }

    function moveItem(index, direction) {
        const items = [...tier.items];
        const destination = index + direction;

        if (destination < 0 || destination >= items.length) return;

        [items[index], items[destination]] =
            [items[destination], items[index]];

        onUpdate({ ...tier, items });
    }
</script>
<article class="tier-card">
    <div class="card-topline">
        <span class="tier-category category-{tier.color}">{tier.category}</span>
        <div class="card-actions">
            <button
                class="archive-button"
                data-tooltip="Edit"
                aria-label={`Edit ${tier.title}`}
                onclick={() => onEdit(tier)}
            >
                <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
                </svg>
            </button>
            <button
                class="archive-button"
                data-tooltip={tier.archived ? 'Unarchive' : 'Archive'}
                aria-label={`${tier.archived ? 'Unarchive' : 'Archive'} ${tier.title}`}
                onclick={() => onArchive(tier.id)}
            >
                {#if tier.archived}
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M4 7h16v13H4zM3 4h18v3H3zM9 12h6" />
                    </svg>
                {:else}
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M4 7h16v13H4zM3 4h18v3H3zM9 12h6M8 3l2 2m4-2 2 2" />
                    </svg>
                {/if}
            </button>
        </div>
    </div>
    <h2>{tier.title}</h2>
    <div class="items-count">{tier.items.length} ranked {tier.items.length === 1 ? 'item' : 'items'}</div>

    <ol class="ranked-items">
        {#each tier.items.slice(0, 5) as item, index (item.id)}
            <li>
                <span class="rank-number">{String(index + 1).padStart(2, '0')}</span>
                {#if item.image}
                    <img class="thumbnail" src={item.image} alt={item.name} draggable="false" />
                {:else}
                    <span class="item-name">{item.name}</span>
                {/if}
                <div class="rank-controls">
                    <button
                        aria-label={`Move ${item.name} up`}
                        disabled={index === 0}
                        onclick={() => moveItem(index, -1)}
                    >↑</button>
                    <button
                        aria-label={`Move ${item.name} down`}
                        disabled={index === tier.items.length - 1}
                        onclick={() => moveItem(index, 1)}
                    >↓</button>
                    <button
                        class="delete-item-button"
                        aria-label={`Delete ${item.name}`}
                        title={`Delete ${item.name}`}
                        onclick={() => deleteItem(index)}
                    >×</button>
                </div>
            </li>
        {/each}
    </ol>

    <form class="add-item-form" onsubmit={addItem}>
        <span class="item-plus">+</span>
        <input
            bind:value={itemDraft}
            placeholder={imageName || 'Add an item...'}
            aria-label={`Add an item to ${tier.title}`}
        />
        <ItemImagePicker bind:image={imageDraft} bind:filename={imageName} bind:busy={imageBusy} />
        <button disabled={imageBusy || (!itemDraft.trim() && !imageDraft)} type="submit" aria-label={`Add item to ${tier.title}`}>↵</button>
    </form>
    <a href={`/tierlists/${tier.id}`} class="view-tier-button">View tier list →</a>
</article>

<style>
    .tier-card {
        min-width: 0;
		padding: 17px 17px 13px;
		border: 1px solid #e9e7df;
		border-radius: 9px;
		background: #fffefa;
		box-shadow: 0 2px 6px #30302006;
		transition:
			border-color 160ms ease,
			box-shadow 160ms ease,
			transform 160ms ease;
    }

    .tier-card:hover {
		transform: translateY(-2px);
		border-color: #dcd9ce;
		box-shadow: 0 7px 18px #3030200c;
	}

    .card-topline {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    .card-actions {
        display: flex;
        align-items: center;
        gap: 2px;
    }

    .tier-category {
        padding: 4px 7px;
        border-radius: 2px;
        font-size: 9px;
        font-weight: 650;
    }

    .category-coral {
        background: #f9eee8;
        color: #ad6d56;
    }

    .category-blue {
        background: #edf2f7;
        color: #64819d;
    }

    .category-purple {
        background: #f1edf6;
        color: #85719e;
    }

    .category-pink {
        background: #f7edf0;
        color: #a26d7f;
    }

    .category-green {
        background: #edf3ec;
        color: #648265;
    }

    .category-yellow {
        background: #f7f1e4;
        color: #9d8150;
    }

    .archive-button {
        position: relative;
        display: grid;
        width: 27px;
        height: 27px;
        place-items: center;
        border: 0;
        border-radius: 5px;
        background: transparent;
        color: #a0a097;
        cursor: pointer;
    }

    .archive-button::after {
        position: absolute;
        top: calc(100% + 6px);
        right: 0;
        z-index: 5;
        padding: 5px 8px;
        border-radius: 5px;
        background: #252720;
        color: #fff;
        content: attr(data-tooltip);
        font-size: 10px;
        font-weight: 600;
        line-height: 1.2;
        white-space: nowrap;
        opacity: 0;
        pointer-events: none;
        transform: translateY(-3px);
        transition:
            opacity 120ms ease,
            transform 120ms ease;
        visibility: hidden;
    }

    .archive-button:hover::after,
    .archive-button:focus-visible::after {
        opacity: 1;
        transform: translateY(0);
        visibility: visible;
    }

    .archive-button:hover {
        background: #f3f2ec;
        color: #53564b;
    }

    .archive-button svg {
        width: 15px;
        height: 15px;
        stroke: currentColor;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-width: 1.5;
    }

    .tier-card h2 {
        overflow: hidden;
        margin: 10px 0 3px;
        font-family: Arial, Helvetica, sans-serif;
        font-size: 16px;
        font-weight: 600;
        letter-spacing: 0;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .items-count {
        color: #777;
        font-size: 9px;
    }

    .ranked-items {
        display: grid;
        gap: 0;
        margin: 12px 0 8px;
        padding: 0;
        list-style: none;
    }

    .ranked-items li {
        display: flex;
        min-height: 31px;
        align-items: center;
        gap: 9px;
        border-bottom: 1px solid #eee;
    }

    .rank-number {
        width: 19px;
        color: #183153;
        font: 9px ui-monospace, monospace;
    }

    .thumbnail { margin-right: auto; width: 26px; height: 26px; object-fit: cover; border-radius: 4px; }

    .item-name {
        overflow: hidden;
        flex: 1;
        color: #55574e;
        font-size: 10px;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .rank-controls {
        display: flex;
        gap: 2px;
        opacity: 0;
        transition: opacity 120ms ease;
    }

    .ranked-items li:hover .rank-controls,
    .rank-controls:focus-within {
        opacity: 1;
    }

    .rank-controls button {
        display: grid;
        width: 18px;
        height: 18px;
        place-items: center;
        border: 0;
        border-radius: 3px;
        background: #f4f3ee;
        color: #64665c;
        font-size: 11px;
        cursor: pointer;
        box-shadow: none;
    }

    .rank-controls button:disabled {
        color: #d2d1c9;
        cursor: default;
    }

    .rank-controls button:hover {
        background: #edf2f8;
        color: #183153;
    }

    .rank-controls .delete-item-button {
        margin-left: 3px;
        color: #a77a70;
        font-size: 15px;
    }

    .rank-controls .delete-item-button:hover {
        background: #f7eae6;
        color: #a34f3e;
    }

    .add-item-form {
        display: flex;
        flex-wrap: wrap;
        min-height: 32px;
        align-items: center;
        gap: 7px;
        margin-top: 5px;
        padding: 0 7px;
        border: 1px dashed #ddd;
        border-radius: 3px;
        color: #a1a198;
        box-shadow: none;
    }

    .add-item-form:focus-within {
        border-color: #557398;
        background: #fff;
        box-shadow: 0 0 0 2px #18315318;
    }

    .item-plus {
        font-size: 15px;
        color: #183153;
    }

    .add-item-form input {
        flex: 1 1 80px;
        min-width: 0;
        border: 0;
        outline: 0;
        background: transparent;
        color: #42443c;
        font-size: 10px;
    }

    .add-item-form input::placeholder {
        color: #aaa99f;
    }

    .add-item-form button {
        width: 20px;
        height: 21px;
        flex: 0 0 20px;
        border: 0;
        border-radius: 4px;
        background: transparent;
        color: #aaa99f;
        font-size: 13px;
        cursor: pointer;
    }

    .add-item-form button:hover {
        background: #edf2f8;
        color: #183153;
    }
    .view-tier-button {
        display: block;
        margin-top: 12px;
        padding: 9px 12px;
        border: 1px solid #ddd;
        border-radius: 4px;
        color: #183153;
        font-size: 12px;
        font-weight: 600;
        text-align: center;
        text-decoration: none;
    }

    .view-tier-button:hover {
        background: #edf2f8;
        border-color: #183153;
    }

    @media (max-width: 520px) {
        .tier-card {
            padding: 16px;
        }

        .rank-controls {
            opacity: 1;
        }
    }
</style>