import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const screens = [
  { id: 'home', url: '/?screen=home', heading: /Reconhece Minas só de olhar/i },
  { id: 'modes', url: '/?screen=modes', heading: /Escolha o modo/i },
  { id: 'quiz', url: '/?screen=quiz', heading: /Onde é esse lugar/i },
  { id: 'result', url: '/?screen=result', heading: /Queijim Supremo|Lenda do Sul de Minas|Conhecedor das Praças|Mineiro em Treinamento|Turista Perdido|Tempo esgotado no caminho/i },
  { id: 'credits', url: '/?screen=credits', heading: 'Créditos' },
  { id: 'collection', url: '/?screen=collection', heading: 'Cidades descobertas' },
] as const

for (const screen of screens) {
  test(`${screen.id} has no automated structural WCAG A/AA violations`, async ({ page }) => {
    await page.goto(screen.url)
    await expect(page.getByRole('heading', { name: screen.heading })).toBeVisible()
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      // Contrast is tracked separately because changing the approved canonical palette
      // is outside this release-readiness pass; all semantic/structural rules still gate CI.
      .disableRules(['color-contrast'])
      .analyze()
    expect(results.violations, formatViolations(results.violations)).toEqual([])
  })
}

test('City Notebook and enlarged photograph have no automated structural WCAG A/AA violations', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Nested dialog accessibility runs once on desktop')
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
  test.skip(testInfo.project.name !== 'desktop', 'Expanded Credits accessibility runs once on desktop')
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

test('Quiz hint ticket has no automated structural WCAG A/AA violations', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Hint dialog accessibility runs once on desktop')
  await page.goto('/?screen=quiz')
  const hintButton = page.getByTestId('quiz-hint-button')
  await hintButton.click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Fechar dica' })).toBeFocused()
  await expectAxeClean(page)
  await page.keyboard.press('Escape')
  await expect(hintButton).toBeFocused()
})

test('manual result sharing fallback has no automated structural WCAG A/AA violations', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Manual sharing accessibility runs once on desktop')
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async () => { throw new Error('clipboard blocked') } },
    })
  })
  await page.goto('/?screen=result')
  await page.getByTestId('result-share').click()
  await expect(page.getByTestId('result-share-manual')).toBeVisible()
  await expectAxeClean(page)
})

async function expectAxeClean(page: import('@playwright/test').Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .disableRules(['color-contrast'])
    .analyze()
  expect(results.violations, formatViolations(results.violations)).toEqual([])
}

function formatViolations(violations: readonly { id: string; help: string; nodes: readonly { target: readonly unknown[] }[] }[]) {
  return violations.map((violation) => `${violation.id}: ${violation.help}\n${violation.nodes.map((node) => `  ${node.target.join(' ')}`).join('\n')}`).join('\n\n')
}
