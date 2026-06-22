const CACHE_NAME = 'rwd-master-015-cache-v006';
self.addEventListener("install", event => { self.skipWaiting(); });
self.addEventListener("activate", event => {
  event.waitUntil((async()=>{
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", event => { /* network-first/offline-safe shell handled by browser cache */ });

// Build 015 cache bump
const RWD_BUILD_015 = 'SBA-A001-RWD-MASTER-015';
