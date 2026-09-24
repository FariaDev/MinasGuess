import { expect, test } from '@playwright/test'

test('unlocked collection album opens from URL paths with every stamp already found', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Unlocked collection review runs on desktop')

  const storage = await openUnlockedAlbum(page, '/?screen=collection-unlocked')
  await expect(page.getByTestId('unlocked-collection')).toBeVisible()
  await expect(page.getByTestId('collection-screen')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
  await expect(page.getByTestId('collection-passport-tools')).toHaveText(/50\/50/)
  await expect(page.getByTestId('collection-passport-rail').locator('[data-city-card]')).toHaveCount(50)
  await expect(page.getByTestId('collection-passport-rail').locator('[data-found="true"]')).toHaveCount(50)
  await expect(page.getByText('Cidade não descoberta')).toHaveCount(0)
  await expect(page.getByText('3/3', { exact: true })).toBeVisible()
  await expect(page.locator('[data-fetimon-card="lobino"][data-found="true"]')).toBeVisible()
  await expect(page.locator('[data-fetimon-card="tourelo"][data-found="true"]')).toBeVisible()
  await expect(page.locator('[data-fetimon-card="capirina"][data-found="true"]')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Lobino' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Tourelo' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Capirina' })).toBeVisible()
  await expect(page.getByTestId('collection-backup-panel')).toHaveCount(0)
  await expect(page.getByTestId('exhibition')).toHaveCount(0)

  await page.getByTestId('stamp-filter-bloqueadas').click()
  await expect(page.getByTestId('collection-stamp-empty')).toHaveText('Nada bloqueado: você já conhece todas as cidades.')
  await page.getByTestId('stamp-filter-todas').click()

  await page.getByRole('button', { name: 'Abrir caderno de Varginha' }).click()
  await expect(page.getByTestId('city-notebook')).toBeVisible()
  await expect(page.getByTestId('city-notebook-share')).toBeVisible()
  await page.getByTestId('city-notebook-close').click()

  expect(await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))).toBe(storage)

  await page.goto('/colecao')
  await expect(page.getByTestId('unlocked-collection')).toBeVisible()
  await expect(page.getByTestId('collection-passport-tools')).toHaveText(/50\/50/)
})

async function openUnlockedAlbum(page: import('@playwright/test').Page, path: string) {
  await page.goto(path)
  const storage = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))
  await expect(page.getByTestId('unlocked-collection')).toBeVisible()
  return storage
}
