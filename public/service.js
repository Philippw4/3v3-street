/* global self, fetch */
// Network-only navigation. No game state, invite URLs or code bundles in CacheStorage.
self.addEventListener('fetch', (event) => {
  if (event.request.mode === 'navigate')
    event.respondWith(fetch(event.request, { cache: 'no-store' }))
})
