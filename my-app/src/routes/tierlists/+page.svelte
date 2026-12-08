<script lang="ts">
	import { onMount } from 'svelte';
	import { setContext,tick } from 'svelte';
	import { goto } from "$app/navigation";
	import { authClient } from "#lib/auth.client.ts";
	import type { PageProps } from './$types';


	let workspaceForm: HTMLFormElement;

	let { data }: PageProps = $props();

	type Tier = {
		id: string;
		title: string;
		category: string;
		items: string[];
		archived: boolean;
		color: string;
	};

	/* const starterTiers: Tier[] = [
		{
			id: 'restaurants',
			title: 'Restaurants',
			category: 'Food & drink',
			items: ['Young Joni', 'Kado no Mise', 'The Nook', 'Hola Arepa'],
			archived: false,
			color: 'coral'
		},
		{
			id: 'umn-classes',
			title: 'UMN Classes',
			category: 'School',
			items: ['Human-computer interaction', 'Web development', 'Data structures'],
			archived: false,
			color: 'blue'
		},
		{
			id: 'video-games',
			title: 'Video Games',
			category: 'Entertainment',
			items: ['Hades II', 'Stardew Valley', 'Celeste', 'The Legend of Zelda'],
			archived: false,
			color: 'purple'
		},
		{
			id: 'netflix-shows',
			title: 'Netflix Shows',
			category: 'Entertainment',
			items: ['The Good Place', 'Blue Eye Samurai', 'One Piece'],
			archived: false,
			color: 'pink'
		},
		{
			id: 'christmas-gifts',
			title: 'Christmas Gifts',
			category: 'Personal',
			items: ['A cozy blanket', 'Coffee beans', 'A little surprise'],
			archived: false,
			color: 'green'
		},
		{
			id: 'homemade-recipes',
			title: 'Homemade Recipes',
			category: 'Food & drink',
			items: ['Sunday pancakes', 'Miso butter noodles', 'Lemon olive oil cake'],
			archived: false,
			color: 'yellow'
		}
	]; */

	//let tiers = $state<Tier[]>(starterTiers);
	//let categories = $state(['Food & drink', 'School', 'Entertainment', 'Personal']);
	let tiers = $state<Tier[]>(data.tiers);
	let categories = $state<string[]>(data.categories);



	let categoryDrafts = $state<string[]>([]);
	let itemDrafts = $state<Record<string, string>>({});
	let query = $state('');
	let selectedCategory = $state('All tiers');
	let showArchived = $state(false);
	let showTierModal = $state(false);
	let showCategoryModal = $state(false);
	let editingTierId = $state<string | null>(null);
	let tierTitle = $state('');
	let tierCategory = $state('Personal');
	let newCategory = $state('');
	let storageReady = $state(false);

	const categoryColors = ['coral', 'blue', 'purple', 'green', 'yellow', 'pink'];

	/* function isSavedState(value: unknown): value is { tiers: Tier[]; categories: string[] } {
		if (!value || typeof value !== 'object') return false;
		const saved = value as Record<string, unknown>;

		return (
			Array.isArray(saved.tiers) &&
			saved.tiers.every((entry: unknown) => {
				if (!entry || typeof entry !== 'object') return false;
				const tier = entry as Record<string, unknown>;
				return (
					typeof tier.id === 'string' &&
					typeof tier.title === 'string' &&
					typeof tier.category === 'string' &&
					Array.isArray(tier.items) &&
					tier.items.every((item: unknown) => typeof item === 'string') &&
					typeof tier.archived === 'boolean' &&
					typeof tier.color === 'string'
				);
			}) &&
			Array.isArray(saved.categories) &&
			saved.categories.every((category: unknown) => typeof category === 'string')
		);
	}

	onMount(() => {
		try {
			const saved = localStorage.getItem('tier-everything');
			if (saved) {
				const parsed: unknown = JSON.parse(saved);
				if (isSavedState(parsed)) {
					tiers = parsed.tiers;
					categories = parsed.categories;
				} else {
					console.error('Saved TierEverything data has an invalid format.');
				}
			}
		} catch (error) {
			console.error('Could not load saved TierEverything data.', error);
		} finally {
			storageReady = true;
		}
	});

	$effect(() => {
		if (!storageReady) return;
		try {
			localStorage.setItem('tier-everything', JSON.stringify({ tiers, categories }));
		} catch (error) {
			console.error('Could not save TierEverything data.', error);
		}
	}); */

	const visibleTiers = $derived(
		tiers.filter((tier) => {
			const matchesArchive = tier.archived === showArchived;
			const matchesCategory =
				selectedCategory === 'All tiers' || tier.category === selectedCategory;
			const matchesSearch =
				!query.trim() ||
				tier.title.toLowerCase().includes(query.trim().toLowerCase()) ||
				tier.items.some((item) => item.toLowerCase().includes(query.trim().toLowerCase()));
			return matchesArchive && matchesCategory && matchesSearch;
		})
	);

	function openTierModal() {
		editingTierId = null;
		tierTitle = '';
		tierCategory = categories[0] ?? 'Personal';
		showTierModal = true;
	}

	function openEditTier(tier: Tier) {
		editingTierId = tier.id;
		tierTitle = tier.title;
		tierCategory = tier.category;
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

	async function addItem(tierId: string, event: SubmitEvent) {
		event.preventDefault();
		const text = itemDrafts[tierId]?.trim();
		if (!text) return;
		tiers = tiers.map((tier) =>
			tier.id === tierId ? { ...tier, items: [...tier.items, text] } : tier
		);
		itemDrafts[tierId] = '';
		await tick();
  		workspaceForm.requestSubmit();
	}

	function moveItem(tierId: string, itemIndex: number, direction: -1 | 1) {
		tiers = tiers.map((tier) => {
			if (tier.id !== tierId) return tier;
			const destination = itemIndex + direction;
			if (destination < 0 || destination >= tier.items.length) return tier;
			const items = [...tier.items];
			[items[itemIndex], items[destination]] = [items[destination], items[itemIndex]];
			return { ...tier, items };
		});
	}

	function deleteItem(tierId: string, itemIndex: number) {
		tiers = tiers.map((tier) =>
			tier.id === tierId
				? { ...tier, items: tier.items.filter((_, index) => index !== itemIndex) }
				: tier
		);
	}

	function archiveTier(tierId: string) {
		tiers = tiers.map((tier) =>
			tier.id === tierId ? { ...tier, archived: !tier.archived } : tier
		);
	}

	function openCategoryModal() {
		categoryDrafts = [...categories];
		newCategory = '';
		showCategoryModal = true;
	}

	async function saveCategories(event: SubmitEvent) {
		event.preventDefault();
		const nextCategories = categoryDrafts.map((category) => category.trim()).filter(Boolean);
		const uniqueCategories = [...new Set(nextCategories)];
		if (uniqueCategories.length === 0) return;

		const categoryMap = new Map(
			categories.map((category, index) => [category, categoryDrafts[index]?.trim() || uniqueCategories[0]])
		);
		tiers = tiers.map((tier) => ({
			...tier,
			category: categoryMap.get(tier.category) ?? tier.category
		}));
		categories = uniqueCategories;
		selectedCategory =
			selectedCategory === 'All tiers' ? selectedCategory : (categoryMap.get(selectedCategory) ?? 'All tiers');
		if (!categories.includes(tierCategory)) tierCategory = categories[0];
		showCategoryModal = false;
		await tick();
		workspaceForm.requestSubmit();
	}

	function addCategory() {
		const category = newCategory.trim();
		if (!category || categoryDrafts.some((item) => item.toLowerCase() === category.toLowerCase())) return;
		categoryDrafts = [...categoryDrafts, category];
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
</script>

<svelte:head>
	<title>TierEverything — your lists, ranked your way</title>
	<meta
		name="description"
		content="Make a tier for anything. Keep your favorite lists ranked, organized, and all in one place."
	/>
</svelte:head>

<div class="app-shell">
	<aside class="sidebar">
		<button class="create-button" onclick={openTierModal}>
			<span class="plus">+</span>
			<span>New tier</span>
		</button>

		<nav class="primary-nav" aria-label="Main navigation">
			<button
				class:active={!showArchived && selectedCategory === 'All tiers'}
				onclick={() => {
					showArchived = false;
					selectedCategory = 'All tiers';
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
			<form hidden method="POST" action="?/saveWorkspace" bind:this={workspaceForm}>
			<input type="hidden" name="workspace" value={JSON.stringify({ tiers, categories })} />
			</form>
			
			
		</div>

		<div class="sidebar-note">
			<span class="note-sparkle">✳</span>
			<p>Make a tier for anything.<br />Your little corner of the internet.</p>
		</div>
		<div class="sidebar-footer">
			<span class="avatar avatar-small">Y</span>
			<div><strong>{theuser?.name}</strong><span>Just for you</span></div>
			<span class="private-lock" aria-label="Private">⌑</span>
		</div>
	</aside>

	<div class="workspace">
		<header class="topbar">
			<div class="brand">
				<div class="brand-mark" aria-hidden="true">
					<svg viewBox="0 0 32 32" fill="none">
						<path d="M5 8.5 16 3l11 5.5-11 5.5L5 8.5Z" />
						<path d="m5 15 11 5.5L27 15M5 21.5 16 27l11-5.5" />
					</svg>
				</div>
				<span>Tier<span class="brand-light">Everything</span></span>
			</div>
			<label class="search-box">
				<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
					<circle cx="10.8" cy="10.8" r="6.8" />
					<path d="m16 16 5 5" />
				</svg>
				<input bind:value={query} placeholder="Search your tiers..." aria-label="Search tiers" />
				<kbd>/</kbd>
			</label>
			<button class="avatar profile-avatar" aria-label="Your profile">Y</button>
		</header>

		<main class="main-content">
			<div class="page-intro">
				<div>
					<div class="eyebrow">{showArchived ? 'OUT OF SIGHT, STILL YOURS' : 'YOUR PERSONAL RANKING BOARD'}</div>
					<h1>{showArchived ? 'The archive' : selectedCategory === 'All tiers' ? 'Your tiers' : selectedCategory}</h1>
					<p>
						{showArchived
							? 'A quiet place for tiers you want to keep around.'
							: 'All the little things you love, in a very particular order.'}
					</p>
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
				<div class="board-hint"><span>↕</span> Use the arrows to rank items</div>
			</div>

			{#if visibleTiers.length > 0}
				<div class="tiers-grid">
					{#each visibleTiers as tier (tier.id)}
						<article class="tier-card">
							<div class="card-topline">
								<span class="tier-category category-{tier.color}">{tier.category}</span>
								<div class="card-actions">
									<button
										class="archive-button"
										aria-label={`Edit ${tier.title}`}
										title="Edit tier"
										onclick={() => openEditTier(tier)}
									>
										<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
											<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" />
										</svg>
									</button>
									<button
										class="archive-button"
										aria-label={tier.archived ? `Restore ${tier.title}` : `Archive ${tier.title}`}
										title={tier.archived ? 'Restore tier' : 'Archive tier'}
										onclick={() => archiveTier(tier.id)}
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
												onclick={() => moveItem(tier.id, index, -1)}
											>↑</button>
											<button
												aria-label={`Move ${item} down`}
												disabled={index === tier.items.length - 1}
												onclick={() => moveItem(tier.id, index, 1)}
											>↓</button>
											<button
												class="delete-item-button"
												aria-label={`Delete ${item}`}
												title={`Delete ${item}`}
												onclick={() => deleteItem(tier.id, index)}
											>×</button>
										</div>
									</li>
								{/each}
							</ol>

							<form class="add-item-form" onsubmit={(event) => addItem(tier.id, event)}>
								<span class="item-plus">+</span>
								<input
									bind:value={itemDrafts[tier.id]}
									placeholder="Add an item..."
									aria-label={`Add an item to ${tier.title}`}
								/>
								<button type="submit" aria-label={`Add item to ${tier.title}`}>↵</button>
							</form>
						</article>
					{/each}

					<button class="add-card" onclick={openTierModal}>
						<span class="add-card-icon">+</span>
						<strong>Make a new tier</strong>
						<span>Start ranking something you love</span>
					</button>
				</div>
			{:else}
				<div class="empty-state">
					<div class="empty-illustration">✳</div>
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
				<span>Made for your very specific opinions.</span>
				<span><span class="footer-lock">⌑</span> Your tiers stay on this device</span>
			</footer>
		</main>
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
			<p>Rename a category or add a new one to keep things feeling organized.</p>
			<form onsubmit={saveCategories}>
				<div class="category-edit-list">
					{#each categoryDrafts as category, index}
						<label class="field-label" for="category-{index}">Category {index + 1}</label>
						<input
							id="category-{index}"
							class="modal-input"
							bind:value={categoryDrafts[index]}
							maxlength="32"
							required
						/>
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

	.sidebar-note p {
		margin: 7px 0 0;
		color: #898a80;
		font-size: 10px;
		line-height: 1.6;
	}

	.sidebar-footer {
		display: flex;
		align-items: center;
		gap: 9px;
		margin-top: 14px;
		padding: 12px 4px 0;
		border-top: 1px solid #eeede7;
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

	.search-box svg {
		width: 16px;
		height: 16px;
		flex: 0 0 16px;
		stroke: currentColor;
		stroke-linecap: round;
		stroke-width: 1.8;
	}

	.search-box input {
		width: 100%;
		border: 0;
		outline: 0;
		background: transparent;
		color: #32342d;
		font-size: 11px;
	}

	.search-box input::placeholder {
		color: #a4a49a;
	}

	.search-box kbd {
		padding: 1px 5px;
		border: 1px solid #e7e6df;
		border-radius: 4px;
		background: #fbfaf7;
		color: #a0a097;
		font: 10px ui-monospace, monospace;
	}

	.profile-avatar {
		width: 32px;
		height: 32px;
		font-size: 11px;
		cursor: pointer;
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

	.eyebrow,
	.modal-kicker {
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

	.page-intro p {
		margin: 0;
		color: #87887f;
		font-size: 12px;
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
		border-radius: 4px;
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
		font-family: Georgia, "Times New Roman", serif;
		font-size: 19px;
		font-weight: 500;
		letter-spacing: -0.25px;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.items-count {
		color: #a1a198;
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
		border-bottom: 1px solid #f0efe9;
	}

	.rank-number {
		width: 19px;
		color: #b0b0a7;
		font: 9px ui-monospace, monospace;
	}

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
		border-radius: 4px;
		background: #f4f3ee;
		color: #64665c;
		font-size: 11px;
		cursor: pointer;
	}

	.rank-controls button:disabled {
		color: #d2d1c9;
		cursor: default;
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
		height: 30px;
		align-items: center;
		gap: 7px;
		margin-top: 5px;
		padding: 0 7px;
		border: 1px dashed #e6e4dc;
		border-radius: 5px;
		color: #a1a198;
	}

	.add-item-form:focus-within {
		border-color: #a9b89f;
		background: #fff;
	}

	.item-plus {
		font-size: 15px;
	}

	.add-item-form input {
		width: 100%;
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
		background: #edf1e9;
		color: #53644c;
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

	.footer-lock {
		margin-right: 4px;
		font-size: 12px;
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
		.main-content {
			padding-right: 30px;
			padding-left: 30px;
		}

		.topbar {
			padding-right: 30px;
			padding-left: 30px;
		}

		.tiers-grid {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 760px) {
		.sidebar {
			position: static;
			width: auto;
			height: auto;
			padding: 12px 16px 9px;
			border-right: 0;
			border-bottom: 1px solid #eae8e0;
		}

		.create-button {
			position: absolute;
			top: 17px;
			right: 15px;
			width: auto;
			height: 34px;
			padding: 0 10px;
			font-size: 11px;
		}

		.create-button .plus {
			font-size: 16px;
		}

		.primary-nav {
			display: flex;
			gap: 4px;
			margin-top: 0;
			padding-right: 100px;
		}

		.primary-nav button {
			width: auto;
			height: 34px;
			padding: 0 9px;
			font-size: 11px;
		}

		.primary-nav .nav-count,
		.sidebar-section,
		.sidebar-note,
		.sidebar-footer {
			display: none;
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

		.search-box kbd {
			display: none;
		}

		.profile-avatar {
			width: 29px;
			height: 29px;
		}

		.main-content {
			padding: 31px 17px 22px;
		}

		.page-intro {
			align-items: flex-start;
		}

		.page-intro p {
			max-width: 250px;
			line-height: 1.5;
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

		.tier-card {
			padding: 16px;
		}

		.rank-controls {
			opacity: 1;
		}

		.add-card {
			min-height: 110px;
		}

		.board-footer {
			gap: 12px;
			line-height: 1.5;
		}

		.board-footer span:last-child {
			text-align: right;
		}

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
	.tier-card,
	.add-card,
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
	.eyebrow,
	.modal-kicker,
	.items-count,
	.result-label,
	.board-hint,
	.board-footer,
	.sidebar-note p {
		color: #777;
	}

	h1,
	.tier-card h2,
	.modal h2,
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

	.tier-card {
		border: 1px solid #ddd;
		border-radius: 4px;
	}

	.tier-card:hover {
		transform: none;
		border-color: #bbb;
		box-shadow: none;
	}

	.tier-card h2 {
		font-size: 16px;
		font-weight: 600;
	}

	.tier-category {
		border-radius: 2px;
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

	.ranked-items li {
		border-color: #eee;
	}

	.rank-controls button,
	.add-item-form,
	.search-box,
	.modal-input,
	.small-add-button,
	.add-card-icon {
		border-radius: 3px;
		box-shadow: none;
	}

	.search-box {
		border-color: #ddd;
		background: #f7f7f7;
	}

	.search-box:focus-within,
	.modal-input:focus,
	.add-item-form:focus-within {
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
	.rank-number,
	.note-sparkle,
	.item-plus,
	.footer-lock {
		color: #183153;
	}

	.category-nav button.active .category-dot {
		outline: 2px solid #1831532b;
		outline-offset: 2px;
	}

	.rank-controls button:hover,
	.add-item-form button:hover {
		background: #edf2f8;
		color: #183153;
	}

	.rank-controls .delete-item-button {
		color: #a77a70;
	}

	.rank-controls .delete-item-button:hover {
		background: #f7eae6;
		color: #a34f3e;
	}

	.search-box kbd {
		border-color: #ddd;
		border-radius: 2px;
		background: #fff;
	}

	.add-item-form {
		border-color: #ddd;
	}

	.add-card {
		border-color: #ccc;
		border-radius: 4px;
	}

	.add-card:hover {
		border-color: #557398;
		background: #f8fafd;
	}

	.avatar,
	.avatar-small {
		border-color: #ddd;
		background: #edf2f8;
		color: #183153;
	}

	.sidebar,
	.topbar,
	.tier-card,
	.add-card,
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
