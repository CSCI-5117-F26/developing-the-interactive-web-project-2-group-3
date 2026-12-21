import { Binary } from 'mongodb';
import { error, json } from '@sveltejs/kit';
import { db } from '#lib/mongo.js';
import { maxPreviewBytes } from '#lib/itemImage.ts';
import type { RequestHandler } from './$types';

type Preview = { _id: string; owner: string; data: Binary; type: string };
const previews = db.collection<Preview>('tier_item_images');

export const POST: RequestHandler = async ({ request, locals }) => {
    const owner = locals.user?.id;
    if (!owner) error(401);
    const type = request.headers.get('content-type');
    if (type !== 'image/webp' && type !== 'image/jpeg' && type !== 'image/png') error(415);
    if (Number(request.headers.get('content-length')) > maxPreviewBytes) error(413);
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.length > maxPreviewBytes) error(413);
    const header = String.fromCharCode(...bytes.subarray(0, 16));
    const valid = type === 'image/webp'
        ? header.startsWith('RIFF') && header.slice(8, 15) === 'WEBPVP8'
        : type === 'image/png' ? header.startsWith('\x89PNG\r\n\x1a\n') : header.startsWith('\xff\xd8\xff');
    if (!valid) error(415);
    const id = crypto.randomUUID();
    await previews.insertOne({ _id: id, owner, type, data: new Binary(bytes) });
    return json({ id });
};

export const GET: RequestHandler = async ({ url, locals }) => {
    const owner = locals.user?.id;
    if (!owner) error(401);
    const id = url.searchParams.get('id');
    if (!id) error(400);
    const preview = await previews.findOne({ _id: id, owner });
    if (!preview) error(404);
    return new Response(new Uint8Array(preview.data.buffer), {
        headers: {
            'Content-Type': preview.type,
            'Cache-Control': 'private, no-store',
            'X-Content-Type-Options': 'nosniff'
        }
    });
};
