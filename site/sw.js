const cacheName = 'brisa-local'
const files = [
  './', 'index.html', 'style.css', 'app.mjs', 'progress.mjs', 'words.mjs', 'game.mjs', 'grids.mjs',
  'brisa.webp', 'sun.svg', 'brisa-192.png', 'brisa-512.png', 'app.webmanifest',
  'fonts/display.woff2', 'fonts/sans.woff2'
]

async function install() {
  const cache = await caches.open(cacheName)
  await cache.addAll(files.map(path => new Request(path, { cache: 'reload' })))
  await self.skipWaiting()
}

async function activate() {
  const keys = (await caches.keys()).filter(key => key.startsWith('brisa-') && key !== cacheName)
  // A returning player may already be looking at the cached five-letter game.
  // Refresh only during this one-time migration and only within this game's scope.
  const legacy = await Promise.all(keys.map(async key => !(await (await caches.open(key)).match('grids.mjs'))))
  await Promise.all(keys.map(key => caches.delete(key)))
  await self.clients.claim()
  if (legacy.some(Boolean)) {
    const windows = await self.clients.matchAll({type:'window'})
    // Waiting for these navigations here would block their fetches on activation.
    void Promise.allSettled(windows.filter(tab => tab.url.startsWith(self.registration.scope))
      .map(tab => tab.navigate(tab.url)))
  }
}

self.addEventListener('install', event => event.waitUntil(install()))
self.addEventListener('activate', event => event.waitUntil(activate()))
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || !event.request.url.startsWith(self.registration.scope)) return
  event.respondWith(caches.open(cacheName).then(async cache =>
    await cache.match(event.request, {ignoreSearch: true}) || fetch(event.request)))
})
