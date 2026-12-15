import type { LayoutServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { MONGODB_URI } from '$app/env/private';
import { BSON, MongoClient } from 'mongodb';
import { attachDatabasePool } from '@vercel/functions';
import { getRequestEvent } from '$app/server';
const EJSON = BSON.EJSON;

const client = new MongoClient(MONGODB_URI);
attachDatabasePool(client);

export const load: LayoutServerLoad = async ({ params }) => {
	const database = client.db('project2');
	// planned design: a board has fixed sounds, so store them "flat"
	// each user has one board, so store id by userid (rather than generic)

	const event = getRequestEvent()
	const user = event.locals.user;

	
	let to_dos = null

	if(!to_dos) {
		to_dos = []
	}
	return {user: user}
};