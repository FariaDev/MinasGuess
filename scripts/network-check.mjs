import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const PORT = 4329
const ORIGIN = `http://127.0.0.1:${PORT}`
const BUDGETS = { normal: 650_000, constrained: 450_000 }
const CRITICAL_CHUNK_BUDGET = { javascript: 4, css: 2 }
const PREPARED_MODE_CHUNK_BUDGET = { javascript: 14, css: 5 }
const MODE_TRANSITION_BUDGET_MS = 250
const viteManifest = JSON.parse(await readFile(new URL('../dist/client/.vite/manifest.json', import.meta.url), 'utf8'))
const criticalHomeAssets = collectStaticAssets(viteManifest, ['index.html'])
const preparedModeAssets = collectStaticAssets(viteManifest, [
  'index.html',
  'src/app/App.tsx',
  'src/screens/ModeSelection.tsx',
])
const server = spawn(process.execPath, ['./node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort', '--outDir', 'dist/client'], {
  stdio: ['ignore', 'pipe', 'pipe'],
})
let serverError = ''
server.stderr?.on('data', (chunk) => { serverError += String(chunk) })

try {
  await waitForServer()
  const browser = await chromium.launch({ headless: true })
  try {
    for (const tier of ['normal', 'constrained']) {
      const context = await browser.newContext({
        viewport: { width: 360, height: 740 },
        deviceScaleFactor: 2,
        // Count bytes from the network itself. A newly installed worker may
        // fetch navigation assets outside the page CDP session and otherwise
        // make the first-load transfer look smaller than it is.
        serviceWorkers: 'block',
      })
      if (tier === 'constrained') {
        await context.addInitScript(() => {
          Object.defineProperty(navigator, 'connection', {
            configurable: true,
            value: { saveData: true, effectiveType: '3g', addEventListener() {}, removeEventListener() {} },
          })
        })
      }
      const page = await context.newPage()
      const resources = []
      const responses = new Map()
      const cdp = await context.newCDPSession(page)
      await cdp.send('Network.enable')
      cdp.on('Network.responseReceived', ({ requestId, response }) => {
        const url = new URL(response.url)
        if (url.origin !== ORIGIN || response.status < 200 || response.status >= 400) return
        responses.set(requestId, { path: url.pathname, contentType: response.mimeType ?? '' })
      })
      cdp.on('Network.loadingFinished', ({ requestId, encodedDataLength }) => {
        const response = responses.get(requestId)
        if (!response) return
        resources.push({ ...response, transferredBytes: encodedDataLength })
        responses.delete(requestId)
      })
      const startedAt = performance.now()
      await page.goto(`${ORIGIN}/?screen=home`, { waitUntil: 'domcontentloaded' })
      await page.locator('[data-testid="atlas-clue-viewer"] img').first().evaluate((image) => image.complete && image.naturalWidth > 0
        ? undefined
        : new Promise((resolve, reject) => {
          image.addEventListener('load', resolve, { once: true })
          image.addEventListener('error', reject, { once: true })
        }))
      const firstPhotoMs = Math.round(performance.now() - startedAt)
      await page.waitForLoadState('networkidle')
      await page.waitForTimeout(850)
      const unique = new Map()
      for (const resource of resources) if (!unique.has(resource.path)) unique.set(resource.path, resource)
      const total = resources.reduce((sum, resource) => sum + resource.transferredBytes, 0)
      const contentImages = [...unique.values()].filter((resource) => resource.path.startsWith('/content/images/')).length
      const requestedChunks = [...unique.values()].filter((resource) => resource.path.endsWith('.js') || resource.path.endsWith('.css'))
      const unexpectedChunks = requestedChunks.filter((resource) => !preparedModeAssets.has(resource.path))
      const criticalChunkCounts = countChunks(criticalHomeAssets)
      const preparedChunkCounts = countChunks(preparedModeAssets)

      await page.evaluate(() => {
        globalThis.__minasGuessModeProbe = { loadingSeen: false, mark: performance.now() }
        const inspect = () => {
          const text = globalThis.document.body.innerText
          if (text.includes('Abrindo o caderno') || text.includes('Carregando…')) {
            globalThis.__minasGuessModeProbe.loadingSeen = true
          }
          if (text.includes('ESCOLHA O MODO') && globalThis.__minasGuessModeProbe.modeReadyAt === undefined) {
            globalThis.__minasGuessModeProbe.modeReadyAt = performance.now()
          }
        }
        const observer = new globalThis.MutationObserver(inspect)
        observer.observe(globalThis.document.body, { childList: true, characterData: true, subtree: true })
        globalThis.__minasGuessModeProbe.observer = observer
      })
      await page.getByText('Jogar agora', { exact: true }).first().click()
      await page.getByRole('heading', { name: 'ESCOLHA O MODO' }).waitFor({ state: 'visible' })
      const modeProbe = await page.evaluate(() => {
        globalThis.__minasGuessModeProbe.observer.disconnect()
        return globalThis.__minasGuessModeProbe
      })
      const modeTransitionMs = Math.round(modeProbe.modeReadyAt - modeProbe.mark)
      const loadingSeen = modeProbe.loadingSeen

      console.log(`network-check: ${tier} ${Math.round(total / 1000)} kB · ${resources.length} transfers / ${unique.size} unique · first photo ${firstPhotoMs} ms · Modos ${modeTransitionMs} ms · content images ${contentImages} · critical JS/CSS ${criticalChunkCounts.javascript}/${criticalChunkCounts.css} · prepared JS/CSS ${preparedChunkCounts.javascript}/${preparedChunkCounts.css}`)
      for (const resource of [...resources].sort((a, b) => b.transferredBytes - a.transferredBytes).slice(0, 8)) {
        console.log(`  ${Math.round(resource.transferredBytes / 1000)} kB ${resource.path}`)
      }
      if (total > BUDGETS[tier]) throw new Error(`${tier} Home ${total} B exceeds ${BUDGETS[tier]} B`)
      if (firstPhotoMs > 2_500) throw new Error(`${tier} first Home photo took ${firstPhotoMs} ms`)
      if (!Number.isFinite(modeTransitionMs)) throw new Error(`${tier} Home → Modos did not expose a measurable ready state`)
      if (modeTransitionMs > MODE_TRANSITION_BUDGET_MS) throw new Error(`${tier} Home → Modos took ${modeTransitionMs} ms`)
      if (loadingSeen) throw new Error(`${tier} Home → Modos exposed a loading fallback after preparation`)
      if (contentImages > 4) throw new Error(`${tier} requested ${contentImages} initial editorial images`)
      if (criticalChunkCounts.javascript > CRITICAL_CHUNK_BUDGET.javascript || criticalChunkCounts.css > CRITICAL_CHUNK_BUDGET.css) {
        throw new Error(`Home entrypoint contains ${criticalChunkCounts.javascript} JS / ${criticalChunkCounts.css} CSS critical chunks`)
      }
      if (preparedChunkCounts.javascript > PREPARED_MODE_CHUNK_BUDGET.javascript || preparedChunkCounts.css > PREPARED_MODE_CHUNK_BUDGET.css) {
        throw new Error(`Prepared Modos contains ${preparedChunkCounts.javascript} JS / ${preparedChunkCounts.css} CSS chunks`)
      }
      if (unexpectedChunks.length > 0) {
        throw new Error(`${tier} loaded unexpected Home chunks: ${unexpectedChunks.map((resource) => resource.path).join(', ')}`)
      }
      await context.close()
    }
  } finally {
    await browser.close()
  }
  console.log('NETWORK_BUDGET_OK')
} finally {
  server.kill('SIGTERM')
}

function collectStaticAssets(manifest, entryKeys) {
  const assets = new Set()
  const visited = new Set()
  const visit = (key) => {
    if (visited.has(key)) return
    visited.add(key)
    const entry = manifest[key]
    if (!entry) throw new Error(`Missing Vite manifest entry: ${key}`)
    if (entry.file) assets.add(`/${entry.file}`)
    for (const css of entry.css ?? []) assets.add(`/${css}`)
    for (const imported of entry.imports ?? []) visit(imported)
  }
  for (const key of entryKeys) visit(key)
  return assets
}

function countChunks(assets) {
  return {
    javascript: [...assets].filter((path) => path.endsWith('.js')).length,
    css: [...assets].filter((path) => path.endsWith('.css')).length,
  }
}

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    try {
      const response = await fetch(ORIGIN)
      if (response.ok) return
    } catch {
      // The preview server can still be binding its port.
    }
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error(`Vite preview did not start for network check${serverError ? `: ${serverError.trim()}` : ''}`)
}
