import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'

const PORT = 4330
const ORIGIN = `http://127.0.0.1:${PORT}`
const server = spawn(process.execPath, ['./node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort', '--outDir', 'dist/client'], {
  stdio: ['ignore', 'pipe', 'pipe'],
})
let serverError = ''
server.stderr?.on('data', (chunk) => { serverError += String(chunk) })

try {
  await waitForServer()
  const browser = await chromium.launch({ headless: true })
  try {
    const context = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 })
    const page = await context.newPage()
    const pageErrors = []
    const requestFailures = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
    page.on('requestfailed', (request) => requestFailures.push(`${new URL(request.url()).pathname}: ${request.failure()?.errorText ?? 'failed'}`))
    await page.goto(`${ORIGIN}/?screen=home`, { waitUntil: 'domcontentloaded' })
    await page.evaluate(() => navigator.serviceWorker.ready)
    if (!await page.evaluate(() => Boolean(navigator.serviceWorker.controller))) {
      await page.reload({ waitUntil: 'domcontentloaded' })
    }

    await page.getByRole('button', { name: 'Jogar agora' }).first().click()
    await page.getByRole('button', { name: /Preparar partida offline/ }).click()
    await page.getByRole('status').filter({ hasText: 'Pronto para jogar offline' }).waitFor({ timeout: 120_000 })

    const prepared = await page.evaluate(() => {
      const raw = sessionStorage.getItem('minasguess:prepared-match:v2')
      if (!raw) return null
      const descriptor = JSON.parse(raw)
      return {
        cities: descriptor.plans?.[0]?.cityOrder?.length ?? 0,
        plans: descriptor.plans?.length ?? 0,
        packageId: descriptor.packageId,
        estimatedBytes: descriptor.estimatedBytes,
        fingerprint: descriptor.buildFingerprint,
      }
    })
    if (!prepared || prepared.cities !== 6 || prepared.plans !== 1
      || !/^[a-f0-9]{64}$/.test(prepared.packageId) || prepared.estimatedBytes > 4_000_000) {
      throw new Error(`Invalid prepared descriptor: ${JSON.stringify(prepared)}`)
    }

    const cacheAudit = await page.evaluate(async () => {
      const names = await globalThis.caches.keys()
      const keys = (await Promise.all(names.map(async (name) => (await globalThis.caches.open(name)).keys()))).flat()
      const shellKeys = keys.map((request) => new URL(request.url).pathname).filter((path) => path.startsWith('/assets/'))
      return { controller: navigator.serviceWorker.controller?.scriptURL ?? null, names, shellKeys }
    })
    if (!cacheAudit.controller || !cacheAudit.shellKeys.some((path) => /\/assets\/index-.*\.js$/.test(path))) {
      throw new Error(`Prepared cache did not include the application shell: ${JSON.stringify(cacheAudit)}`)
    }

    const constrainedQuote = await page.evaluate(async () => {
      const names = await globalThis.caches.keys()
      const preparedName = names.find((name) => name.endsWith('-prepared'))
      if (!preparedName || !navigator.serviceWorker.controller) return null
      const requests = await (await globalThis.caches.open(preparedName)).keys()
      const urls = requests
        .map((request) => new URL(request.url).pathname)
        .filter((path) => path.startsWith('/content/images/'))
        .map((path) => path.replace('/720.', '/480.'))
      return await new Promise((resolve, reject) => {
        const channel = new MessageChannel()
        channel.port1.onmessage = (event) => event.data?.type === 'quote'
          ? resolve(event.data)
          : reject(new Error(event.data?.message ?? 'Constrained quote failed'))
        navigator.serviceWorker.controller.postMessage({ type: 'QUOTE_MATCH', profile: 'solo', tier: 'constrained', urls }, [channel.port2])
      })
    })
    if (!constrainedQuote || constrainedQuote.estimatedBytes > 2_000_000) {
      throw new Error(`Constrained prepared package exceeds 2 MB: ${JSON.stringify(constrainedQuote)}`)
    }
    console.log(`OFFLINE_CONSTRAINED_BUDGET_OK ${(constrainedQuote.estimatedBytes / 1_000_000).toFixed(2)} MB stored`)

    await context.setOffline(true)
    await page.reload({ waitUntil: 'domcontentloaded' })
    try {
      await page.getByRole('button', { name: 'Iniciar partida preparada' }).waitFor({ timeout: 15_000 })
    } catch (error) {
      const diagnostic = await page.evaluate(() => ({
        body: globalThis.document.body.innerText.slice(0, 1_000),
        controller: navigator.serviceWorker.controller?.scriptURL ?? null,
        prepared: sessionStorage.getItem('minasguess:prepared-match:v2'),
        url: globalThis.location.href,
      })).catch(() => ({ body: '', prepared: null, url: page.url() }))
      throw new Error(`Offline reload did not restore the prepared match: ${JSON.stringify({ diagnostic, pageErrors, requestFailures })}`, { cause: error })
    }
    await page.getByRole('button', { name: 'Iniciar partida preparada' }).click()
    await playRounds(page, 6)

    const journey = page.getByTestId('post-match-journey')
    const result = page.getByTestId('result-screen')
    await Promise.race([
      journey.waitFor({ timeout: 20_000 }),
      result.waitFor({ timeout: 20_000 }),
    ])
    if (await journey.count()) await page.getByTestId('journey-skip').click({ force: true })
    await result.waitFor({ timeout: 15_000 })
    if (await result.getAttribute('data-result-phase') !== 'board') throw new Error('Offline result board did not finish')
    console.log(`OFFLINE_MATCH_OK ${prepared.cities} cities · ${(prepared.estimatedBytes / 1_000_000).toFixed(2)} MB stored · ${prepared.fingerprint}`)

    await context.setOffline(false)
    await page.goto(`${ORIGIN}/?screen=modes`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('tab', { name: 'Competição' }).click()
    await page.getByTestId('mode-play').click()
    await page.getByRole('button', { name: /Preparar partida offline/ }).click()
    const largePackageConfirm = page.getByRole('button', { name: 'Continuar' })
    const competitionReady = page.getByRole('status').filter({ hasText: 'Pronto para jogar offline' })
    const settledPreparation = page.locator('[data-phase="confirm"], [data-phase="ready"]')
    await settledPreparation.waitFor({ timeout: 120_000 })
    const preparationState = await settledPreparation.getAttribute('data-phase')
    if (preparationState === 'confirm') {
      await largePackageConfirm.click()
      await competitionReady.waitFor({ timeout: 120_000 })
    }

    const preparedCompetition = await page.evaluate(() => {
      const raw = sessionStorage.getItem('minasguess:prepared-match:v2')
      if (!raw) return null
      const descriptor = JSON.parse(raw)
      return {
        kind: descriptor.scope?.kind,
        format: descriptor.scope?.format,
        plans: descriptor.plans?.length ?? 0,
        nextPlanIndex: descriptor.nextPlanIndex,
      }
    })
    if (!preparedCompetition || preparedCompetition.kind !== 'competition'
      || preparedCompetition.format !== 'single' || preparedCompetition.plans !== 2
      || preparedCompetition.nextPlanIndex !== 0) {
      throw new Error(`Invalid prepared competition: ${JSON.stringify(preparedCompetition)}`)
    }

    await context.setOffline(true)
    await page.getByRole('button', { name: 'Começar disputa' }).click()
    await page.getByRole('button', { name: 'Começar minha vez' }).click()
    await playRounds(page, 6)
    await page.getByRole('button', { name: /Passar para/ }).click()
    await page.getByRole('button', { name: 'Começar minha vez' }).click()
    await playRounds(page, 6)
    await page.getByRole('button', { name: 'Voltar à Home' }).waitFor({ timeout: 20_000 })
    console.log(`OFFLINE_COMPETITION_OK ${preparedCompetition.plans} ordered plans · ${preparedCompetition.format}`)

    await context.setOffline(false)
    await context.close()
  } finally {
    await browser.close()
  }
} finally {
  server.kill('SIGTERM')
}

async function playRounds(page, count) {
  for (let round = 1; round <= count; round += 1) {
    const quiz = page.getByTestId('quiz-screen')
    await quiz.waitFor({ timeout: 15_000 })
    const correct = await quiz.getAttribute('data-correct-option')
    if (!correct) throw new Error(`Round ${round} did not expose its correct option`)
    await page.getByTestId(`answer-option-${correct}`).click()
    const feedback = page.getByTestId('quiz-continue')
    await feedback.waitFor({ timeout: 15_000 })
    await feedback.click()
    await page.getByTestId('tourism-transition-continue').click()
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
  throw new Error(`Vite preview did not start for offline check${serverError ? `: ${serverError.trim()}` : ''}`)
}
