/**
 * Assetpulse service worker — Web Push receiver.
 *
 * Kept deliberately small: it shows the notification the Worker encrypted for it
 * and routes the tap. It does not cache pages, so it can never serve a stale
 * build of the app.
 */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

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
