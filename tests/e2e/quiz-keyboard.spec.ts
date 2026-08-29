import { expect, test } from '@playwright/test'

test('Quiz keyboard shortcuts execute actions and stay inert behind interaction guards', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Desktop keyboard behavior only needs one Chromium viewport')
  await page.goto('/?screen=quiz')

  const shortcutLegend = page.getByTestId('quiz-shortcut-legend')
  await expect(shortcutLegend).toBeVisible()
  await expect(shortcutLegend).toContainText('1–4 responder')
  await expect.poll(() => shortcutLegend.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    return window.innerHeight - rect.bottom
  })).toBeLessThanOrEqual(12)
  await expect(page.getByTestId('answer-option-1')).toHaveAttribute('aria-keyshortcuts', '1')
  await expect(page.getByTestId('quiz-hint-button')).toHaveAttribute('aria-keyshortcuts', 'H')
  await expect(page.getByTestId('clue-nav-next')).toHaveAttribute('aria-keyshortcuts', 'ArrowRight')

  const firstClue = page.getByTestId('clue-nav-previous')
  const secondClue = page.getByTestId('clue-nav-next')
  const startedOnSecondClue = await secondClue.getAttribute('aria-pressed') === 'true'
  await page.keyboard.press('ArrowRight')
  const activeClue = startedOnSecondClue ? firstClue : secondClue
  await expect(activeClue).toHaveAttribute('aria-pressed', 'true')

  await page.getByTestId('quiz-expand-image').click()
  await expect(page.getByTestId('image-viewer')).toBeVisible()
  await page.keyboard.press('ArrowLeft')
  await expect(activeClue).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Fechar imagem em tela cheia' }).click()

  await page.keyboard.press('h')
  await expect(page.getByRole('dialog', { name: 'Dica da parada' })).toBeVisible()
  await page.keyboard.press('1')
  await expect(page.getByTestId('quiz-feedback')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('quiz-hint-button')).toBeFocused()

  await page.evaluate(() => {
    const input = document.createElement('input')
    input.dataset.shortcutGuard = 'editable'
    document.body.append(input)
  })
  const editable = page.locator('[data-shortcut-guard="editable"]')
  await editable.focus()
  await expect(editable).toBeFocused()
  await page.keyboard.press('2')
  await expect(page.getByTestId('quiz-feedback')).toHaveCount(0)
  await editable.evaluate((input) => input.remove())

  await page.keyboard.press('1')
  await expect(page.getByTestId('quiz-feedback')).toBeVisible()
  await expect(shortcutLegend).toHaveCount(0)
  await page.keyboard.press('ArrowLeft')
  await expect(activeClue).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('h')
  await expect(page.getByRole('dialog', { name: 'Dica da parada' })).toHaveCount(0)

  const continueButton = page.getByTestId('quiz-continue')
  await expect(continueButton).toBeEnabled()
  await expect(continueButton).toHaveAttribute('aria-keyshortcuts', 'Enter')
  await expect(shortcutLegend).toContainText('Enter conhecer a cidade')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('quiz-tourism-transition')).toBeVisible()
  await page.getByTestId('tourism-transition-continue').click()
  await expect(page.getByTestId('quiz-round-label')).toHaveText('Parada 2 de 6')
})
