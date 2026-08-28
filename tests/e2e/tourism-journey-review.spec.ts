import { expect, test } from '@playwright/test'

const variants = ['passaporte', 'roteiro', 'postal'] as const
const viewports = [
  { width: 360, height: 740 },
  { width: 873, height: 536 },
  { width: 1280, height: 800 },
] as const

test('keeps all tourism prototypes complete, responsive, and shareable', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Exact review viewports run once in Chromium.')

  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    for (const variant of variants) {
      await page.goto(`/?screen=quiz&prototype=tourism&variant=${variant}`)
      const prototype = page.getByTestId('quiz-tourism-prototype')
      await expect(prototype).toHaveAttribute('data-prototype-variant', variant)
      await expect(page.getByTestId('quiz-question')).toHaveText('Carmo de Minas')
      await expect(prototype).toContainText('Para conhecer uma praça serrana com coreto e igreja e provar a identidade do café de altitude.')
      await expect(prototype).toContainText('Um dia')
      await expect(prototype).toContainText('Ver o Coreto Chico Cascateiro')
      await expect(prototype).toContainText('Visitar a Igreja Matriz Nossa Senhora do Carmo')
      await expect(prototype).toContainText('Conhecer a Rota do Café Especial')
      await expect(prototype).toContainText('cafe')
      await expect(prototype).toContainText('cultura')
      await expect(prototype).toContainText('gastronomia')
      await expect(page.getByRole('link', { name: /Planejar no portal oficial/i })).toBeVisible()

      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
      const smallTargets = await page.locator('[data-testid="quiz-tourism-prototype"] button, [data-testid="prototype-switcher"] button').evaluateAll((buttons) => (
        buttons.filter((button) => {
          const rect = button.getBoundingClientRect()
          return rect.width < 44 || rect.height < 44
        }).length
      ))
      expect(smallTargets).toBe(0)
      await page.getByTestId('quiz-continue').scrollIntoViewIfNeeded()
      await expect(page.getByTestId('quiz-continue')).toBeVisible()
    }
  }

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/?screen=quiz&prototype=tourism&variant=passaporte')
  await page.getByRole('button', { name: 'Ver protótipo anterior' }).click()
  await expect(page).toHaveURL(/variant=postal/)
  await page.keyboard.press('ArrowRight')
  await expect(page).toHaveURL(/variant=passaporte/)
  await page.getByRole('button', { name: 'Quero conhecer: Carmo de Minas' }).click()
  await expect(page.getByRole('button', { name: 'Quero conhecer: Carmo de Minas' })).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate(() => localStorage.getItem('minasguess_travel_progress_v1'))).toBeNull()
})

test('expands the map behind the final Pablo journey overview', async ({ page }, testInfo) => {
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

    for (let step = 0; step < 4; step += 1) {
      await expect(viewport).toHaveAttribute('data-journey-interaction', 'focused', { timeout: 20_000 })
      await viewport.click({ force: true })
      await expect(viewport).toHaveAttribute('data-journey-interaction', 'traveling')
      await viewport.click({ force: true })
    }

    await expect(viewport).toHaveAttribute('data-journey-interaction', 'focused', { timeout: 20_000 })
    await viewport.click({ force: true })
    await expect(viewport).toHaveAttribute('data-journey-interaction', 'scrolling', { timeout: 5_000 })
    await viewport.click({ force: true })
    await expect(journey).toHaveAttribute('data-journey-stage', 'overview', { timeout: 15_000 })

    const backdrop = page.getByTestId('journey-map-backdrop')
    await expect(backdrop).toHaveCSS('opacity', '1')
    expect(await backdrop.evaluate((element) => getComputedStyle(element).backgroundImage)).toContain('mapa-sul-minas.avif')
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    const skipSize = await page.getByTestId('journey-skip').evaluate((button) => button.getBoundingClientRect().toJSON())
    expect(skipSize.width).toBeGreaterThanOrEqual(44)
    expect(skipSize.height).toBeGreaterThanOrEqual(44)
  }
})
