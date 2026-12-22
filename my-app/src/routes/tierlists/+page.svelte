<script lang="ts">
    import { newItem, type TierItem } from '#lib/tierItems.ts';
    import { getContext, onMount } from 'svelte';
    import TierList from '#lib/components/Tierlist.svelte';
	import { goto } from '$app/navigation';
	import { thumbnail, uploadPreview } from '#lib/itemImage.ts'
	import { Button, buttonVariants } from "#lib/components/ui/button/index.js";
	import * as Dialog from "#lib/components/ui/dialog/index.js";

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
        categories: string[];
        selectedCategory: string;
        showArchived: boolean;
        openTierModal: () => void;
        openEditTier: (tier: Tier) => void;
        updateTier: (tier: Tier) => Promise<void>;
        archiveTier: (id: string) => Promise<void>;
    }>('workspace');

    let query = $state('');
	let imagePreview = $state('');
    let original = $state<File>();
    let uploading = $state(false);
    let uploadError = $state('');
	let shareOpen = $state(false);

    const selectedCategory = $derived(workspace.selectedCategory);
    const showArchived = $derived(workspace.showArchived);

    const { openTierModal, openEditTier, updateTier, archiveTier } = workspace;

    const visibleTiers = $derived(
        workspace.tiers.filter((tier) => {
            const matchesArchive = tier.archived === showArchived;
            const matchesCategory =
                selectedCategory === 'All tiers' || tier.category === selectedCategory;
            const matchesSearch =
                !query.trim() ||
                tier.title.toLowerCase().includes(query.trim().toLowerCase()) ||
                tier.items.some((item) =>
					item.name.toLowerCase().includes(query.trim().toLowerCase())
				);

            return matchesArchive && matchesCategory && matchesSearch;
        })
    );

	async function loadSharedImageImport(file?: File) {
		if (!file) {
			const cache = await caches.open('import-files');
			const blob = await (await cache.match('/shared-image'))?.blob();;
			if (!blob) {
				return;
			}
			file = new File ([blob], 'shared-image', {type: blob.type});
		}
		try {
			imagePreview = await thumbnail(file);
            original = file;
            uploadError = '';
			shareOpen = true;
			} catch (error) {
				console.log("Error: ", error)
		}
	}

	const addImageToTier = async (tier: Tier) => {
        if (!original || uploading) return;
        uploading = true;
        uploadError = '';
        try {
            const previewId = await uploadPreview(original);
            const item = newItem(tier.items, 'Shared image', imagePreview);
            item.previewId = previewId;
            await updateTier({ ...tier, items: [...tier.items, item] });
            original = undefined;
            await caches.delete('import-files');
            await goto(`/tierlists/${tier.id}`);
        } catch {
            uploadError = 'Could not save image. Please retry.';
        } finally {
            uploading = false;
        }
	}

	onMount (() => {
		loadSharedImageImport();
		window.launchQueue?.setConsumer(async ({ files }) => {
			if (files?.length) {
				loadSharedImageImport(await files[0].getFile());
			}
		})
	});

</script>

<svelte:head>
    <title>Tier Everything | Your Tiers</title>
    <meta
        name="description"
        content="Create, organize, and manage your personal tier lists."
    />
