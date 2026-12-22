<script lang="ts">
    import type { TierItem } from '#lib/tierItems.ts';
	import { setContext,tick } from 'svelte';
	import { goto } from "$app/navigation";
	import { authClient } from "#lib/auth.client.ts";
	import type { LayoutProps } from './$types';
	import { enhance } from '$app/forms';


	let workspaceForm: HTMLFormElement;

	let { data, children }: LayoutProps = $props();
	type Tier = {
		id: string;
		title: string;
		category: string;
		items: TierItem[];
		archived: boolean;
		color: string;
	};

	let tiers = $state<Tier[]>(data.tiers);
	let categories = $state<string[]>(data.categories);

	let categoryDrafts = $state<{ original?: string; name: string }[]>([]);
	let selectedCategory = $state('All tiers');
	let showArchived = $state(false);
	let showTierModal = $state(false);
	let showCategoryModal = $state(false);
	let editingTierId = $state<string | null>(null);
	let tierTitle = $state('');
	let tierCategory = $state('Personal');
	let newTierCategory = $state('');
	let newCategory = $state('');

	const categoryColors = ['coral', 'blue', 'purple', 'green', 'yellow', 'pink'];
	function openTierModal() {
		editingTierId = null;
		tierTitle = '';
		tierCategory = categories[0] ?? 'Personal';
		newTierCategory = '';
		showTierModal = true;
	}

	function openEditTier(tier: Tier) {
		editingTierId = tier.id;
		tierTitle = tier.title;
		tierCategory = tier.category;
		newTierCategory = '';
		showTierModal = true;
	}

	async function createTier(event: SubmitEvent) {
		event.preventDefault();
		const title = tierTitle.trim();
		if (!title) return;

		tiers = [
			{
				id: crypto.randomUUID(),
				title,
				category: tierCategory,
				items: [],
				archived: false,
				color: categoryColors[tiers.length % categoryColors.length]
			},
			...tiers
		];
		showArchived = false;
		selectedCategory = 'All tiers';
		showTierModal = false;
		await tick();
  		workspaceForm.requestSubmit();
	}

	async function saveTier(event: SubmitEvent) {
		if (!editingTierId) {
			createTier(event);
			return;
		}

		event.preventDefault();
		const title = tierTitle.trim();
		if (!title) return;

		const categoryIndex = categories.indexOf(tierCategory);
		tiers = tiers.map((tier) =>
			tier.id === editingTierId
				? {
						...tier,
						title,
						category: tierCategory,
						color: categoryColors[(categoryIndex < 0 ? 0 : categoryIndex) % categoryColors.length]
					}
				: tier
		);
		showTierModal = false;
		editingTierId = null;
		await tick();
		workspaceForm.requestSubmit();
	}

	async function updateTier(updatedTier: Tier) {
		tiers = tiers.map((tier) => tier.id ===updatedTier.id ? updatedTier:tier);
		await tick();
		workspaceForm.requestSubmit();
	}

	async function archiveTier(tierId: string) {
		tiers = tiers.map((tier) =>
			tier.id === tierId ? { ...tier, archived: !tier.archived } : tier
		);
		await tick();
		workspaceForm.requestSubmit();
	}

	async function deleteTier(tierId: string) {
		tiers = tiers.filter((tier) => tier.id !== tierId);
		await tick();
		workspaceForm.requestSubmit();
	}

	function openCategoryModal() {
		categoryDrafts = categories.map(name => ({ original: name, name }));
		newCategory = '';
		showCategoryModal = true;
	}

	function removeCategory(index: number) {
		if (categoryDrafts.length <= 1) return;
		const draft = categoryDrafts[index];
		const name = draft.name.trim() || draft.original || 'this category';
		const used = tiers.some(tier => tier.category === draft.original);
		const destination = draft.original === 'Uncategorized' ? 'the first remaining category' : 'Uncategorized';
		const message = used ? ` Its tier lists will move to ${destination}.` : '';
		if (!window.confirm(`Delete “${name}” when you save?${message}`)) return;
		categoryDrafts.splice(index, 1);
	}

	async function saveCategories(event: SubmitEvent) {
		event.preventDefault();
		const names = categoryDrafts.map(draft => draft.name.trim());
		if (!names.length || names.some(name => !name)) return;
		const next = [...new Set(names)];
		// Map by original name so deleting a row never shifts the other categories.
		const categoryMap = new Map<string, string>();
		for (const draft of categoryDrafts) {
			if (draft.original !== undefined) categoryMap.set(draft.original, draft.name.trim());
		}
		tiers = tiers.map(tier => {
			const category = categoryMap.get(tier.category);
			if (category !== undefined) return { ...tier, category };
			const fallback = tier.category === 'Uncategorized' ? next[0] : 'Uncategorized';
			if (!next.includes(fallback)) next.push(fallback);
			return { ...tier, category: fallback };
		});
		categories = next;
		selectedCategory = categoryMap.get(selectedCategory) ?? 'All tiers';
		if (!categories.includes(tierCategory)) tierCategory = categories[0];
		showCategoryModal = false;
		await tick();
		workspaceForm.requestSubmit();
	}

	function addTierCategory() {
		const category = newTierCategory.trim();
		if (!category) return;
		if (!categories.some((item) => item.toLowerCase() === category.toLowerCase())) {
			categories = [...categories, category];
		}
		const existingCategory = categories.find((item) => item.toLowerCase() === category.toLowerCase());
		if (existingCategory) tierCategory = existingCategory;
		newTierCategory = '';
	}

	function addCategory() {
		const category = newCategory.trim();
		if (!category || categoryDrafts.some((item) => item.name.trim().toLowerCase() === category.toLowerCase())) return;
		categoryDrafts.push({ name: category });
		newCategory = '';
	}

	const session = authClient.useSession();
	let theuser = $derived($session?.data?.user);
	setContext('user', () => ({user: theuser}));
  	$effect(() => {
		if (!$session.isPending && !$session.data) {
			goto('/');
		}
	});

	setContext('workspace', {
    get tiers() {
        return tiers;
    },
    get categories() {
        return categories;
    },
    get selectedCategory() {
        return selectedCategory;
    },
    get showArchived() {
        return showArchived;
    },
    openTierModal,
    openEditTier,
    updateTier,
    archiveTier,
    deleteTier
});
</script>

