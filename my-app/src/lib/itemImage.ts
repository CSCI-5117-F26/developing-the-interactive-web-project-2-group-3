export const maxImageLength = 48000;

export async function thumbnail(file: File): Promise<string> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
        throw new Error('Choose a PNG, JPEG or WebP up to 10 MB.');
    }
    const img = new Image();
    img.src = URL.createObjectURL(file);
    try {
        await img.decode();
        const scale = Math.min(200 / img.naturalWidth, 200 / img.naturalHeight, 1);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Cannot resize this image.');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let result = canvas.toDataURL('image/webp', 0.8);
        // Some browsers fall back to PNG when WebP encoding is unavailable.
        if (!result.startsWith('data:image/webp;') || result.length > maxImageLength) {
            ctx.globalCompositeOperation = 'destination-over';
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            result = canvas.toDataURL('image/jpeg', 0.75);
        }
        if (!result.startsWith('data:image/') || result.length > maxImageLength) {
            throw new Error('Choose a smaller image.');
        }
        return result;
    } finally {
        URL.revokeObjectURL(img.src);
    }
}

export const maxPreviewBytes = 2 * 1024 * 1024;

// Keep the board lightweight. Only upload the large version when the user submits.
export async function uploadPreview(file: File): Promise<string> {
    const img = new Image();
    img.src = URL.createObjectURL(file);
    try {
        await img.decode();
        const longest = Math.max(img.naturalWidth, img.naturalHeight);
        let blob: Blob = file;
        if (longest > 2560 || file.size > maxPreviewBytes) {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error('Cannot resize image');
            for (const limit of [2560, 1920, 1280, 960]) {
                const scale = Math.min(1, limit / longest);
                canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
                canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
                ctx.imageSmoothingQuality = 'high';
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                blob = await new Promise<Blob>((resolve, reject) =>
                    canvas.toBlob(value => value ? resolve(value) : reject(), 'image/webp', 0.93));
                if (blob.size <= maxPreviewBytes) break;
            }
        }
        if (blob.size > maxPreviewBytes) throw new Error('Preview too large');
        const response = await fetch('/api/item-images', {
            method: 'POST', headers: { 'Content-Type': blob.type }, body: blob
        });
        if (!response.ok) throw new Error('Image upload failed');
        return (await response.json()).id;
    } finally {
        URL.revokeObjectURL(img.src);
    }
}
