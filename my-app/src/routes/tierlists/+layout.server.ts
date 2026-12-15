import { redirect } from '@sveltejs/kit';
import { db } from '#lib/mongo.js';
import type { LayoutServerLoad } from './$types';
type TierItem = {
    id: string;
    name: string;
    rank: 'S' | 'A' | 'B' | 'C' | 'D' | 'F' | 'unranked';
};

type Workspace = {
    _id: string;
    categories: string[];
    tiers: {
        id: string;
        title: string;
        category: string;
        items: (string | TierItem)[];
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
        items: tier.items.map((item) =>
            typeof item === 'string'
                ? { id: crypto.randomUUID(), name: item, rank: 'unranked' as const }
                : item
        )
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