<svelte:head>
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
</svelte:head>
<div class="app-shell">
	<aside class="sidebar">

		<div class="sidebar-top-part">
			<button
				class="create-button sign-out"
				onclick={() => {
				authClient.signOut({
					fetchOptions: {
					onSuccess: () => goto("/"),
					},
				});
				}}>
				<span>Sign Out</span>
			</button>

			<button class="create-button" onclick={openTierModal}>
				<span class="plus">+</span>
				<span>New tier</span>
			</button>
		</div>

		<nav class="primary-nav" aria-label="Main navigation">
			<button
				class:active={!showArchived && selectedCategory === 'All tiers'}
				onclick={() => {
					showArchived = false;
					selectedCategory = 'All tiers';
					goto('/tierlists');
				}}
			>
				<span class="nav-icon grid-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
				All tiers
				<span class="nav-count">{tiers.filter((tier) => !tier.archived).length}</span>
			</button>
			<button
				class:active={showArchived}
				onclick={() => {
					showArchived = true;
					selectedCategory = 'All tiers';
					goto('/tierlists');
				}}
			>
				<span class="nav-icon" aria-hidden="true">↗</span>
				Archive
				<span class="nav-count">{tiers.filter((tier) => tier.archived).length}</span>
			</button>
		</nav>

		<div class="sidebar-section">
			<div class="section-heading">
				<span>YOUR CATEGORIES</span>
				<button class="text-icon-button" aria-label="Edit category labels" onclick={openCategoryModal}>
					✎
				</button>
			</div>
			<div class="category-nav">
				{#each categories as category, index (category)}
					<button
						class:active={!showArchived && selectedCategory === category}
						onclick={() => {
							showArchived = false;
							selectedCategory = category;
							goto('/tierlists');
						}}
					>
						<span class="category-dot dot-{categoryColors[index % categoryColors.length]}"></span>
						<span class="category-name">{category}</span>
						<span class="nav-count">
							{tiers.filter((tier) => tier.category === category && tier.archived === showArchived).length}
						</span>
					</button>
				{/each}
			</div>
			<button class="add-category-button" onclick={openCategoryModal}>+ Edit categories</button>
			<form hidden method="POST" action="/tierlists?/saveWorkspace" bind:this={workspaceForm} use:enhance={() => {
				return async ({ result, update }) => {
					if (
						result.type === 'redirect' &&
						result.location === '/tierlists'
					) {
						return;
					}

					await update();
				};
			}}>
				<input type="hidden" name="workspace" value={JSON.stringify({ tiers, categories })}/>
			</form>
		</div>
		<div class="sidebar-footer">
			<div>
				<strong>Signed In As {theuser?.name}</strong>
			</div>
			<span class="private-lock" aria-label="Private">⌑</span>
		</div>
	</aside>

	<div class="workspace">
		<header class="topbar">
			<a class="brand" href="/tierlists" onclick={() => {
				showArchived = false;
				selectedCategory = 'All tiers';
			}}>
				<div class="brand-mark" aria-hidden="true">
					<svg viewBox="0 0 32 32" fill="none">
						<path d="M5 8.5 16 3l11 5.5-11 5.5L5 8.5Z" />
						<path d="m5 15 11 5.5L27 15M5 21.5 16 27l11-5.5" />
					</svg>
				</div>
				<span>Tier<span class="brand-light">Everything</span></span>
			</a>
		</header>
		{@render children()}
	</div>
</div>


{#if showTierModal}
	<div class="modal-backdrop">
		<dialog open class="modal" aria-modal="true" aria-labelledby="tier-modal-title">
			<button class="modal-close" aria-label="Close dialog" onclick={() => (showTierModal = false)}>×</button>
			<div class="modal-kicker">{editingTierId ? 'UPDATE YOUR LIST' : 'A NEW LITTLE LIST'}</div>
			<h2 id="tier-modal-title">{editingTierId ? 'Edit tier details' : 'What are we ranking?'}</h2>
			<p>
				{editingTierId
					? 'Change the title or move this tier to another category.'
					: 'Give your tier a name. You can add and reorder items anytime.'}
			</p>
			<form onsubmit={saveTier}>
				<label class="field-label" for="tier-name">Tier name</label>
				<input id="tier-name" class="modal-input" bind:value={tierTitle} placeholder="e.g. Best study spots" required maxlength="48" />
				<label class="field-label" for="tier-category">Category</label>
				<select id="tier-category" class="modal-input" bind:value={tierCategory}>
					{#each categories as category}
						<option value={category}>{category}</option>
					{/each}
				</select>
				<div class="add-category-field">
					<input
						class="modal-input"
						bind:value={newTierCategory}
						placeholder="Add a new category..."
						maxlength="32"
						aria-label="New category name"
					/>
					<button type="button" class="small-add-button" onclick={addTierCategory}>Add</button>
				</div>
				<button class="modal-submit" type="submit">
					{editingTierId ? 'Save changes' : 'Create my tier'} <span>→</span>
				</button>
			</form>
		</dialog>
	</div>
{/if}

{#if showCategoryModal}
	<div class="modal-backdrop">
		<dialog open class="modal category-modal" aria-modal="true" aria-labelledby="category-title">
			<button class="modal-close" aria-label="Close dialog" onclick={() => (showCategoryModal = false)}>×</button>
			<div class="modal-kicker">MAKE IT YOURS</div>
			<h2 id="category-title">Edit your categories</h2>
			<p>Add, rename or delete categories. Save to apply your changes.</p>
			<form onsubmit={saveCategories}>
				<div class="category-edit-list">
					{#each categoryDrafts as category, index (category)}
						<label class="field-label" for="category-{index}">Category {index + 1}</label>
						<div class="category-row">
							<input
								id="category-{index}"
								class="modal-input"
								bind:value={category.name}
								maxlength="32"
								pattern=".*\S.*"
								required
							/>
							<button type="button" class="remove-category"
								aria-label={`Delete category ${category.name}`}
								title={categoryDrafts.length === 1 ? 'Keep at least one category' : 'Delete category'}
								disabled={categoryDrafts.length === 1}
								onclick={() => removeCategory(index)}>
								<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
									stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
									<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" />
								</svg>
							</button>
						</div>
					{/each}
				</div>
				<div class="add-category-field">
					<input
						class="modal-input"
						bind:value={newCategory}
						placeholder="Add a category..."
						maxlength="32"
						aria-label="New category name"
					/>
					<button type="button" class="small-add-button" onclick={addCategory}>Add</button>
				</div>
				<button class="modal-submit" type="submit">Save categories <span>→</span></button>
			</form>
		</dialog>
	</div>
{/if}

<style>
	:global(*) {
		box-sizing: border-box;
	}

	:global(body) {
		margin: 0;
		background: #f7f6f2;
		color: #24251f;
		font-family:
			Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
		font-size: 14px;
		-webkit-font-smoothing: antialiased;
	}

	:global(button),
	:global(input),
	:global(select) {
		font: inherit;
	}

	:global(button) {
		color: inherit;
	}

	.app-shell {
		width: 100%;
		min-width: 0;
		min-height: 100vh;
	}

	.sidebar {
		position: fixed;
		inset: 0 auto 0 0;
		z-index: 3;
		display: flex;
		width: 244px;
		flex-direction: column;
		padding: 30px 18px 18px;
		border-right: 1px solid #eae8e0;
		background: #fbfaf7;
	}

	.create-button,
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

	.create-button {
		width: 100%;
		height: 44px;
		justify-content: flex-start;
		padding: 0 14px;
		box-shadow: 0 3px 8px #23251d17;
	}

	.create-button:hover,
	.new-tier-top:hover {
		transform: translateY(-1px);
		background: #3b3e31;
	}

	.plus {
		font-size: 20px;
		font-weight: 400;
		line-height: 1;
	}

	.primary-nav {
		display: grid;
		gap: 5px;
		margin-top: 29px;
	}

	.primary-nav button,
	.category-nav button {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 11px;
		border: 0;
		border-radius: 7px;
		background: transparent;
		color: #6d6e65;
		text-align: left;
		cursor: pointer;
	}

	.primary-nav button {
		height: 40px;
		padding: 0 11px;
	}

	.primary-nav button:hover,
	.category-nav button:hover {
		background: #f1f0eb;
		color: #2b2d26;
	}

	.primary-nav button.active,
	.category-nav button.active {
		background: #efeee8;
		color: #272921;
		font-weight: 620;
	}

	.nav-icon {
		width: 19px;
		color: #87887f;
		font-size: 19px;
		line-height: 1;
		text-align: center;
	}

	.grid-icon {
		display: grid;
		grid-template-columns: repeat(2, 6px);
		gap: 3px;
		justify-content: center;
	}

	.grid-icon i {
		width: 6px;
		height: 6px;
		border: 1.4px solid currentColor;
		border-radius: 2px;
	}

	.nav-count {
		margin-left: auto;
		color: #a3a39b;
		font-size: 11px;
		font-weight: 500;
	}

	.sidebar-section {
		margin-top: 34px;
		padding-top: 19px;
		border-top: 1px solid #eeede7;
	}

	.section-heading {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 9px;
		color: #9b9b91;
		font-size: 9px;
		font-weight: 750;
		letter-spacing: 1.1px;
	}

	.text-icon-button {
		display: grid;
		width: 24px;
		height: 24px;
		place-items: center;
		border: 0;
		border-radius: 5px;
		background: transparent;
		color: #96978e;
		font-size: 16px;
		cursor: pointer;
	}

	.text-icon-button:hover {
		background: #efeee8;
		color: #34362d;
	}

	.category-nav {
		display: grid;
		grid-template-columns: minmax(0,1fr);
		align-content: start;
		flex-direction: column;
		max-height: 35vh;
		overflow-y: auto;
		gap: 2px;
		margin-top: 10px;
	}

	.category-nav button {
		height: 37px;
		padding: 0 10px;
		font-size: 12px;
	}

	.category-dot {
		width: 8px;
		height: 8px;
		flex: 0 0 8px;
		border-radius: 50%;
	}

	.dot-coral {
		background: #df896c;
	}

	.dot-blue {
		background: #7599bc;
	}

	.dot-purple {
		background: #a28ac2;
	}

	.dot-green {
		background: #80a389;
	}

	.dot-yellow {
		background: #d7ad58;
	}

	.dot-pink {
		background: #ce88a2;
	}

	.category-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.add-category-button {
		margin: 8px 0 0 9px;
		padding: 5px 0;
		border: 0;
		background: transparent;
		color: #96978e;
		font-size: 11px;
		cursor: pointer;
	}

	.add-category-button:hover {
		color: #35372f;
	}

	.sidebar-note {
		margin-top: auto;
		padding: 13px 12px 12px;
		border: 1px solid #efeee8;
		border-radius: 9px;
		background: #f6f5f0;
	}

	.note-sparkle {
		color: #d88464;
		font-size: 16px;
	}

	.sidebar-footer {
		display: flex;
		align-items: center;
		gap: 9px;
		margin-top: 14px;
		padding: 12px 4px 0;
		border-top: 1px solid #eeede7;
	}

	.sidebar-top-part {
		display: grid;
		gap: .7em;
	}

	.sidebar-top-part .sign-out {
		height: 2.7em;
		justify-content: center;
		border: 1px solid;
		background: transparent;
		color: #292424;
	}

	.sidebar-top-part .sign-out:hover {
		background: rgb(214, 212, 212);
		color: #413d3d;
	}

	.avatar {
		display: grid;
		flex: 0 0 auto;
		place-items: center;
		border: 1px solid #e8dfd3;
		border-radius: 50%;
		background: #f5e9db;
		color: #866648;
		font-weight: 700;
	}

	.avatar-small {
		width: 31px;
		height: 31px;
		font-size: 11px;
	}

	.sidebar-footer strong,
	.sidebar-footer div > span {
		display: block;
	}

	.sidebar-footer strong {
		font-size: 11px;
		font-weight: 650;
	}

	.sidebar-footer div > span {
		margin-top: 2px;
		color: #9a9b91;
		font-size: 10px;
	}

	.private-lock {
		margin-left: auto;
		color: #aaa99f;
		font-size: 17px;
	}

	.workspace {
		min-height: 100vh;
		margin-left: 244px;
	}

	.topbar {
		position: sticky;
		top: 0;
		z-index: 2;
		display: flex;
		height: 76px;
		align-items: center;
		gap: 30px;
		padding: 0 48px;
		border-bottom: 1px solid #eae8e0;
		background: #fbfaf7ed;
		backdrop-filter: blur(16px);
	}

	.brand {
		color: inherit;
		text-decoration: none;
		display: flex;
		align-items: center;
		gap: 9px;
		white-space: nowrap;
		font-size: 18px;
		font-weight: 770;
		letter-spacing: -0.8px;
	}

	.brand-mark {
		display: grid;
		width: 31px;
		height: 31px;
		place-items: center;
		border-radius: 8px;
		background: #e9eee2;
	}

	.brand-mark svg {
		width: 20px;
		stroke: #5b795c;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 1.6;
	}

	.brand-light {
		color: #7e8077;
		font-weight: 500;
	}

	.search-box {
		display: flex;
		width: min(390px, 42vw);
		height: 37px;
		align-items: center;
		gap: 9px;
		margin: 0 auto;
		padding: 0 10px;
		border: 1px solid #ecebe5;
		border-radius: 7px;
		background: #f4f3ef;
		color: #8d8e85;
	}

	.search-box:focus-within {
		border-color: #b7c5ad;
		background: #fff;
		box-shadow: 0 0 0 3px #8ea77c19;
	}

	.profile-avatar {
		width: 32px;
		height: 32px;
		font-size: 11px;
		cursor: pointer;
	}

	.modal-kicker {
		color: #a0a095;
		font-size: 9px;
		font-weight: 750;
		letter-spacing: 1.35px;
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

	.modal-backdrop {
		position: fixed;
		inset: 0;
		z-index: 5;
		display: grid;
		place-items: center;
		padding: 20px;
		background: #24251f72;
		backdrop-filter: blur(3px);
	}

	.modal {
		position: relative;
		width: min(100%, 410px);
		margin: 0;
		padding: 31px;
		border: 1px solid #eeece4;
		border-radius: 12px;
		background: #fffefa;
		box-shadow: 0 20px 70px #17181235;
	}

	.modal-close {
		position: absolute;
		top: 12px;
		right: 13px;
		display: grid;
		width: 29px;
		height: 29px;
		place-items: center;
		border: 0;
		border-radius: 6px;
		background: transparent;
		color: #92938a;
		font-size: 23px;
		cursor: pointer;
	}

	.modal-close:hover {
		background: #f2f1eb;
		color: #33352d;
	}

	.modal h2 {
		margin: 9px 0 6px;
		font-family: Georgia, "Times New Roman", serif;
		font-size: 26px;
		font-weight: 500;
		letter-spacing: -0.5px;
	}

	.modal > p {
		margin: 0 0 22px;
		color: #85867c;
		font-size: 11px;
		line-height: 1.55;
	}

	.modal form {
		display: grid;
		gap: 8px;
	}

	.field-label {
		margin: 4px 0 0;
		color: #696b61;
		font-size: 10px;
		font-weight: 650;
	}

	.modal-input {
		width: 100%;
		height: 39px;
		padding: 0 11px;
		border: 1px solid #e6e4dc;
		border-radius: 6px;
		outline: 0;
		background: #fff;
		color: #34362e;
		font-size: 11px;
	}

	.modal-input:focus {
		border-color: #9aaa8e;
		box-shadow: 0 0 0 3px #8ea77c1c;
	}

	.modal-input::placeholder {
		color: #aaa99f;
	}

	.modal-submit {
		display: flex;
		height: 41px;
		align-items: center;
		justify-content: space-between;
		margin-top: 10px;
		padding: 0 13px;
		border: 0;
		border-radius: 6px;
		background: #252720;
		color: white;
		font-size: 11px;
		font-weight: 650;
		cursor: pointer;
	}

	.modal-submit:hover {
		background: #3b3e31;
	}

	.modal-submit span {
		font-size: 16px;
		font-weight: 400;
	}

	.category-modal {
		max-height: min(680px, calc(100vh - 40px));
		overflow-y: auto;
	}

	.category-edit-list {
		display: grid;
		gap: 5px;
	}

	.category-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) 39px;
		gap: 7px;
	}

	.remove-category {
		display: grid;
		place-items: center;
		border: 1px solid #eadad6;
		border-radius: 6px;
		color: #a33c30;
		cursor: pointer;
	}

	.remove-category:hover:not(:disabled) { background: #fff0eb; }
	.remove-category:disabled { opacity: 0.35; cursor: not-allowed; }

	.add-category-field {
		display: flex;
		gap: 7px;
		margin-top: 8px;
	}

	.small-add-button {
		padding: 0 12px;
		border: 1px solid #e6e4dc;
		border-radius: 6px;
		background: #f5f4ef;
		color: #595b51;
		font-size: 10px;
		font-weight: 650;
		cursor: pointer;
	}

	.small-add-button:hover {
		background: #eeeee7;
	}

	@media (max-width: 1120px) {
		.topbar {
			padding-right: 30px;
				padding-left: 30px;
		}
	}

	@media (max-width: 760px) {
		.sidebar {
			position: relative;
				width: auto;
				height: auto;
				padding: 12px 16px 9px;
				border-right: 0;
				border-bottom: 1px solid #eae8e0;
		}

		.sidebar-top-part {
			position: absolute;
			top: .3em;
			right: 1em;
			display: flex;
			flex-direction: column;
			gap: 0.3em;
			width: 8.5em;
			font-size: 0.8em;
		}

		.sidebar-top-part .create-button {
			width: 100%;
			height: 2em;
			padding: 0;
			justify-content: center;
			font-size: 1em;
		}

		.create-button .plus {
			font-size: 16px;
		}

		.primary-nav {
			display: flex;
				gap: 4px;
				margin-top: 0;
				padding-right: 8.5em;
		}

		.primary-nav button {
			width: auto;
				height: 34px;
				padding: 0 9px;
				font-size: 11px;
		}

		.primary-nav .nav-count,
		.sidebar-note,
		.sidebar-footer {
			display: none;
		}

		.sidebar-section {
			display: block;
				margin-top: 8px;
				padding-top: 8px;
		}

		.section-heading {
			padding: 0 116px 0 2px;
		}

		.category-nav {
			all: revert;
			display: flex;
			gap: 4px;
			margin-top: 5px;
			overflow-x: auto;
			padding-bottom: 2px;
		}

		.category-nav button {
			width: auto;
				height: 31px;
				flex: 0 0 auto;
				gap: 6px;
				padding: 0 8px;
		}

		.category-nav .nav-count {
			display: none;
		}

		.add-category-button {
			margin: 4px 0 0 2px;
				padding: 3px 0;
		}

		.workspace {
			margin-left: 0;
		}

		.topbar {
			position: static;
				height: 64px;
				gap: 12px;
				padding: 0 17px;
		}

		.brand {
			gap: 6px;
				font-size: 15px;
		}

		.brand-mark {
			width: 27px;
				height: 27px;
		}

		.brand-mark svg {
			width: 17px;
		}

		.search-box {
			width: auto;
				min-width: 0;
				flex: 1;
				margin-left: auto;
		}

		.profile-avatar {
			width: 29px;
				height: 29px;
		}
	}

	@media (max-width: 520px) {
		.modal {
			padding: 25px 21px;
		}
	}

	:global(body) {
		background: #fff;
		color: #222;
		font-family: Arial, Helvetica, sans-serif;
		-webkit-font-smoothing: auto;
	}

	.sidebar,
	.topbar,
	.sidebar-note,
	.modal {
		background: #fff;
		box-shadow: none;
	}

	.sidebar {
		border-color: #ddd;
	}

	.sidebar-note,
	.brand-mark,
	.avatar {
		border-radius: 3px;
	}

	.workspace,
	.topbar {
		border-color: #ddd;
	}

	.topbar {
		backdrop-filter: none;
	}

	.create-button,
	.new-tier-top,
	.modal-submit {
		border-radius: 4px;
		background: #183153;
		box-shadow: none;
	}

	.create-button:hover,
	.new-tier-top:hover,
	.modal-submit:hover {
		background: #24466f;
	}

	.brand {
		font-size: 17px;
		letter-spacing: -0.3px;
	}

	.brand-mark {
		background: #edf2f8;
	}

	.brand-mark svg {
		stroke: #183153;
	}

	.brand-light,
	.modal-kicker {
		color: #777;
	}

	.modal h2 {
		font-family: Arial, Helvetica, sans-serif;
		letter-spacing: 0;
	}

	.search-box,
	.modal-input,
	.small-add-button {
		border-radius: 3px;
		box-shadow: none;
	}

	.search-box {
		border-color: #ddd;
		background: #f7f7f7;
	}

	.search-box:focus-within,
	.modal-input:focus {
		border-color: #557398;
		box-shadow: 0 0 0 2px #18315318;
	}

	.primary-nav button.active,
	.category-nav button.active {
		background: #edf2f8;
		color: #183153;
	}

	.nav-icon,
	.category-nav button.active .nav-count,
	.note-sparkle {
		color: #183153;
	}

	.category-nav button.active .category-dot {
		outline: 2px solid #1831532b;
		outline-offset: 2px;
	}

	.avatar,
	.avatar-small {
		border-color: #ddd;
		background: #edf2f8;
		color: #183153;
	}

	.sidebar,
	.topbar,
	.modal,
	.create-button,
	.new-tier-top {
		transition: none;
	}

	.modal {
		border-radius: 5px;
	}

	.modal-backdrop {
		backdrop-filter: none;
	}
</style>