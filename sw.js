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
const SW_BUILD = '2026.12.18-1503';
self.addEventListener('install', () => {
  self.skipWaiting();
  /* Drop any cache a previous build may have created. */
  if (self.caches && caches.keys) {
    caches.keys().then((keys) => keys.forEach((k) => caches.delete(k))).catch(() => {});
  }
});
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  try {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
  } catch (_) {}
  await self.clients.claim();
})()));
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
