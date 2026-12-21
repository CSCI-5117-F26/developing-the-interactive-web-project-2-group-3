import { maxImageLength } from '#lib/itemImage.ts';
import type { TierItem } from '#lib/tierItems.ts';
import {fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/mongo.js';
import type { Actions } from './$types';
type Workspace={
    _id: string;
    categories: string[];
    tiers: {
    id: string;
    title: string;
    category: string;
    items: TierItem[];
    archived: boolean;
    color: string;
  }[];

};
export const actions: Actions = {
  saveWorkspace: async({ request, locals }) => {
    if (!locals.user)redirect(303, '/');
    const form = await request.formData();
    let workspace:unknown;
    try {
      workspace =JSON.parse(String(form.get('workspace')));
    } catch {
      return fail(400, { message: 'Invalid workspace.' });
    }
    if  (!isSavedState(workspace)) {
      return fail(400, { message: 'Invalid workspace.' });
    }
    const previous = await db.collection<Workspace>('tierlist_workspaces').findOneAndUpdate(
      { _id: locals.user.id },
      { $set: { tiers: workspace.tiers, categories: workspace.categories } },
      { upsert: true, returnDocument: 'before', projection: { 'tiers.items.previewId': 1 } }

    );

    // Remove only previously linked previews that this save detached.
    if (previous) {
      const ids = (tiers: Workspace['tiers']) => tiers.flatMap(tier =>
        tier.items.flatMap(item => item?.previewId ? [item.previewId] : []));
      const retained = new Set(ids(workspace.tiers));
      const removed = ids(previous.tiers).filter(id => !retained.has(id));
      if (removed.length) {
        await db.collection<{ _id: string; owner: string }>('tier_item_images')
          .deleteMany({ owner: locals.user.id, _id: { $in: removed } });
      }
    }
    redirect(303, '/tierlists');
  }
};

function isSavedState(value: unknown): value is Pick<Workspace, 'tiers' |'categories'> {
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
					tier.items.every(isValidItem) &&
					typeof tier.archived === 'boolean' &&
					typeof tier.color === 'string'
				);
			}) &&
			Array.isArray(saved.categories) &&
			saved.categories.every((category: unknown) => typeof category === 'string')
		);
	};
  function isValidItem(value: unknown): boolean {
    if (!value || typeof value !== 'object') return false;
    const item = value as Record<string, unknown>;
    if (item.previewId !== undefined && (typeof item.previewId !== 'string' ||
        !/^[a-f0-9-]{36}$/.test(item.previewId) || !item.image)) return false;
    if (item.image !== undefined) {
        if (typeof item.image !== 'string' || item.image.length > maxImageLength) return false;
        const match = /^data:image\/(webp|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(item.image);
        if (!match || match[2].length % 4 !== 0) return false;
        const bytes = atob(match[2]);
        if (match[1] === 'webp') {
            if (!bytes.startsWith('RIFF') || bytes.slice(8, 15) !== 'WEBPVP8' ||
                ![' ', 'L', 'X'].includes(bytes[15])) return false;
        } else if (!bytes.startsWith('\xff\xd8\xff') || !bytes.endsWith('\xff\xd9')) return false;
    }
    return (typeof item.id === 'string' && typeof item.name === 'string' && typeof item.rank === 'string' &&
      (item.position === undefined || (typeof item.position === 'number' && Number.isSafeInteger(item.position) && item.position >= 0)) &&
      ['S', 'A', 'B', 'C', 'D', 'F', 'unranked'].includes(item.rank));
}