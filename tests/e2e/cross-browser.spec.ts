import { expect, test } from '@playwright/test'

test('runs the public Home, Credits and first Classic answer flow', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()
  await expect(page.locator('[data-testid="atlas-clue-viewer"] [data-active="true"] img')).toHaveJSProperty('complete', true)

  await page.getByRole('button', { name: 'Créditos, fontes e licenças' }).click()
  await expect(page).toHaveURL(/screen=credits/)
  await expect(page.getByRole('heading', { name: 'Créditos' })).toBeVisible()
  await page.getByRole('button', { name: /voltar/i }).click()

  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('button', { name: 'Jogar Clássico' }).click()
  await expect(page.getByRole('heading', { name: /Onde é esse lugar/i })).toBeVisible()

  // Clue frame can also host a Fetimon overlay image — pin the photograph itself.
  const clue = page.getByTestId('clue-frame').getByRole('img', { name: /fotografia usada como pista/i })
  await expect(clue).toBeVisible()
  await expect.poll(() => clue.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true)
  await page.getByRole('button', { name: /Alternativa 1:/i }).click()
  await expect(page.getByTestId('quiz-continue')).toBeVisible()
})
