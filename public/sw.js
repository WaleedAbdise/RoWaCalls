self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));

self.addEventListener('push', event => {
  let invitation;
  try { invitation = event.data?.json(); } catch { /* Keep a generic incoming-call alert. */ }
  const mode = invitation?.mode === 'video' ? 'video' : 'voice';
  event.waitUntil(self.registration.showNotification('Incoming ROWA call', {
    body: `Open your private room to answer the ${mode} call.`,
    icon: '/icon-192.png',
    tag: invitation?.id ? 'rowa-call-' + invitation.id : 'rowa-call'
  }));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const room = windows.find(client => new URL(client.url).origin === self.location.origin);
    if (room) await room.focus();
    else await self.clients.openWindow('/');
  })());
});
