import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'

const PORT = 4329
const ORIGIN = `http://127.0.0.1:${PORT}`
const BUDGETS = { normal: 650_000, constrained: 450_000 }
const INITIAL_CHUNK_BUDGET = { javascript: 4, css: 2 }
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
      const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 })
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
      const javascriptChunks = [...unique.values()].filter((resource) => resource.path.endsWith('.js')).length
      const cssChunks = [...unique.values()].filter((resource) => resource.path.endsWith('.css')).length
      console.log(`network-check: ${tier} ${Math.round(total / 1000)} kB · ${resources.length} transfers / ${unique.size} unique · first photo ${firstPhotoMs} ms · content images ${contentImages} · JS/CSS ${javascriptChunks}/${cssChunks}`)
      for (const resource of [...resources].sort((a, b) => b.transferredBytes - a.transferredBytes).slice(0, 8)) {
        console.log(`  ${Math.round(resource.transferredBytes / 1000)} kB ${resource.path}`)
      }
      if (total > BUDGETS[tier]) throw new Error(`${tier} Home ${total} B exceeds ${BUDGETS[tier]} B`)
      if (firstPhotoMs > 2_500) throw new Error(`${tier} first Home photo took ${firstPhotoMs} ms`)
      if (contentImages > 4) throw new Error(`${tier} requested ${contentImages} initial editorial images`)
      if (javascriptChunks > INITIAL_CHUNK_BUDGET.javascript || cssChunks > INITIAL_CHUNK_BUDGET.css) {
        throw new Error(`${tier} loaded ${javascriptChunks} JS / ${cssChunks} CSS initial chunks`)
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
