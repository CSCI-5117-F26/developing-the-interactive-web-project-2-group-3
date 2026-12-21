<script lang="ts">
    import { thumbnail } from '#lib/itemImage.ts';

    let { original = $bindable(), image = $bindable(''), filename = $bindable(''), busy = $bindable(false) }:
        { original: File | undefined; image: string; filename: string; busy: boolean } = $props();
    let input: HTMLInputElement;
    let error = $state('');

    async function selectImage() {
        const file = input.files?.[0];
        if (!file) return;
        input.value = '';
        busy = true;
        error = '';
        try {
            image = await thumbnail(file);
            original = file;
            filename = file.name.replace(/\.[^.]*$/, '').trim() || 'Image';
        } catch (reason) {
            error = reason instanceof DOMException ? 'Cannot read this image.' :
                reason instanceof Error ? reason.message : 'Please try another image.';
        } finally {
            busy = false;
        }
    }
</script>

<input hidden type="file" bind:this={input} accept="image/png,image/jpeg,image/webp" onchange={selectImage} />
<button type="button" disabled={busy} onclick={() => input.click()}
    title={image ? 'Replace image' : 'Add image'} aria-label={image ? 'Replace image' : 'Add image'}>
    {#if busy}
        …
    {:else if image}
        <img src={image} alt="Selected item preview" />
    {:else}
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="3"/>
            <circle cx="9" cy="9" r="2"/>
            <path d="M3 18l5-5 4 4 4-6 5 6"/>
        </svg>
    {/if}
</button>
{#if image}
    <button type="button" disabled={busy} aria-label="Remove image" onclick={() => { original = undefined; image = ''; filename = ''; error = ''; }}>×</button>
{/if}
{#if error}
    <span role="alert">{error}</span>
{/if}

<style>
    button { display: grid; place-items: center; cursor: pointer; color: #183153; flex: none; }
    button:disabled { cursor: wait; }
    img { width: 28px; height: 28px; object-fit: cover; border-radius: 4px; }
    span { font-size: 12px; color: #a13222; flex-basis: 100%; }
</style>
