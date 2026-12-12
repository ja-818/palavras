const cacheName = 'brisa-local'
const files = [
  './', 'index.html', 'style.css', 'app.mjs', 'progress.mjs', 'words.mjs', 'game.mjs',
  'brisa.webp', 'sun.svg', 'brisa-192.png', 'brisa-512.png', 'app.webmanifest',
  'fonts/display.woff2', 'fonts/sans.woff2'
]
self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(files.map(path => new Request(path, { cache: 'reload' })))))
})
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith('brisa-') && key !== cacheName)
    .map(key => caches.delete(key)))).then(() => self.clients.claim()))
})
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return
  event.respondWith(caches.open(cacheName).then(async cache =>
    await cache.match(event.request, {ignoreSearch: true}) || fetch(event.request)))
})
