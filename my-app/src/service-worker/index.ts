import { version } from '$app/env';
import { self } from '$app/service-worker';
import { immutable, assets } from '$app/manifest';
import { resolve } from '$app/paths';

const CACHE = `cache-${version}`;
const IMPORT_FILES = 'import-files'

const ASSETS = [
	...immutable.map((asset) => resolve(asset.path)),
	...assets.map((asset) => resolve(asset.path))
];

self.addEventListener('install', (event) => {
	async function addFilesToCache() {
		const cache = await caches.open(CACHE);
		await cache.addAll(ASSETS);
	}

	event.waitUntil(addFilesToCache());
});

self.addEventListener('activate', (event) => {
	// Remove previous cached data from disk
	async function deleteOldCaches() {
		for (const key of await caches.keys()) {
			if (key !== CACHE && key != IMPORT_FILES) await caches.delete(key);
		}
	}
	event.waitUntil(deleteOldCaches());
});

self.addEventListener('fetch', (event) => {

	const url = new URL(event.request.url);

	if (event.request.method === 'POST' && url.pathname === resolve('/tierlists/add-file')) {
		event.respondWith(handleFileImport(event.request));
		return;
	}

	// ignore POST requests etc
	if (event.request.method !== 'GET') return;
	// ignore chrome extention requests.
	if (event.request.url.startsWith("chrome-extension://")) return

	async function respond() {
		const url = new URL(event.request.url);
		const cache = await caches.open(CACHE);

		if (ASSETS.includes(url.pathname)) {
			const response = await cache.match(url.pathname);

			if (response) {
				return response;
			}
		}

		try {
			const response = await fetch(event.request);

			if (response.status === 200 && !response.headers.get('cache-control')?.includes('no-store')) {
				void cache.put(event.request, response.clone());
			}

            return response;
            
		} catch (error) {
			const response = await cache.match(event.request);

			if (response) {
				return response;
			}
			throw error;
		}
	}

	async function handleFileImport(request: Request) {
			try {

				const formData = await event.request.formData();
				const file = formData.get("image")

				if (file instanceof File) {
					const cache = await caches.open(IMPORT_FILES);
					await cache.put("/shared-image", new Response(file));
				}

				const redirectUrl = new URL("/tierlists?shared=1", self.location.origin).href;
				return Response.redirect(redirectUrl, 303);

			} catch (error) {
				console.error("Service Worker Error: ", error);
				const errorUrl = new URL("/tierlists?error=share_failed", self.location.origin).href;
				return Response.redirect(errorUrl, 303);
			}		
		}

	event.respondWith(respond());
});