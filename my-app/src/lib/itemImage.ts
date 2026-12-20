export const maxImageLength = 48000;

export async function thumbnail(file: File): Promise<string> {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
        throw new Error('Choose a PNG, JPEG or WebP up to 10 MB.');
    }
    const img = new Image();
    img.src = URL.createObjectURL(file);
    try {
        await img.decode();
        const scale = Math.min(150 / img.naturalWidth, 150 / img.naturalHeight, 1);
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
