<script lang="ts">
    import type { TierItem } from '#lib/tierItems.ts';
    import { page } from '$app/state';
    import { getContext } from 'svelte';
    import { goto } from '$app/navigation';
    import Board from '#lib/components/Tiers.svelte';
    import * as htmlToImage from 'html-to-image';
    import { toPng, toJpeg, toBlob, toPixelData, toSvg } from 'html-to-image';
    import * as Dialog from "#lib/components/ui/dialog/index.js";
	import * as Field from "#lib/components/ui/field/index.js";
	import { Button, buttonVariants } from "#lib/components/ui/button/index.js";
	import { Input } from "#lib/components/ui/input/index.js";
	import { Label } from "#lib/components/ui/label/index.js";
    import ShareImage from "#lib/assets/share.png"

    type Tier = {
        id: string;
        title: string;
        category: string;
        items: TierItem[];
        archived: boolean;
        color: string;
    };

    const workspace = getContext<{
        tiers: Tier[];
        updateTier: (tier: Tier) => Promise<void>;
        openEditTier: (tier: Tier) => void;
        deleteTier: (tierId: string) => Promise<void>;
    }>('workspace');

    const tier = $derived(
        workspace.tiers.find((tier) => tier.id === page.params.id)
    );

    let imagePreview = $state('');

    async function deleteCurrentTier() {
        if (!tier || !window.confirm(`Delete "${tier.title}"? This cannot be undone.`)) return;
        await workspace.deleteTier(tier.id);
        await goto('/tierlists');
    }

    const downloadjpeg = () => {

        var node = document.getElementById('exporttierboard');

        if (node && tier) {
        htmlToImage.toJpeg(node, { quality: 0.99 })
            .then(function (dataUrl) {
                var link = document.createElement('a');
                link.download = tier?.title + '_tierlist.jpeg';
                link.href = dataUrl;
                link.click();
            });
        } else {
            console.log("Failed to Download")
        }
    }

    const sharePng = async () => {

        var node = document.getElementById('exporttierboard');

        if (!imagePreview || !tier) {
            console.log("Error");
            return;
        }
        if (node) {
            let blob = await htmlToImage.toBlob(node);

            if(blob) {
                let file = new File([blob], tier?.title + '_Tierlist.png', {
                    type: "image/png"
                });
                if (!navigator.canShare?.({files: [file]})) {
                    alert("Sharing isn't supported in this browser, use Preview/Download instead.");
                    return;
                }
                try {
                    await navigator.share({files: [file]});
                } catch (error) {
                    if (!(error instanceof DOMException && error.name==='AbortError')) {
                        console.error('Share failed',error);
                    }
                }
            } else {
                console.log("Something went wrong");
                return;
            }
        } else {
            console.log("Something went wrong");
            return;
        }
    }

   $effect (() => {
        var node = document.getElementById('exporttierboard');

        if (node && tier) {
            htmlToImage.toPng(node)
            .then(function (dataUrl) {
                imagePreview = dataUrl;
            })
            .catch(function (error) {
                console.error('oops, something went wrong!', error);
            });
        }
    });

</script>



