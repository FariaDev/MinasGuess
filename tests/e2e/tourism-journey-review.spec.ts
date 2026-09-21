import { expect, test } from '@playwright/test'

const viewports = [
  { width: 360, height: 740 },
  { width: 873, height: 536 },
  { width: 1280, height: 800 },
] as const

test('uses tourism as a responsive transition between rounds and keeps planning in the result notebook', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Exact review viewports run once in Chromium.')

  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await page.goto('/?screen=quiz&prototype=tourism&variant=roteiro')
    await expect(page).toHaveURL(/variant=entre-paradas/)
    await expect(page.getByTestId('quiz-question')).toHaveText('Carmo de Minas')
    await expect(page.getByTestId('quiz-tourism-transition')).toHaveCount(0)
    await expect(page.getByRole('link', { name: /Planejar no portal oficial/i })).toHaveCount(0)
    await expect(page.getByText('Esta cidade entrou nos seus planos?')).toHaveCount(0)

    await page.getByTestId('quiz-continue').scrollIntoViewIfNeeded()
    await page.getByTestId('quiz-continue').click()

    const transition = page.getByTestId('quiz-tourism-transition')
    await expect(transition).toBeVisible()
    await expect(transition).toContainText('Carmo de Minas')
    await expect(transition).toContainText('entrou no seu Caderno')
    await expect(transition).toContainText('Para conhecer uma praça serrana com coreto e igreja e provar a identidade do café de altitude.')
    await expect(page.getByTestId('tourism-transition-stops').locator('li')).toHaveCount(6)
    await expect(transition).not.toContainText('Um dia')
    await expect(transition).not.toContainText('Ver o Coreto Chico Cascateiro')
    await expect(transition.getByText('Esta cidade entrou nos seus planos?')).toBeVisible()
    await expect(transition.getByRole('link', { name: /Planejar visita/i })).toBeVisible()
    const wantToVisit = transition.getByRole('button', { name: 'Quero conhecer' })
    const alreadyVisited = transition.getByRole('button', { name: 'Já conheço' })
    const notNow = transition.getByRole('button', { name: 'Agora não' })
    await expect(wantToVisit).toHaveAttribute('aria-pressed', 'false')
    await expect(alreadyVisited).toHaveAttribute('aria-pressed', 'false')
    await expect(notNow).toHaveAttribute('aria-pressed', 'false')
    await wantToVisit.click()
    await expect(wantToVisit).toHaveAttribute('aria-pressed', 'true')
    await expect(transition.getByRole('status')).toHaveText('Guardado na Minha rota.')

    const markerOffset = await transition.evaluate((element) => {
      const marker = element.querySelector<HTMLElement>('[data-testid="tourism-transition-marker"]')
      const currentStop = element.querySelector<HTMLElement>('[data-stop-state="current"] > span')
      if (!marker || !currentStop) return Number.POSITIVE_INFINITY
      const markerBox = marker.getBoundingClientRect()
      const stopBox = currentStop.getBoundingClientRect()
      return Math.abs((markerBox.left + markerBox.width / 2) - (stopBox.left + stopBox.width / 2))
    })
    expect(markerOffset).toBeLessThanOrEqual(1)

    const transitionBox = await transition.evaluate((element) => element.getBoundingClientRect().toJSON())
    expect(transitionBox.x).toBe(0)
    expect(transitionBox.y).toBe(0)
    expect(transitionBox.width).toBe(viewport.width)
    expect(transitionBox.height).toBeGreaterThanOrEqual(viewport.height)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)

    const continueNow = page.getByTestId('tourism-transition-continue')
    const continueSize = await continueNow.evaluate((button) => button.getBoundingClientRect().toJSON())
    expect(continueSize.height).toBeGreaterThanOrEqual(44)
    await continueNow.click()
    await expect(transition).toHaveCount(0)
    await expect(page.getByTestId('quiz-screen')).toHaveAttribute('data-phase', 'active-round')
  }

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/?screen=quiz&prototype=tourism&variant=entre-paradas')
  await page.getByTestId('quiz-continue').click()
  await expect(page.getByTestId('quiz-tourism-transition')).toBeVisible()
  await page.waitForTimeout(6_000)
  await expect(page.getByTestId('quiz-tourism-transition')).toBeVisible()
  await expect(page.getByTestId('quiz-screen')).toHaveAttribute('data-phase', 'answered-feedback')
  await page.getByTestId('tourism-transition-continue').click()
  await expect(page.getByTestId('quiz-tourism-transition')).toHaveCount(0)
  await expect(page.getByTestId('quiz-screen')).toHaveAttribute('data-phase', 'active-round')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?screen=quiz&prototype=tourism&variant=entre-paradas')
  await page.getByTestId('quiz-continue').click()
  await expect(page.getByTestId('tourism-transition-marker')).toHaveCSS('animation-name', 'none')
  await page.waitForTimeout(1_000)
  await expect(page.getByTestId('quiz-tourism-transition')).toBeVisible()
  await page.getByTestId('tourism-transition-continue').click()
  await expect(page.getByTestId('quiz-tourism-transition')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('minasguess_travel_progress_v1'))).toBeNull()

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/?screen=result&preview=board')
  await page.locator('[data-testid^="result-route-notebook-"]').first().click()
  const notebook = page.getByTestId('city-notebook-travel-card')
  await expect(notebook).toContainText('Por que conhecer')
  await expect(notebook).toContainText('Ritmo ideal')
  await expect(notebook).toContainText('Experiências')
  await expect(notebook.getByRole('link', { name: /Planejar no portal oficial/i })).toBeVisible()
})

