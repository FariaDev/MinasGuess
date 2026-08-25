// This placeholder is replaced by scripts/fingerprint-sw.mjs after Vite copies
// the public directory to dist/client. Keep the template deterministic: the
// generated value is a SHA-256 of this file plus the unhashed runtime assets.
const VERSION = 'minasguess-__MINASGUESS_SW_FINGERPRINT__'
const SHELL_CACHE = `${VERSION}-shell`
const ASSET_CACHE = `${VERSION}-assets`
const IMMUTABLE_PREFIXES = [
  '/assets/',
  '/content/images/',
  '/audio/',
  '/fonts/',
  '/brand/',
  '/collectibles/',
  '/result-journey/',
]

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE)
    await cache.addAll(['/'])
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys()
    await Promise.all(names.filter((name) => !name.startsWith(VERSION)).map((name) => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request)
        if (response.ok) {
          const cache = await caches.open(SHELL_CACHE)
          cache.put('/', response.clone())
        }
        return response
      } catch {
        const cached = await caches.match('/')
        if (cached) return cached
        return new Response('Sem conexão. Abra o MinasGuess novamente quando voltar a ter internet.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
      }
    })())
    return
  }

  if (!IMMUTABLE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return
  event.respondWith((async () => {
    const cached = await caches.match(request)
    if (cached) return cached
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(ASSET_CACHE)
      cache.put(request, response.clone())
    }
    return response
  })())
})
