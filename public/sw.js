// Shows offline.html when a page is opened without a connection. Nothing else is stored, so visitors always
// get the newest version of the site. Changed offline.html? Raise the number, so browsers fetch it again.
const CACHE = 'offline-2'

addEventListener('install', (e) => {
  skipWaiting()
  e.waitUntil(caches.open(CACHE).then((c) => c.add('/offline.html')))
})
addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => clients.claim()),
  )
})
addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return
  e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html')))
})
