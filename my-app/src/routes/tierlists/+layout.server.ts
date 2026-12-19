import type { TierItem } from '#lib/tierItems.ts';
import { redirect } from '@sveltejs/kit';
import { db } from '#lib/mongo.js';
import type { LayoutServerLoad } from './$types';

type Workspace = {
    _id: string;
    categories: string[];
    tiers: {
        id: string;
        title: string;
        category: string;
        items: (string | Omit<TierItem, 'position'> & { position?: number })[];
        archived: boolean;
        color: string;
    }[];
};

export const load: LayoutServerLoad = async ({ locals }) => {
    if (!locals.user) {
        redirect(303, '/');
    }

    const workspace = await db.collection<Workspace>(
        'tierlist_workspaces'
    ).findOne({
        _id: locals.user.id
    });

    const tiers = (workspace?.tiers ?? []).map((tier) => ({
        ...tier,
        items: tier.items.map((item, index) => {
            // Capture legacy order before any home page edits.
            if (typeof item === 'string') {
                return { id: crypto.randomUUID(), name: item, rank: 'unranked' as const, position: index };
            }
            return { ...item, position: item.position ?? index };
        })
    }));
    const categories = [...new Set([
        ...(workspace?.categories ?? []),
        ...tiers.map((tier) => tier.category)
    ])];

    return {
        tiers,
        categories
    };
};