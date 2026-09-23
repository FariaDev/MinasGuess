import { spawn } from 'node:child_process'
import { chromium, devices } from '@playwright/test'

const PORT = 4331
const ORIGIN = `http://127.0.0.1:${PORT}`
const FONT_DELAY_MS = 2_500
const RUNS = 3
// Mobile carrega o histórico de regressão corrigido (swap de fontes: 0,0403 → 0,0000).
// No desktop, a Home mantém um deslocamento de ordem de primeira pintura de ~0,015,
// anterior a esta rodada e independente de fontes/wrap/rAF (diagnóstico no AGENTS.md);
// o teto maior mantém a mesma classe de regressão detectável (0,0225 antes da correção).
const CLS_BUDGET = { mobile: 0.005, desktop: 0.02 }
const VIEWPORTS = [
  { name: 'mobile', context: { ...devices['Pixel 5'] } },
  { name: 'desktop', context: { viewport: { width: 1335, height: 949 }, deviceScaleFactor: 1 } },
]

const server = spawn(process.execPath, ['./node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort', '--outDir', 'dist/client'], {
  stdio: ['ignore', 'pipe', 'pipe'],
})
let serverError = ''
server.stderr?.on('data', (chunk) => { serverError += String(chunk) })

try {
  await waitForServer()
  const browser = await chromium.launch({ headless: true })
  try {
    for (const { name, context } of VIEWPORTS) {
      for (let run = 1; run <= RUNS; run += 1) {
        const browserContext = await browser.newContext(context)
        const page = await browserContext.newPage()
        await page.route('**/fonts/**', async (route) => {
          await new Promise((resolve) => setTimeout(resolve, FONT_DELAY_MS))
          await route.continue()
        })
        await page.addInitScript(() => {
          globalThis.__minasGuessCls = 0
          new globalThis.PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) globalThis.__minasGuessCls += entry.value
            }
          }).observe({ type: 'layout-shift', buffered: true })
        })
        await page.goto(`${ORIGIN}/?screen=home`, { waitUntil: 'load' })
        await page.evaluate(async () => {
          await Promise.allSettled([...globalThis.document.fonts].map((face) => face.load()))
          await globalThis.document.fonts.ready
        })
        await page.waitForTimeout(FONT_DELAY_MS + 1_500)
        const cls = await page.evaluate(() => globalThis.__minasGuessCls)
        console.log(`cls-check: ${name} run ${run} · CLS ${cls.toFixed(4)}`)
        if (cls > CLS_BUDGET[name]) {
          throw new Error(`${name} run ${run} measured CLS ${cls.toFixed(4)} with fonts delayed ${FONT_DELAY_MS} ms (budget ${CLS_BUDGET[name]})`)
        }
        await browserContext.close()
      }
    }
  } finally {
    await browser.close()
  }
  console.log('CLS_STABILITY_OK')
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
  throw new Error(`Vite preview did not start for CLS check${serverError ? `: ${serverError.trim()}` : ''}`)
}