</svelte:head>

	<Dialog.Root bind:open={shareOpen}>
		<Dialog.Content class="overflow-y-auto max-h-[70vh] max-w-[75vw]">
			<Dialog.Header>
				<Dialog.Title>Add Image to a Tierlist</Dialog.Title>
			</Dialog.Header>
			<img src={imagePreview} alt="Shared_Image">
            {#if uploadError}<span role="alert">{uploadError}</span>{/if}
            {#if uploading}<span role="status">Uploading…</span>{/if}
			{#each workspace.tiers.filter((t) => !t.archived) as tier (tier.id)}
				<Button type="button" disabled={uploading} class={buttonVariants({ variant: "secondary" })} onclick={() => addImageToTier(tier)}>
					{tier.title}
				</Button>
			{/each}

			<Dialog.Footer>
				<Dialog.Close type="button" class={buttonVariants({ variant: "secondary" })} onclick={() => caches.delete('import-files')}>
					Cancel Upload
				</Dialog.Close>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>

<main class="main-content">
	<div class="page-intro">
		<div>
			<div class="eyebrow">{showArchived ? 'ARCHIVED' : 'YOUR PERSONAL TIERLIST RANKINGS'}</div>
			<h1>{showArchived ? 'The archive' : selectedCategory === 'All tiers' ? 'Your tiers' : selectedCategory}</h1>
		</div>
		<button class="new-tier-top" onclick={openTierModal}><span>+</span> Create a tier</button>
	</div>

	<div class="board-toolbar">
		<div class="result-label">
			<span class="result-dot"></span>
			{visibleTiers.length} {visibleTiers.length === 1 ? 'tier' : 'tiers'}
			<span class="toolbar-divider">·</span>
			{showArchived ? 'Archived' : 'Recently updated'}
		</div>
		<input
			class="search-input"
			type="search"
			bind:value={query}
			placeholder="Search tiers or items…"
			aria-label="Search tiers or items"/>
	</div>

	{#if visibleTiers.length > 0}
		<div class="tiers-grid">
			{#each visibleTiers as tier (tier.id)}
				<TierList {tier} onEdit={openEditTier} onArchive={archiveTier} onUpdate={updateTier}/>
			{/each}

			<button class="add-card" onclick={openTierModal}>
				<span class="add-card-icon">+</span>
				<strong>Make a new tier</strong>
				<span>Start ranking!</span>
			</button>
		</div>
	{:else}
		<div class="empty-state">
			<h2>{query ? 'No tiers found' : showArchived ? 'Nothing in the archive' : 'A blank slate'}</h2>
			<p>
				{query
					? 'Try another search, or make a new tier.'
					: showArchived
						? 'Archived tiers will show up here.'
						: 'Start a list for anything you want to rank.'}
			</p>
			{#if !query && !showArchived}
				<button class="new-tier-top" onclick={openTierModal}><span>+</span> Create your first tier</button>
			{/if}
		</div>
	{/if}

	<footer class="board-footer">
		<span>Tier Everything</span>
	</footer>
</main>

<style>
	.new-tier-top {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 9px;
		border: 0;
		border-radius: 9px;
		background: #252720;
		color: #fff;
		font-weight: 650;
		cursor: pointer;
		transition:
			background 160ms ease,
			transform 160ms ease;
	}

	.new-tier-top:hover {
		transform: translateY(-1px);
		background: #3b3e31;
	}

	.main-content {
		max-width: 1260px;
		margin: 0 auto;
		padding: 43px 48px 24px;
	}

	.page-intro {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 20px;
	}

	.eyebrow {
		color: #a0a095;
		font-size: 9px;
		font-weight: 750;
		letter-spacing: 1.35px;
	}

	h1 {
		margin: 9px 0 5px;
		font-family: Georgia, "Times New Roman", serif;
		font-size: clamp(29px, 3vw, 37px);
		font-weight: 500;
		letter-spacing: -1.15px;
	}

	.new-tier-top {
		min-height: 37px;
		padding: 0 13px;
		font-size: 11px;
		white-space: nowrap;
	}

	.new-tier-top span {
		font-size: 17px;
		font-weight: 400;
	}

	.board-toolbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin: 30px 0 14px;
		padding-top: 14px;
		border-top: 1px solid #eae8e0;
	}

	.result-label {
		display: flex;
		align-items: center;
		gap: 8px;
		color: #8d8e84;
		font-size: 10px;
	}

	.result-label:first-letter {
		color: #4b5143;
	}

	.result-dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: #8ba181;
	}

	.toolbar-divider {
		color: #c1c0b8;
	}

	.search-input {
		width: 240px;
		min-width: 0;
		height: 36px;
		padding: 0 12px;
		border: 1px solid #d7dde5;
		border-radius: 4px;
		background: #fff;
		color: #183153;
		font: inherit;
		font-size: 14px;
	}

	.search-input:focus {
		border-color: #52677f;
		outline: 2px solid #52677f44;
	}

	.board-hint {
		color: #a3a39a;
		font-size: 10px;
	}

	.board-hint span {
		margin-right: 4px;
		font-size: 13px;
	}

	.tiers-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		align-items: start;
		gap: 15px;
	}

	.add-card {
		display: flex;
		min-height: 147px;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 6px;
		border: 1px dashed #deddd4;
		border-radius: 9px;
		background: #f9f8f4;
		color: #8b8c82;
		cursor: pointer;
		transition:
			border-color 160ms ease,
			background 160ms ease;
	}

	.add-card:hover {
		border-color: #aab79e;
		background: #f5f6f0;
	}

	.add-card-icon {
		display: grid;
		width: 28px;
		height: 28px;
		place-items: center;
		border: 1px solid #deddd4;
		border-radius: 50%;
		color: #7e8174;
		font-size: 17px;
	}

	.add-card strong {
		margin-top: 4px;
		color: #595b51;
		font-size: 11px;
		font-weight: 650;
	}

	.add-card > span:last-child {
		font-size: 9px;
	}

	.empty-state {
		display: flex;
		min-height: 340px;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
	}

	.empty-illustration {
		display: grid;
		width: 48px;
		height: 48px;
		place-items: center;
		border-radius: 15px;
		background: #edf1e9;
		color: #839276;
		font-size: 24px;
	}

	.empty-state h2 {
		margin: 17px 0 5px;
		font-family: Georgia, "Times New Roman", serif;
		font-size: 24px;
		font-weight: 500;
	}

	.empty-state p {
		margin: 0 0 18px;
		color: #8d8e84;
		font-size: 11px;
	}

	.board-footer {
		display: flex;
		justify-content: space-between;
		margin-top: 32px;
		padding-top: 14px;
		border-top: 1px solid #eae8e0;
		color: #aaa99f;
		font-size: 9px;
	}

	@media (max-width: 1120px) {
		.main-content {
			padding-right: 30px;
				padding-left: 30px;
		}

		.tiers-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 760px) {
		.main-content {
			padding: 31px 17px 22px;
		}

		.page-intro {
			align-items: flex-start;
		}

		.page-intro > .new-tier-top {
			display: none;
		}

		.board-toolbar {
			margin-top: 23px;
		}

		.board-hint {
			display: none;
		}
	}

	@media (max-width: 520px) {
		.tiers-grid {
			grid-template-columns: minmax(0, 1fr);
		}

		.add-card {
			min-height: 110px;
		}

		.board-toolbar {
			flex-wrap: wrap;
			gap: 10px;
		}

		.search-input {
			width: 100%;
		}

		.board-footer {
			gap: 12px;
				line-height: 1.5;
		}

		.board-footer span:last-child {
			text-align: right;
		}
	}

	.add-card {
		background: #fff;
		box-shadow: none;
	}

	.new-tier-top {
		border-radius: 4px;
		background: #183153;
		box-shadow: none;
	}

	.new-tier-top:hover {
		background: #24466f;
	}

	.eyebrow,
	.result-label,
	.board-hint,
	.board-footer {
		color: #777;
	}

	h1,
	.empty-state h2 {
		font-family: Arial, Helvetica, sans-serif;
		letter-spacing: 0;
	}

	h1 {
		font-size: 30px;
		font-weight: 600;
	}

	.tiers-grid {
		gap: 12px;
	}

	.add-card-icon {
		border-radius: 3px;
		box-shadow: none;
	}

	.add-card {
		border-color: #ccc;
		border-radius: 4px;
	}

	.add-card:hover {
		border-color: #557398;
		background: #f8fafd;
	}

	.add-card,
	.new-tier-top {
		transition: none;
	}
</style>