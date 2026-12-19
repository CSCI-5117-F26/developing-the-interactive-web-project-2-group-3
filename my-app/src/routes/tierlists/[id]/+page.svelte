<script lang="ts">
    import { page } from '$app/state';
    import { getContext } from 'svelte';
    import Board from '#lib/components/Tiers.svelte';
    import * as htmlToImage from 'html-to-image';
    import { toPng, toJpeg, toBlob, toPixelData, toSvg } from 'html-to-image';
    import * as Dialog from "#lib/components/ui/dialog/index.js";
	import * as Field from "#lib/components/ui/field/index.js";
	import { Button, buttonVariants } from "#lib/components/ui/button/index.js";
	import { Input } from "#lib/components/ui/input/index.js";
	import { Label } from "#lib/components/ui/label/index.js";
    import ShareImage from "#lib/assets/share.png"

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

    const workspace = getContext<{
        tiers: Tier[];
        updateTier: (tier: Tier) => Promise<void>;
    }>('workspace');

    const tier = $derived(
        workspace.tiers.find((tier) => tier.id === page.params.id)
    );

    let imagePreview = $state('');

    const downloadjpeg = () => {

        var node = document.getElementById('tierboard');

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

        var node = document.getElementById('tierboard');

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
                 navigator.share({files: [file]})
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
        var node = document.getElementById('tierboard');

        if (node && tier) {
            htmlToImage.toPng(node)
            .then(function (dataUrl) {
                imagePreview = dataUrl;
            })
            .catch(function (error) {
                console.error('oops, something went wrong!', error);
            });
        } else {
            console.log("Failure")
        }
    });

</script>


<main style="background-color: #f3f4f6; padding: 1rem;">
    <div>
        <a href="/tierlists">← Back to dashboard</a>
    </div>

    <div>
        <button type="button" onclick={sharePng}>
            <img src={ShareImage} alt="Share">
        </button>
    </div>    

    <Dialog.Root>
        <form>
            <Dialog.Trigger type="button" class={buttonVariants({ variant: "secondary" })}>
                Preview for Download?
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

    {#if tier}
        <h1 style="font-weight: 700;">{tier.title}</h1>
        <p><strong>Category:</strong> {tier.category}</p>

        <div id="tierboard">
            <Board {tier} onUpdate={workspace.updateTier}/>
        </div>
    {:else}
        <h1>Tier list not found</h1>
    {/if}
</main>

<style>

    #tierboard {
        background-color: whitesmoke;
    }

    button>img {
        width: 20px;
        height: 20px;
    }

    button>img:hover {
        cursor: pointer;
    }

</style>


