self.addEventListener('install', (event) => {
  // Make it active immediately
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // Clear all caches created by the old PWA
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));

    // Unregister this SW
    await self.registration.unregister();

    // Take control of existing clients and nudge them to reload once
    const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of clientsList) {
      // Reload to ensure they’re now network-controlled (no SW)
      client.navigate(client.url);
    }
  })());
});
