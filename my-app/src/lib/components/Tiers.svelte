<script lang="ts">
    import { uploadPreview } from '#lib/itemImage.ts';
    import ItemImagePicker from './ItemImagePicker.svelte';
import { type TierItem, newItem, rowItems, reorderRow } from '#lib/tierItems.ts';
import { dndzone,TRIGGERS,type DndEvent } from 'svelte-dnd-action';
import { onMount, tick } from 'svelte';
import interact from 'interactjs';
    type Tier = {
        id: string;
        title: string;
        category: string;
        items: TierItem[];
        archived: boolean;
        color: string;
    };

    let { tier, onUpdate, notExportItem = false}: {
        tier: Tier;
        onUpdate: (tier: Tier) => Promise<void>;
        notExportItem: boolean;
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

    let original = $state<File>();
    let uploading = $state(false);
    let uploadError = $state('');
    let imageBusy = $state(false);
    let itemDraft = $state('');
    let imageDraft = $state('');
    let imageName = $state('');

  
    const activeDrags = $state<Record<string, {
        itemId: string;
        name: string;
        image?: string;
        x: number;
        y: number;
        offsetX: number;
        offsetY: number;
        target?: Rank;
        beforeId?: string;
    }>>({});
    


// The drag library mutates its temporary placeholder after the drag starts.
let previewByRank = $state.raw<Partial<Record<Rank, TierItem[]>>>({});

function uniqueItems(items: TierItem[]) {
    const seen = new Set<string>();
    return items.filter(item => {
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
    });
}
function itemsFor(rank: Rank) {
    const preview = previewByRank[rank];
    if (preview) return uniqueItems(preview);
    const row = rowItems(tier.items, rank);
    for (const drag of Object.values(activeDrags)) {
        if (drag.target !== rank) continue;
        const item = tier.items.find(entry => entry.id === drag.itemId);
        if (!item) continue;
        const old = row.findIndex(entry => entry.id === item.id);
        if (old >= 0) row.splice(old, 1);
        const index = row.findIndex(entry => entry.id === drag.beforeId);
        row.splice(index < 0 ? row.length : index, 0, item);
    }
    return uniqueItems(row);
}

// Keep the original drag handle mounted while a cross-row preview is visible.
function hiddenSource(item: TierItem, rank: Rank) {
    const drag = activeDrags[item.id];
    return drag?.target !== undefined && drag.target !== rank;
}

function previewPointer(drag: (typeof activeDrags)[string]) {
    // Track the center of the visible tile, even when grabbed near an edge.
    const x = drag.x + (drag.image ? 40 - drag.offsetX : 0);
    const y = drag.y + (drag.image ? 40 - drag.offsetY : 0);
    const zone = document.elementFromPoint(drag.x, drag.y)?.closest<HTMLElement>('[data-rank]');
    const rank = zone?.dataset.rank as Rank | undefined;
    if (!zone || !rank) {
        drag.target = undefined;
        drag.beforeId = undefined;
        return;
    }
    const cards = Array.from(zone.querySelectorAll<HTMLElement>(':scope > [data-item-id]'))
        .filter(card => card.offsetWidth > 0);
    // Hit-test the final layout, independent of the slide animation.
    const bounds = zone.getBoundingClientRect();
    const boxes = cards.map(card => new DOMRect(
        bounds.left + zone.clientLeft + card.offsetLeft,
        bounds.top + zone.clientTop + card.offsetTop,
        card.offsetWidth, card.offsetHeight
    ));
    const slotIndex = cards.findIndex(card => card.dataset.itemId === drag.itemId);
    const slot = boxes[slotIndex];
    if (drag.target === rank && slot && x >= slot.left && x <= slot.right &&
        y >= slot.top && y <= slot.bottom) return;
    const distance = (box: DOMRect) => Math.max(box.top - y, y - box.bottom, 0);
    const line = boxes.reduce<DOMRect | undefined>((best, box) =>
        !best || distance(box) < distance(best) ? box : best, undefined);
    // Entering a neighbour from either side should push it out of the way.
    const index = line ? boxes.findIndex((box, i) => {
        if (box.top >= line.bottom) return true;
        if (box.bottom <= line.top) return false;
        const threshold = slotIndex < 0 ? (i === 0 ? 0.8 : 0.55) : i < slotIndex ? 0.8 : 0.2;
        return x < box.left + box.width * threshold;
    }) : -1;
    // Anchor to a stationary item so two fingers can move independently.
    const before = cards.slice(index < 0 ? cards.length : index)
        .find(card => !activeDrags[card.dataset.itemId!]);
    drag.target = rank;
    drag.beforeId = before?.dataset.itemId;
}

function saveOrder(rank: Rank, items: TierItem[]) {
    const current = rowItems(tier.items, rank);
    if (current.length === items.length && current.every((entry, i) => entry.id === items[i].id)) return;
    void onUpdate({ ...tier, items: reorderRow(tier.items, rank, items) });
}

let useInteractForTouch = $state(false);
onMount(() => {
    // The export copy must not register a second set of touch listeners.
    if (!notExportItem) return;
    useInteractForTouch = window.matchMedia('(pointer: coarse)').matches;
    interact.maxInteractions(2);

    const board = document.getElementById('tierboard')!;
    // Interact handles pointer movement. Keep dndzone for keyboard sorting.
    function skipMouseDrag(event: MouseEvent) {
        if (event.target instanceof Element && event.target.closest('.rank-item')) {
            event.stopPropagation();
        }
    }
    board.addEventListener('mousedown', skipMouseDrag, true);

    function refreshPreviews() {
        let changed = false;
        for (const drag of Object.values(activeDrags)) {
            const { target, beforeId } = drag;
            previewPointer(drag);
            if (target !== drag.target || beforeId !== drag.beforeId) changed = true;
        }
        if (!changed || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const siblings = Array.from(board.querySelectorAll<HTMLElement>('[data-item-id]'))
            .filter(card => !activeDrags[card.dataset.itemId!] && card.offsetWidth)
            .map(card => ({ card, from: card.getBoundingClientRect() }));
        void tick().then(() => {
            for (const { card, from } of siblings) {
                if (!card.isConnected || activeDrags[card.dataset.itemId!]) continue;
                const to = card.getBoundingClientRect();
                const dx = from.left - to.left;
                const dy = from.top - to.top;
                if (dx || dy) card.animate([
                    { translate: `${dx}px ${dy}px` }, { translate: '0 0' }
                ], { duration: 115, easing: 'ease-out' });
            }
        });
    }

    const cards = interact('#tierboard .rank-item.touch-drag-handle').draggable({
        autoScroll: { enabled: true, container: window, margin: 60, speed: 450 },
        max: 2,
        maxPerElement:1,
        ignoreFrom: '.delete-item',
        listeners: {
            start(event) {
                const itemId = (event.target as HTMLElement).dataset.itemId;
                const item = tier.items.find((item) =>item.id ===itemId);

                if (!item) 
                    return;
                draggedImages.add(item.id);
                const rect = (event.target as HTMLElement).getBoundingClientRect();
                activeDrags[item.id] = {
                    offsetX: event.clientX - rect.left,
                    offsetY: event.clientY - rect.top,
                    itemId: item.id,
                    name: item.name,
                    image: item.image,
                    x: event.clientX,
                    y: event.clientY
                };
                refreshPreviews();
            },
            move(event) {
                const id = (event.target as HTMLElement).dataset.itemId;
                const drag = id && activeDrags[id];
                if (!drag) return;
                drag.x = event.clientX;
                drag.y = event.clientY;
                refreshPreviews();
            },
            end(event) {
                const id = (event.target as HTMLElement).dataset.itemId;
                if (!id || !activeDrags[id]) return;
                const rank = activeDrags[id].target;
                const row = rank && itemsFor(rank).filter(entry =>
                    entry.id === id || entry.rank === rank);
                delete activeDrags[id];
                if (rank && row) saveOrder(rank, row);
            }
        }
    });

    window.addEventListener('scroll', refreshPreviews, { passive: true });
    return () => {
        board.removeEventListener('mousedown', skipMouseDrag, true);
        window.removeEventListener('scroll', refreshPreviews);
        cards.unset();
    };
});

function previewDrop(rank: Rank, event: CustomEvent<DndEvent<TierItem>>) {

    draggedImages.add(String(event.detail.info.id));
    previewByRank = { ...previewByRank, [rank]: event.detail.items };
}
function saveDrop(rank: Rank, event: CustomEvent<DndEvent<TierItem>>) {
    const { items, info } = event.detail;
    previewByRank = {};
   
    if (info.trigger !== TRIGGERS.DROPPED_INTO_ZONE) 
        return;

    // The library replaces its preview slot with the dragged item on finalize.
    if (items.some(item => item.id === info.id)) saveOrder(rank, uniqueItems(items));
}

async function addItem(event: SubmitEvent) {
    event.preventDefault();

    const name = itemDraft.trim() || (imageDraft ? imageName : '');
    if (imageBusy || uploading || !name) return;

    const item = newItem(tier.items, name, imageDraft || undefined);
    uploading = true;
    uploadError = '';
    try {
        if (original) item.previewId = await uploadPreview(original);
        await onUpdate({ ...tier, items: [...tier.items, item] });
        original = undefined;
        itemDraft = '';
        imageDraft = '';
        imageName = '';
    } catch {
        uploadError = 'Could not save image. Please retry.';
    } finally {
        uploading = false;
    }
}

async function deleteItem(target: TierItem) {
    const label = target.image ? 'this image' : `“${target.name}”`;
    if (!window.confirm(`Delete ${label} from the tier list? This cannot be undone.`)) return;

    await onUpdate({
        ...tier,
        items: tier.items.filter((item) => item.id !== target.id)
    });
}

    
    let viewer: HTMLDialogElement;
    let selected = $state<TierItem>();
    const draggedImages = new Set<string>();

    function showImage(event: MouseEvent, item: TierItem) {
        if (event.detail && draggedImages.has(item.id)) return;
        selected = item;
        viewer.showModal();
    }
</script>



{#snippet thumbnail(item: TierItem)}
    <button type="button" class="zoom" aria-label={`View full image: ${item.name}`}
        onpointerdown={() => draggedImages.delete(item.id)}
        onclick={(event) => showImage(event, item)}>
        <img class="item-image" src={item.image} alt={item.name} draggable="false" />
    </button>
{/snippet}

<dialog bind:this={viewer} aria-label="Image preview" onclose={() => selected = undefined}>
    {#if selected?.image}
        <button type="button" class="dismiss" aria-label="Close preview" onclick={() => viewer.close()}>
            <img src={selected.previewId ? `/api/item-images?id=${selected.previewId}` : selected.image}
                alt={selected.name}
                onerror={(event) => {
                    if (event.currentTarget instanceof HTMLImageElement && selected?.image && event.currentTarget.src !== selected.image) {
                        event.currentTarget.src = selected.image;
                    }
                }} />
            <span aria-hidden="true">×</span>
        </button>
    {/if}
</dialog>
<div class="tier-board">
    {#each ranks as rank (rank.label)}
        <div class="tier-row">
            <div class="tier-label" style:background={rank.color}>
                {rank.label}

            </div>

            <div class="tier-items" data-rank={rank.label}   role="group" aria-label={`${rank.label} tier`}
               use:dndzone={{ items: itemsFor(rank.label), delayTouchStart: true, useCursorForDetection: true, dragDisabled: useInteractForTouch }}
                onconsider={(event) =>previewDrop(rank.label, event)}
                onfinalize={(event)=> saveDrop(rank.label,event)}>

                {#each itemsFor(rank.label) as item (item.id)}
                    <div class="rank-item touch-drag-handle" class:image-only={!!item.image}
                    data-item-id={item.id}
                    class:hidden-source={hiddenSource(item, rank.label)}
                    class:touch-dragging={!!activeDrags[item.id]}>
                        {#if item.image}
                            {@render thumbnail(item)}
                        {:else}
                            <span class="text-item">{item.name}</span>
                        {/if}
                        <button class="delete-item"
                            type="button"
                            aria-label={`Delete ${item.name}`}

                            onclick={() => deleteItem(item)}
                        >×</button>
                    </div>
                {/each}
            </div>
        </div>
    {/each}
</div>

<section class="unranked-section">
    <div
        class="unranked-items"
        data-rank="unranked"
        role="group"
        aria-label="Unranked items"
        use:dndzone={{ items: itemsFor('unranked'),delayTouchStart: true, useCursorForDetection: true, dragDisabled: useInteractForTouch }}
        onconsider={(event) =>previewDrop('unranked',event)}
        onfinalize={(event)=>saveDrop('unranked',event)}
    >
        {#each itemsFor('unranked') as item (item.id)}
            <div class="rank-item touch-drag-handle" class:image-only={!!item.image}
                        data-item-id={item.id}
                    class:hidden-source={hiddenSource(item, 'unranked')}
                    class:touch-dragging={!!activeDrags[item.id]}
                        aria-label={`Drag ${item.name}`}
                >
                {#if item.image}
                    {@render thumbnail(item)}
                {:else}
                    <span class="text-item">{item.name}</span>
                {/if}
                <button class="delete-item"
                    type="button"
                    aria-label={`Delete ${item.name}`}
                    onclick={() => deleteItem(item)}
            >×</button>
            </div>
        {/each}
    </div>
</section>

{#each Object.values(activeDrags) as drag (drag.itemId)}
    <div
        class="rank-item" class:image-only={!!drag.image}
        aria-hidden="true"
        style="position: fixed; margin: 0; z-index: 1000; pointer-events: none; opacity: 0.85;"
        style:left={`${drag.x - drag.offsetX}px`}
        style:top={`${drag.y - drag.offsetY}px`}
    >
        {#if drag.image}
            <img class="item-image" src={drag.image} alt="" draggable="false" />
        {:else}
            <span class="text-item">{drag.name}</span>
        {/if}
    </div>
{/each}

{#if notExportItem}
    <form class="add-item-form" onsubmit={addItem}>
        <input
            bind:value={itemDraft}
            disabled={uploading}
            placeholder={imageName || 'Add an item...'}
            aria-label="Add an item"
        />

        {#if uploading}
            <span role="status">Uploading…</span>
        {:else}
            <ItemImagePicker bind:original bind:image={imageDraft} bind:filename={imageName} bind:busy={imageBusy} />
        {/if}
        {#if uploadError}<span role="alert">{uploadError}</span>{/if}
        <button type="submit" disabled={uploading || imageBusy || (!itemDraft.trim() && !imageDraft)}>Add item</button>
    </form>
{/if}

<style>
    .zoom {
        display: block;
        padding: 0;
        border: 0;
        background: transparent;
        cursor: grab;
    }

    dialog {
        width: 100vw;
        height: 100dvh;
        max-width: none;
        max-height: none;
        margin: auto;
        padding: 0;
        border: 0;
        background: transparent;
    }

    dialog::backdrop { background: rgb(0 0 0 / 80%); }

    .dismiss {
        position: absolute;
        inset: 0;
        display: grid;
        place-items: center;
        cursor: zoom-out;
        background: transparent;
        border: 0;
    }

    .dismiss img {
        width: min(94vw, 1920px);
        height: 90dvh;
        object-fit: contain;
    }

    .dismiss span {
        position: absolute;
        top: 16px;
        right: 16px;
        font-size: 32px;
        color: white;
    }

    .touch-drag-handle {
        touch-action: none;
    }
    /* Keep the image as the pointer target: svelte-dnd-action skips nested buttons. */
    .item-image {
        width: 80px;
        height: 80px;
        object-fit: cover;
        border-radius: 6px;
    }

    .tier-board {
        display: flex;
        flex-direction: column;
        gap: 4px;
        overflow: hidden;
        border: 1px solid #d7dde5;
        border-radius: 8px;
        background: #d7dde5;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
    }
    .tier-row {
        display: flex;
        min-height: 92px;
        gap: 4px;
    }
    .tier-label {
        display: flex;
        width: 88px;
        flex-shrink: 0;
        align-items: center;
        justify-content: center;
        border-right: 1px solid rgba(15, 23, 42, 0.12);
        color: #172033;
        font-size: 28px;
        font-weight: 800;
        text-shadow: 0 1px rgba(255, 255, 255, 0.35);
    }
    .tier-items, .unranked-items {
        position: relative;
    }
    .tier-items {
        display: flex;
        flex: 1;
        flex-wrap: wrap;
        background: #f8fafc;
    }
    .unranked-section {
        margin-top: 16px;
    }
    .unranked-items {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        min-height: 84px;
        padding: 10px;
        border: 1px solid #d7dde5;
        border-radius: 8px;
        background: #fff;
    }
    .rank-item {
        position: relative;
        display: flex;
        width: fit-content;
        min-width: 0;
        min-height: 48px;
        max-width: 100%;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
        box-sizing: border-box;
        color: #183153;
        font-weight: 600;
        transition: transform 150ms ease;
    }

    .rank-item:not(.image-only) .text-item {
        display: flex;
        min-height: 48px;
        align-items: center;
        box-sizing: border-box;
        padding: 10px 12px;
        border: 1px solid #cbd3df;
        border-radius: 6px;
        background: #fff;
        box-shadow: 0 1px 3px rgba(15, 23, 42, 0.10);
        transition: border-color 150ms ease, box-shadow 150ms ease;
    }

    .rank-item:not(.image-only):hover .text-item,
    .rank-item:not(.image-only):focus-within .text-item {
        border-color: #aab6c5;
        box-shadow: 0 3px 8px rgba(15, 23, 42, 0.12);
    }

    .rank-item:hover,
    .rank-item:focus-within {
        transform: translateY(-1px);
    }

    .rank-item:not(.image-only) button {
        position: absolute;
        z-index: 2;
        top: -12px;
        right: -12px;
        display: grid;
        width: 24px;
        height: 24px;
        place-items: center;
        flex-shrink: 0;
        border: 0;
        border-radius: 50%;
        background: #edf1f5;
        color: #52677f;
        font-size: 16px;
        line-height: 1;
        cursor: pointer;
        opacity: 0;
        transition: opacity 150ms ease, background 150ms ease, color 150ms ease;
    }

    .rank-item:hover button,
    .rank-item:focus-within button {
        opacity: 1;
    }

    .rank-item .delete-item:hover,
    .rank-item .delete-item:focus-visible {
        background: #991b1b;
        color: #fff;
    }

    .rank-item.image-only {
        position: relative;
        width: 80px;
        height: 80px;
        flex: 0 0 auto;
        padding: 0;
        border: 0;
        background: transparent;
        box-shadow: none;
    }

    .image-only .delete-item {
        position: absolute;
        z-index: 2;
        top: -8px;
        right: -8px;
        display: grid;
        place-items: center;
        width: 22px;
        height: 22px;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: rgba(15, 23, 42, 0.78);
        color: white;
        font-size: 14px;
        line-height: 1;
        opacity: 0;
        transition: opacity 150ms ease;
    }

    .image-only .delete-item:hover {
        background: #991b1b;
    }

    @media (hover: none), (pointer: coarse) {
        .rank-item button,
        .rank-item.image-only .delete-item {
            opacity: 1;
        }
    }

    .add-item-form {
        flex-wrap: wrap;
        display: flex;
        gap: 8px;
        margin-top: 16px;
        padding: 10px;
        border: 1px solid #aeb8c4;
        border-radius: 6px;
        background: #e5e7eb;
    }

    .add-item-form input {
        min-width: 0;
        height: 40px;
        flex: 1 1 120px;
        padding: 0 12px;
        border: 1px solid #aeb8c4;
        border-radius: 4px;
        background: #fff;
        color: #183153;
    }

    .add-item-form input:focus {
        border-color: #52677f;
        outline: 2px solid #52677f44;
    }

    .add-item-form button {
        min-height: 40px;
        padding: 0 14px;
        border: 1px solid #52677f;
        border-radius: 4px;
        background: #cbd5e1;
        color: #183153;
        font-weight: 600;
        cursor: pointer;
    }

    .add-item-form button:hover {
        background: #b8c6d6;
    }
    .rank-item {
        cursor: grab;
        user-select: none;
    }

    .rank-item:active {
        cursor: grabbing;
    }

    .tier-items {
        align-items: center;
        align-content: center;
        gap: 12px;
        padding: 14px;
    }

    .rank-item.hidden-source {
        display: none;
    }

    .touch-dragging {
        opacity: 0.4;
        outline: 2px dashed #2563eb;
    }
</style>
