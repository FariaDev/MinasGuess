import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const screens = [
  { id: 'home', url: '/?screen=home', heading: /Reconheça a cidade\. encontre o próximo lugar/i },
  { id: 'modes', url: '/?screen=modes', heading: /Escolha o modo/i },
  { id: 'quiz', url: '/?screen=quiz', heading: /Onde é esse lugar/i },
  { id: 'result', url: '/?screen=result&preview=board', heading: /Queijim Supremo|Lenda do Sul de Minas|Conhecedor das Praças|Mineiro em Treinamento|Turista Perdido|Tempo esgotado no caminho/i },
  { id: 'credits', url: '/?screen=credits', heading: 'Créditos' },
  { id: 'collection', url: '/?screen=collection', heading: 'Cidades descobertas' },
  { id: 'santa-rita', url: '/?screen=santa-rita', heading: 'O que fazer em Santa Rita do Sapucaí' },
  { id: 'historia', url: '/?screen=historia', heading: 'A ideia nasceu numa procura de projeto para a FETIN.' },
] as const

for (const screen of screens) {
  test(`${screen.id} has no automated structural WCAG A/AA violations`, async ({ page }) => {
    await page.goto(screen.url)
    await expect(page.getByRole('heading', { name: screen.heading })).toBeVisible()
    await expectAxeClean(page)
  })
}

test('route gallery keeps visible text inside each accessible name', async ({ page }) => {
  await page.goto('/?screen=home')
  await expect(page.getByRole('heading', { name: /Reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()
  const results = await new AxeBuilder({ page })
    .withRules(['label-content-name-mismatch'])
    .analyze()
  expect(results.violations, formatViolations(results.violations)).toEqual([])
})

test('City Notebook and enlarged photograph have no automated structural WCAG A/AA violations', async ({ page }, testInfo) => {
  test.skip(!['desktop', 'mobile'].includes(testInfo.project.name), 'Nested dialog accessibility runs on desktop and mobile')
  await page.addInitScript(() => {
    window.localStorage.setItem('minasguess_travel_progress_v1', JSON.stringify({
      version: 1,
      partidasJogadas: 1,
      discoveredCities: { varginha: 'Varginha' },
      processedResultIds: ['axe-result'],
    }))
  })
  await page.goto('/?screen=collection')
  await page.getByRole('button', { name: 'Abrir caderno de Varginha' }).click()
  await expectAxeClean(page)
  await page.getByRole('button', { name: 'Ampliar fotografia' }).first().click()
  await expectAxeClean(page)
})

test('Credits source search has distinct links and no automated structural WCAG A/AA violations', async ({ page }, testInfo) => {
  test.skip(!['desktop', 'mobile'].includes(testInfo.project.name), 'Expanded Credits accessibility runs on desktop and mobile')
  await page.goto('/?screen=credits')
  await page.getByText('Ver os 100 registros individuais').click()
  const search = page.getByRole('searchbox', { name: 'Buscar cidade ou autor' })
  await search.fill('Lavras')
  await expect(page.locator('[data-source-record]')).toHaveCount(2)
  const sourceNames = await page.getByRole('link', { name: /^Abrir fonte de / }).evaluateAll((links) => (
    links.map((link) => link.getAttribute('aria-label'))
  ))
  expect(new Set(sourceNames).size).toBe(2)
  await expectAxeClean(page)
})

test('Quiz hint ticket keeps focus inside, closes on Escape, and has no automated structural WCAG A/AA violations', async ({ page }, testInfo) => {
  test.skip(!['desktop', 'mobile'].includes(testInfo.project.name), 'Hint dialog accessibility runs on desktop and mobile')
  await page.goto('/?screen=quiz')
  const hintButton = page.getByTestId('quiz-hint-button')
  await hintButton.click()
  const sheet = page.getByRole('dialog', { name: 'Dica da parada' })
  await expect(sheet).toBeVisible()
  const closeHint = page.getByRole('button', { name: 'Fechar dica' })
  const nextHint = page.getByRole('button', { name: /Usar próxima · −25/ })
  await expect(closeHint).toBeFocused()
  // The round behind the sheet is inert while the ticket is open.
  await expect(page.getByTestId('quiz-options')).toHaveAttribute('inert', '')
  await expect(page.getByTestId('quiz-decision-card')).not.toHaveAttribute('inert', '')

  await page.keyboard.press('Tab')
  await expect(nextHint).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(closeHint).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(nextHint).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(closeHint).toBeFocused()

  await expectAxeClean(page)
  await page.keyboard.press('Escape')
  await expect(sheet).toHaveCount(0)
  await expect(hintButton).toBeFocused()
  await expect(page.getByTestId('quiz-options')).not.toHaveAttribute('inert', '')
})

test('tourism transition is modal, traps focus, and keeps Escape from abandoning the match', async ({ page }, testInfo) => {
  test.skip(!['desktop', 'mobile'].includes(testInfo.project.name), 'Modal focus regression runs on desktop and mobile')
  await page.goto('/?screen=quiz&prototype=tourism&variant=entre-paradas')
  await page.getByTestId('quiz-continue').click()

  const transition = page.getByTestId('quiz-tourism-transition')
  const title = transition.getByRole('heading', { name: /Carmo de Minas/ })
  await expect(transition).toHaveAttribute('role', 'dialog')
  await expect(transition).toHaveAttribute('aria-modal', 'true')
  await expect(title).toBeFocused()

  await page.keyboard.press('Shift+Tab')
  await expect(transition.getByTestId('tourism-transition-continue')).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(transition.getByRole('button', { name: 'Ir para Home do MinasGuess' })).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(transition.getByTestId('tourism-transition-continue')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(transition).toBeVisible()
  await expect(page.getByTestId('quiz-header')).toHaveAttribute('inert', '')

  await transition.getByTestId('tourism-transition-continue').click()
  await expect(transition).toHaveCount(0)
  await expect(page.getByTestId('quiz-question')).toBeFocused()
})

test('manual result sharing fallback has no automated structural WCAG A/AA violations', async ({ page }, testInfo) => {
  test.skip(!['desktop', 'mobile'].includes(testInfo.project.name), 'Manual sharing accessibility runs on desktop and mobile')
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => { throw new Error('clipboard blocked') } },
    })
  })
  await page.goto('/?screen=result&preview=board')
  await page.getByTestId('result-share').click()
  await expect(page.getByTestId('result-share-manual')).toBeVisible()
  await expectAxeClean(page)
})

async function expectAxeClean(page: import('@playwright/test').Page) {
  await settleRunningAnimations(page)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(results.violations, formatViolations(results.violations)).toEqual([])
}

/**
 * Axe reads computed colors, so a screen measured during its entrance fade is
 * measured semi-transparent: the guide fade took the eyebrow to 4.49:1 on a run
 * that scanned it mid-animation. Endless animations, like the Home photo stack,
 * are ignored instead of blocking the sweep.
 */
async function settleRunningAnimations(page: import('@playwright/test').Page) {
  await expect.poll(() => page.evaluate(() => document.getAnimations()
    .filter((animation) => animation.playState === 'running')
    .every((animation) => animation.effect?.getTiming().iterations === Infinity)), { timeout: 15_000 }).toBe(true)
}

function formatViolations(violations: readonly { id: string; help: string; nodes: readonly { target: readonly unknown[] }[] }[]) {
  return violations.map((violation) => `${violation.id}: ${violation.help}\n${violation.nodes.map((node) => `  ${node.target.join(' ')}`).join('\n')}`).join('\n\n')
}
