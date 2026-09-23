// The build replaces this placeholder after Vite has produced its manifest.
const VERSION = 'minasguess-__MINASGUESS_SW_FINGERPRINT__'
const OFFLINE_MANIFEST_URL = '/offline-assets.json'
const SHELL_CACHE = `${VERSION}-shell`
const ASSET_CACHE = `${VERSION}-assets`
const PREPARED_CACHE = `${VERSION}-prepared`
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
    // Prepared packages are retired only after a replacement succeeds.
    await Promise.all(names.filter((name) => !name.startsWith(VERSION) && !name.endsWith('-prepared')).map((name) => caches.delete(name)))
    await self.clients.claim()
  })())
})

self.addEventListener('message', (event) => {
  const port = event.ports[0]
  if (!port) return
  if (event.data?.type === 'GET_OFFLINE_VERSION') {
    port.postMessage({ type: 'version', version: VERSION })
    port.close()
    return
  }
  if (event.data?.type === 'QUOTE_MATCH') {
    event.waitUntil(replyWithQuote(event.data, port))
    return
  }
  if (event.data?.type !== 'PREPARE_MATCH') return
  const controller = new AbortController()
  port.onmessage = (messageEvent) => {
    if (messageEvent.data?.type === 'cancel') controller.abort()
  }
  port.start()
  event.waitUntil(prepareMatchAssets(event.data, port, controller.signal))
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
        const cached = await caches.match('/', { ignoreVary: true })
        if (cached) return cached
        return new Response('Sem conexão. Abra o MinasGuess novamente quando voltar a ter internet.', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        })
      }
    })())
    return
  }

  if (url.pathname === OFFLINE_MANIFEST_URL) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-store' })
        if (response.ok) return response
        throw new Error(`Manifest response ${response.status}`)
      } catch {
        const cached = await caches.match(request, { ignoreVary: true })
        return cached ?? new Response('Manifesto offline indisponível.', { status: 503 })
      }
    })())
    return
  }

  if (!IMMUTABLE_PREFIXES.some((prefix) => url.pathname.startsWith(prefix))) return
  event.respondWith((async () => {
    const cached = await caches.match(request, { ignoreVary: true, ignoreSearch: true })
    if (cached) return cached
    const response = await fetch(request)
    if (response.ok) {
      const cache = await caches.open(ASSET_CACHE)
      cache.put(request, response.clone())
    }
    return response
  })())
})

async function replyWithQuote(data, port) {
  try {
    const quote = await quoteMatchAssets(data)
    port.postMessage({ type: 'quote', ...quote.publicQuote })
  } catch (error) {
    port.postMessage({ type: 'error', message: error instanceof Error ? error.message : String(error) })
  } finally {
    port.close()
  }
}

async function prepareMatchAssets(data, port, signal) {
  try {
    const quote = await quoteMatchAssets(data)
    if (typeof data.packageId !== 'string' || data.packageId !== quote.publicQuote.packageId) {
      throw new Error('A configuração offline mudou. Prepare a partida novamente.')
    }
    const cache = await caches.open(PREPARED_CACHE)
    await cache.put(OFFLINE_MANIFEST_URL, quote.manifestResponse.clone())
    let transferredBytes = quote.manifestBytes
    let storedBytes = quote.manifestBytes

    for (const [index, url] of quote.urls.entries()) {
      if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
      const request = new Request(url, { credentials: 'same-origin' })
      const cached = await cache.match(request, { ignoreSearch: true })
      const expectedBytes = quote.manifest.assets[url]?.bytes ?? 0
      if (!cached) {
        const response = await fetch(request, { signal })
        if (!response.ok) throw new Error(`Falha ao guardar ${url} (${response.status})`)
        transferredBytes += await responseBytes(response)
        await cache.put(request, response)
      }
      storedBytes += expectedBytes
      port.postMessage({
        type: 'progress',
        completed: index + 1,
        total: quote.urls.length,
        transferredBytes,
        storedBytes,
      })
    }

    const cacheNames = await caches.keys()
    await Promise.all(cacheNames
      .filter((name) => name !== PREPARED_CACHE && name.endsWith('-prepared'))
      .map((name) => caches.delete(name)))
    port.postMessage({ type: 'done', ...quote.publicQuote })
  } catch (error) {
    port.postMessage(signal.aborted
      ? { type: 'cancelled' }
      : { type: 'error', message: error instanceof Error ? error.message : String(error) })
  } finally {
    port.close()
  }
}

async function quoteMatchAssets(data) {
  const profile = data.profile === 'competition' ? 'competition' : 'solo'
  const tier = data.tier === 'constrained' ? 'constrained' : 'normal'
  const requestedUrls = Array.isArray(data.urls) ? [...new Set(data.urls)] : []
  const loaded = await loadOfflineManifest()
  const assets = loaded.manifest.assets

  for (const url of requestedUrls) {
    if (typeof url !== 'string' || assets[url]?.group !== 'content') {
      throw new Error(`Recurso fora do manifesto offline: ${String(url)}`)
    }
  }

  const urls = Object.entries(assets).flatMap(([url, asset]) => {
    if (asset.tiers && !asset.tiers.includes(tier)) return []
    if (asset.profiles && !asset.profiles.includes(profile)) return []
    if (asset.group === 'shared') return [url]
    if (asset.group === 'normal-only') return [url]
    if (asset.group === 'shell' && asset.profiles?.includes(profile)) return [url]
    return []
  })
  urls.push(...requestedUrls)
  const uniqueUrls = [...new Set(urls)].sort()
  const totalBytes = loaded.bytes + uniqueUrls.reduce((total, url) => total + (assets[url]?.bytes ?? 0), 0)
  const packageId = await sha256(`${VERSION}\0${profile}\0${tier}\0${uniqueUrls.join('\0')}`)
  return {
    manifest: loaded.manifest,
    manifestBytes: loaded.bytes,
    manifestResponse: loaded.response,
    urls: uniqueUrls,
    publicQuote: {
      packageId,
      buildFingerprint: VERSION,
      estimatedBytes: totalBytes,
      assetCount: uniqueUrls.length + 1,
    },
  }
}

async function loadOfflineManifest() {
  let response
  try {
    response = await fetch(OFFLINE_MANIFEST_URL, { cache: 'no-store' })
  } catch {
    response = await caches.match(OFFLINE_MANIFEST_URL, { ignoreVary: true })
  }
  if (!response?.ok) throw new Error('O manifesto offline não está disponível.')
  const text = await response.clone().text()
  const manifest = JSON.parse(text)
  if (manifest.schemaVersion !== 1 || manifest.buildFingerprint !== VERSION || !manifest.assets) {
    throw new Error('O pacote offline pertence a outra versão do MinasGuess.')
  }
  return { manifest, response, bytes: new TextEncoder().encode(text).byteLength }
}

async function responseBytes(response) {
  const header = Number(response.headers.get('Content-Length') || 0)
  return header > 0 ? header : (await response.clone().arrayBuffer()).byteLength
}

async function sha256(value) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}
