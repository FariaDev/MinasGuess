import { expect, test } from '@playwright/test'

test('keeps DEV Collection comparisons while serving Album on the official route', async ({ page }) => {
  await page.goto('/?screen=collection&prototype=page&variant=album&state=em-rota')
  await expect(page.getByTestId('collection-prototype')).toHaveAttribute('data-prototype-variant', 'album')
  await expect(page.getByRole('heading', { level: 1, name: 'Cidades descobertas' })).toBeVisible()
  await expect(page.getByText('15 de 50 carimbos')).toHaveCount(0)
  await expect(page.getByTestId('collection-prototype-counters')).toHaveCount(0)
  await expect(page.getByTestId('collection-passport-rail').locator('[data-city-card]')).toHaveCount(50)
  await expect(page.getByTestId('collection-passport-rail').locator('[data-found="true"]')).toHaveCount(15)
  await expect(page.getByTestId('collection-secret-rail').locator('li')).toHaveCount(8)
  await expect(page.getByTestId('collection-achievement-rail').locator('li')).toHaveCount(5)
  await expect(page.getByTestId('collection-fetimon-rail').locator('[data-fetimon-card]')).toHaveCount(3)

  await page.goto('/?screen=collection')
  await expect(page.getByTestId('collection-screen')).toHaveAttribute('data-collection-layout', 'album')
  await expect(page.getByTestId('collection-prototype')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1, name: 'Cidades descobertas' })).toBeVisible()

  await page.goto('/?screen=credits')
  await expect(page.getByRole('heading', { name: 'Créditos' })).toBeVisible()
  await expect(page.getByTestId('credits-prototype')).toHaveCount(0)
})
