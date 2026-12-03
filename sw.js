'use strict';

/*
 * Offline support for the iPad kiosk.
 * Needs HTTPS (or localhost). After the first visit the whole quiz, including every artwork,
 * runs without a network connection.
 *
 * To roll out new artwork files or a new look, change CACHE_VERSION: the iPad fetches everything again.
 * (Page, styles and questions.json are always taken from the network first, so those update by themselves.)
 */
const CACHE_VERSION = 'v1';
const CACHE = 'original-or-fake-' + CACHE_VERSION;
const CORE = [
  './',
  './index.html',
  './quiz.css',
  './questions.json',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);

    // Every image mentioned in questions.json and in the start page (the example images).
    const urls = new Set();
    try {
      const data = await (await fetch('./questions.json', { cache: 'no-store' })).json();
      data.questions.forEach((question) => question.options.forEach((option) => urls.add(option.image)));
      const page = await (await fetch('./index.html', { cache: 'no-store' })).text();
      for (const match of page.matchAll(/src="(\.\/assets\/[^"]+)"/g)) urls.add(match[1]);
    } catch (error) { /* offline install: whatever is cached is used */ }
    await Promise.all([...urls].map((url) => cache.add(url).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((name) => name.startsWith('original-or-fake-') && name !== CACHE).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  // Artwork: cache first (fast, works offline).
  if (request.destination === 'image') {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
      return response;
    })());
    return;
  }

  // Everything else: network first, cached copy when offline.
  event.respondWith((async () => {
    try {
      const response = await fetch(request);
      if (response.ok) (await caches.open(CACHE)).put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await caches.match(request, { ignoreSearch: true });
      if (cached) return cached;
      if (request.mode === 'navigate') return caches.match('./index.html');
      throw error;
    }
  })());
});
