// Service Worker لورشة: يفتح الواجهة بلا إنترنت ويحدّث نفسه عند توفر نسخة جديدة.
// الصفحات: الشبكة أولًا ثم النسخة المخزّنة. الملفات الثابتة: المخزّنة مع تحديث في الخلفية.
// طلبات Supabase وملفات APK والإدارة لا تُخزَّن أبدًا.
const VERSION = 'warsha-v3';
const BASE = new URL(self.registration.scope).pathname;
const SHELL = [BASE, `${BASE}manifest.webmanifest`, `${BASE}icon-192.png`, `${BASE}warsha-mark.svg`, `${BASE}apps.json`];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.allSettled(SHELL.map((url) => cache.add(url)));
    try {
      const html = await (await fetch(BASE, { cache: 'no-store' })).text();
      const assets = [...html.matchAll(/(?:href|src)="(\/[^"]*_astro\/[^"]+)"/g)].map((m) => m[1]);
      await Promise.allSettled([...new Set(assets)].map((url) => cache.add(url)));
    } catch { /* يُخزَّن لاحقًا عند أول استخدام */ }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  if (url.pathname.startsWith(`${BASE}admin`) || url.pathname.endsWith('.apk') || url.pathname.endsWith('sw.js')) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const fresh = await fetch(request);
        if (fresh.ok) cache.put(BASE, fresh.clone());
        return fresh;
      } catch {
        return (await cache.match(BASE)) || (await cache.match(request)) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(request);
    const refresh = fetch(request).then((res) => { if (res.ok) cache.put(request, res.clone()); return res; }).catch(() => cached);
    return cached || refresh;
  })());
});
