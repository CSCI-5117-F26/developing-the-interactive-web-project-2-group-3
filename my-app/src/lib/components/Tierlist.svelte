<script>
    let { tier, onEdit, onArchive, onUpdate } = $props();
    let itemDraft = $state('');
    function addItem(event) {
        event.preventDefault();
        const text = itemDraft.trim();
        if (!text) return;
        onUpdate({
            ...tier,
            items: [...tier.items, text]
        });

        itemDraft = '';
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
        {#each tier.items as item, index (item + index)}
            <li>
                <span class="rank-number">{String(index + 1).padStart(2, '0')}</span>
                <span class="item-name">{item}</span>
                <div class="rank-controls">
                    <button
                        aria-label={`Move ${item} up`}
                        disabled={index === 0}
                        onclick={() => moveItem(index, -1)}
                    >↑</button>
                    <button
                        aria-label={`Move ${item} down`}
                        disabled={index === tier.items.length - 1}
                        onclick={() => moveItem(index, 1)}
                    >↓</button>
                    <button
                        class="delete-item-button"
                        aria-label={`Delete ${item}`}
                        title={`Delete ${item}`}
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
            placeholder="Add an item..."
            aria-label={`Add an item to ${tier.title}`}
        />
        <button type="submit" aria-label={`Add item to ${tier.title}`}>↵</button>
    </form>
</article>