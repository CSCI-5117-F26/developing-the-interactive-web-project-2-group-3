
import {fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/mongo.js';
import type { Actions, PageServerLoad } from './$types';

type Workspace={
    _id: string;
    categories: string[];
    tiers: {
    id: string;
    title: string;
    category: string;
    items: string[];
    archived: boolean;
    color: string;
  }[];

};
export const load:PageServerLoad = async ({ locals }) => {

    if (!locals.user) {
    redirect(303, "/");
    }
  
    const workspace= await db.collection<Workspace>("tierlist_workspaces").findOne({
        _id:locals.user.id

    });

    const tiers = workspace?.tiers ?? [];
    const categories = [...new Set([
        ...(workspace?.categories ?? []),
        ...tiers.map((tier) => tier.category)
    ])];

    return {
        tiers,
        categories
    };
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
    await db.collection<Workspace>('tierlist_workspaces').updateOne(
      { _id: locals.user.id },
      { $set: { tiers: workspace.tiers, categories: workspace.categories } },
      { upsert: true }

    );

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
					tier.items.every((item: unknown) => typeof item === 'string') &&
					typeof tier.archived === 'boolean' &&
					typeof tier.color === 'string'
				);
			}) &&
			Array.isArray(saved.categories) &&
			saved.categories.every((category: unknown) => typeof category === 'string')
		);
	};