test('keeps one continuous map behind the final Pablo journey overview', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The full animated review runs once in Chromium.')
  test.setTimeout(90_000)

  for (const reviewViewport of viewports) {
    await page.setViewportSize(reviewViewport)
    await page.goto('/?screen=result&preview=journey')

    const journey = page.getByTestId('post-match-journey')
    const viewport = page.getByTestId('journey-viewport')
    await expect(journey).toHaveAttribute('data-journey-stage', 'revealing')
    const canvasSize = await journey.locator('canvas').evaluate((canvas) => ({ width: canvas.width, height: canvas.height }))
    expect(Math.max(canvasSize.width, canvasSize.height)).toBeLessThanOrEqual(2_048)

    const visiblePosts = page.locator('[data-post-id]:not([aria-hidden="true"])')
    await expect(visiblePosts).toHaveCount(1)

    for (let step = 0; step < 5; step += 1) {
      await expect(viewport).toHaveAttribute('data-journey-interaction', 'focused', { timeout: 20_000 })
      if (step === 0) {
        const hint = page.getByTestId('journey-interaction-hint')
        await expect(hint).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
        await expect(hint).toHaveCSS('border-style', 'none')
        await expect(hint).toHaveCSS('box-shadow', 'none')
      }
      await viewport.click({ force: true })
      if (step < 4) {
        await expect(viewport).toHaveAttribute('data-journey-interaction', 'traveling')
      }
    }

    await expect(visiblePosts).toHaveCount(5)
    await expect(viewport).toHaveAttribute('data-journey-interaction', 'scrolling', { timeout: 5_000 })
    await viewport.click({ force: true })
    await expect(journey).toHaveAttribute('data-journey-stage', 'overview', { timeout: 15_000 })

    // O mapa existe uma única vez, em coordenadas do mundo (.world). A cópia
    // fixa no viewport (.mapBackdrop) foi removida: ela rendia o mesmo mapa em
    // outra escala/offset e criava a emenda com rio duplicado no overview.
    await expect(page.getByTestId('journey-map-backdrop')).toHaveCount(0)
    const worldImage = await page.getByTestId('journey-world').evaluate((element) => getComputedStyle(element).backgroundImage)
    expect(worldImage).toContain('mapa-sul-minas.avif')
    // Um único bloco image-set (avif/webp/png) — nenhuma segunda cópia do mapa.
    expect(worldImage.match(/image-set\(/g)).toHaveLength(1)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    const skipSize = await page.getByTestId('journey-skip').evaluate((button) => button.getBoundingClientRect().toJSON())
    expect(skipSize.width).toBeGreaterThanOrEqual(44)
    expect(skipSize.height).toBeGreaterThanOrEqual(44)
  }
})