<main style="background-color: #f3f4f6; padding: 1rem; min-height: 100vh;">
    <div class="tierlist-header-card">
        <div class="tierlist-header-row">
            <a href="/tierlists" class="back-link">← Back to dashboard</a>
             {#if tier}
            <div class="tierlist-header-actions">
                    <button type="button" class="header-action-btn" onclick={() => workspace.openEditTier(tier)}>
                        Edit
                    </button>
                    <button type="button" class="header-action-btn danger-action" onclick={deleteCurrentTier}>
                        Delete
                    </button>
                <button type="button" class="icon-btn" title="Share" onclick={sharePng}>
                    <img src={ShareImage} alt="Share">
                </button>
                <Dialog.Root>
                    <form>
                        <Dialog.Trigger type="button" class={buttonVariants({ variant: "secondary" })}>
                            Preview/Download
                        </Dialog.Trigger>
                        <Dialog.Content class="overflow-y-auto max-h-[70vh] max-w-[75vw]">
                            {#if tier}
                                <Dialog.Header>
                                    <Dialog.Title>{tier.title} Tier List</Dialog.Title>
                                </Dialog.Header>
                            {:else}
                                <Dialog.Header>
                                    <Dialog.Title>Your Tier List</Dialog.Title>
                                </Dialog.Header>
                            {/if}
                            <img id="preview" src={imagePreview} alt="Tierlist">
                            <Dialog.Footer>
                                <Dialog.Close type="button" class={buttonVariants({ variant: "secondary" })}>
                                    Close
                                </Dialog.Close>
                                <Button type="button" class={buttonVariants({ variant: "secondary" })} onclick={downloadjpeg}>Download Image</Button>
                            </Dialog.Footer>
                        </Dialog.Content>
                    </form>
                </Dialog.Root>
            </div>
            {/if}
        </div>
         {#if tier}
            <h1 class="tierlist-title">{tier.title}</h1>
            <div class="tierlist-category-row">
                <span class="tierlist-category-label">Category:</span>
                <span class="tierlist-category">{tier.category}</span>
            </div>
        {/if}
    </div>

    {#if tier}
        <div class="containerHidden" inert>
            <div id="exporttierboard">
                <Board {tier} onUpdate={workspace.updateTier} notExportItem={false}/>
            </div>
        </div>

        <div id="tierboard">
            <Board {tier} onUpdate={workspace.updateTier} notExportItem={true}/>
        </div>
    {:else}
        <div id="tierboard">
            <h1>Tier list not found.</h1>
        </div>
    {/if}
</main>

<style>
    .tierlist-header-card {
        background: transparent;
        border-bottom: 1px solid #dde3ea;
        padding: 0.25rem 0 0.75rem;
        margin-bottom: 1rem;
        max-width: 900px;
        margin-left: auto;
        margin-right: auto;
    }
    .tierlist-header-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 0.6rem;
    }
    .back-link {
        color: #334155;
        text-decoration: none;
        font-weight: 500;
        font-size: 1rem;
        transition: color 0.2s;
    }
    .back-link:hover {
        color: #1e293b;
        text-decoration: underline;
    }
    .tierlist-header-actions {
        display: flex;
        gap: 0.5rem;
        align-items: center;
    }
    .header-action-btn {
        height: 40px;
        padding: 0 12px;
        border: 1px solid #d7dde5;
        border-radius: 6px;
        background: #fff;
        color: #183153;
        font-weight: 600;
        cursor: pointer;
    }

    .header-action-btn:hover {
        background: #edf3f8;
    }

    .danger-action {
        border-color: #e4bcbc;
        color: #991b1b;
    }

    .danger-action:hover {
        background: #fff1f1;
    }

    .icon-btn {
        background: #f1f5f9;
        border: none;
        border-radius: 0.5rem;
        padding: 0.4rem 0.6rem;
        display: flex;
        align-items: center;
        transition: background 0.2s;
        cursor: pointer;
    }
    .icon-btn:hover {
        background: #e2e8f0;
    }
    .icon-btn img {
        width: 22px;
        height: 22px;
    }
    .tierlist-title {
        font-size: 1.75rem;
        line-height: 1.2;
        font-weight: 750;
        margin: 0 0 0.35rem;
        color: #1e293b;
        text-align: left;
        letter-spacing: 0;
    }
    .tierlist-category-row {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 0.5rem;
    }
    .tierlist-category-label {
        font-weight: 600;
        color: #64748b;
        font-size: 1.05rem;
    }
    .tierlist-category {
        font-weight: 500;
        color: #334155;
        font-size: 1.05rem;
        background: #f1f5f9;
        border-radius: 0.4rem;
        padding: 0.1rem 0.7rem;
    }
    #tierboard {
        background-color: transparent;
        padding: 0;
        margin-top: 0;
        max-width: 900px;
        margin-left: auto;
        margin-right: auto;
    }

    #exporttierboard {
        background-color: whitesmoke;
        width: 900px;
        padding: 16px;
    }

    .containerHidden {
        max-width: 0;
        max-height: 0;
        overflow: hidden;
    }

</style>


