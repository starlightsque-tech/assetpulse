/**
 * Assetpulse service worker — Web Push receiver.
 *
 * Kept deliberately small: it shows the notification the Worker encrypted for it
 * and routes the tap. It does not cache pages, so it can never serve a stale
 * build of the app.
 */
/* Bumped whenever the app shell changes so every installed PWA picks up the new
   build on its next launch (2026.12.16-1130: admin site-version auto-refresh, /version.json no-store; /signup renders the create-account page; wallet provider removed, Fund account card,
   /buy-crypto in-app provider popups). */
const SW_BUILD = '2026.12.19-0100';
/* Static assets are cached cache-first under a build-keyed cache so a repeat
   launch of the app opens from local storage. HTML pages and /api are NEVER
   cached — they always go to the network so the app can never serve a stale
   build. Large video clips are left to the browser HTTP cache. */
const ASSET_CACHE = 'ap-assets-' + SW_BUILD;
const MAX_ASSET_ENTRIES = 150;

self.addEventListener('install', () => {
  self.skipWaiting();
  /* Drop asset caches from older builds. */
  if (self.caches && caches.keys) {
    caches.keys().then((keys) => keys.forEach((k) => { if (k.startsWith('ap-assets-') && k !== ASSET_CACHE) caches.delete(k); })).catch(() => {});
  }
});
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  try {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => { if (k.startsWith('ap-assets-') && k !== ASSET_CACHE) return caches.delete(k); }));
  } catch (_) {}
  await self.clients.claim();
})()));

const isCacheableAsset = (url) =>
  url.origin === self.location.origin &&
  url.pathname.startsWith('/assets/') &&
  !url.pathname.startsWith('/assets/video/') &&
  !/\.(mp4|webm|mov)$/i.test(url.pathname);

async function trimAssetCache(cache) {
  try {
    const keys = await cache.keys();
    if (keys.length > MAX_ASSET_ENTRIES) {
      for (const req of keys.slice(0, keys.length - MAX_ASSET_ENTRIES)) await cache.delete(req);
    }
  } catch (_) {}
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (_) { return; }
  if (!isCacheableAsset(url)) return;
  event.respondWith((async () => {
    const cache = await caches.open(ASSET_CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && res.ok) cache.put(req, res.clone()).then(() => trimAssetCache(cache)).catch(() => {});
      return res;
    } catch (_) {
      return hit || Response.error();
    }
  })());
});
self.SW_BUILD = SW_BUILD;

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (_) {
    data = { title: 'Assetpulse', body: (event.data && event.data.text && event.data.text()) || '' };
  }

  const title = data.title || 'Assetpulse';
  const options = {
    body: data.body || '',
    icon: '/assets/icon-192.png',
    badge: '/assets/icon-192.png',
    tag: data.tag || undefined,
    renotify: !!data.tag,
    requireInteraction: false,
    data: { url: data.url || '/', caseId: data.caseId || null, kind: data.kind || 'chat' },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of list) {
      if (client.url.indexOf(self.registration.scope) === 0) {
        await client.focus();
        if ('navigate' in client) { try { await client.navigate(target); } catch (_) {} }
        return;
      }
    }
    await self.clients.openWindow(target);
  })());
});
