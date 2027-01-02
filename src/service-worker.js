/// <reference types="@sveltejs/kit" />
/// <reference no-default-lib="true"/>
/// <reference lib="esnext" />
/// <reference lib="webworker" />

import { build, files, version } from '$service-worker';

const CACHE_NAME = `seeker-shell-${version}`;
const EXCLUDED_PRECACHE_FILES = new Set([
	'/og-card.png',
	'/robots.txt',
	'/sitemap.xml',
	'/llms.txt',
	'/.well-known/security.txt'
]);
// Only exclude legacy non-woff2 fonts — never match broad substrings like /demo/i or /admin/i
// against content-hashed /_app/immutable/chunks/<hash>.js paths (risk of hash collisions).
const EXCLUDED_BUILD_PATTERNS = [/\.ttf$/i, /\.woff$/i];
const PRECACHE_ASSETS = [
	'/index.html',
	'/404.html',
	...build.filter((asset) => !EXCLUDED_BUILD_PATTERNS.some((re) => re.test(asset))),
	...files.filter(
		(file) =>
			!EXCLUDED_PRECACHE_FILES.has(file) && !file.endsWith('.ttf') && !file.endsWith('.woff')
	)
];
const PRECACHE_SET = new Set(PRECACHE_ASSETS);

// Auth callbacks and live API origins must never be served from or written to cache.
const BYPASS_PATH_PREFIXES = ['/callback', '/auth/'];

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE_NAME)
			.then((cache) => cache.addAll(PRECACHE_ASSETS))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
			)
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (event) => {
	const { request } = event;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);

	// Never intercept cross-origin requests (Azure APIM, Scryfall, FX rates, CDNs).
	if (url.origin !== self.location.origin) return;

	// Never cache or intercept OAuth callback / auth routes.
	if (BYPASS_PATH_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return;

	// Network-first for SPA navigations, falling back to cached app shell when offline.
	if (request.mode === 'navigate') {
		event.respondWith(
			fetch(request)
				.then((response) => {
					const contentType = response.headers.get('content-type') || '';
					const isSpaShellPath = url.pathname === '/' || url.pathname === '/index.html';
					if (isSpaShellPath && response.ok && contentType.includes('text/html')) {
						const copy = response.clone();
						event.waitUntil(
							caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy))
						);
					}
					return response;
				})
				.catch(async () => {
					const isPrerendered = url.pathname === '/' || url.pathname === '/index.html';
					const fallbackOrder = isPrerendered
						? ['/index.html', '/404.html', '/']
						: ['/404.html', '/index.html', '/'];
					for (const candidate of fallbackOrder) {
						const match = await caches.match(candidate);
						if (match) return match;
					}
					return new Response('Offline. Please reconnect to load Seeker.', {
						status: 503,
						headers: { 'Content-Type': 'text/plain; charset=utf-8' }
					});
				})
		);
		return;
	}

	// Cache-first for immutable versioned build assets and precached static files.
	if (PRECACHE_SET.has(url.pathname)) {
		event.respondWith(caches.match(url.pathname).then((cached) => cached || fetch(request)));
		return;
	}

	// Runtime cache-first for content-hashed immutable chunks so lazy routes (/demo) stay usable offline.
	if (url.pathname.startsWith('/_app/immutable/')) {
		event.respondWith(
			caches.match(url.pathname).then(
				(cached) =>
					cached ||
					fetch(request).then((response) => {
						if (response.ok) {
							const copy = response.clone();
							event.waitUntil(
								caches.open(CACHE_NAME).then((cache) => cache.put(url.pathname, copy))
							);
						}
						return response;
					})
			)
		);
		return;
	}
});
