import { expect, test } from '@playwright/test'

test('restoring a smaller copy replaces the visible collection and remains correct after reload', async ({ page }, testInfo) => {
  test.skip(!['desktop', 'mobile'].includes(testInfo.project.name), 'Backup integration uses desktop and mobile')
  await page.addInitScript(() => {
    if (sessionStorage.getItem('backup-test-seeded')) return
    sessionStorage.setItem('backup-test-seeded', 'yes')
    localStorage.setItem('minasguess_travel_progress_v1', JSON.stringify({
      version: 1, partidasJogadas: 5, discoveredCities: { caxambu: 'Caxambu' }, processedResultIds: ['old-result'],
    }))
    localStorage.setItem('minasguess_fetimon_collection_v1', JSON.stringify({ version: 1, foundIds: ['lobino'] }))
  })
  await page.goto('/?screen=collection')
  await expect(page.getByTestId('stamp-photo-caxambu')).toBeVisible()
  await page.getByTestId('collection-backup-toggle').click()
  await page.locator('input[type="file"]').setInputFiles({
    name: 'copia-menor.json', mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      app: 'minasguess', format: 1, exportedAt: '2026-09-06T12:00:00.000Z',
      data: { minasguess_travel_progress_v1: {
        version: 1, partidasJogadas: 1, discoveredCities: { varginha: 'Varginha' }, processedResultIds: ['imported-result'],
      } },
    })),
  })
  await expect(page.getByLabel('Resumo da cópia')).toContainText('Partidas jogadas1')
  await expect(page.getByTestId('stamp-photo-caxambu')).toBeVisible()
  await page.getByTestId('collection-backup-confirm').click()
  await expect(page.getByRole('status').filter({ hasText: 'Cópia aplicada' })).toBeVisible()
  await expect(page.getByTestId('stamp-photo-caxambu')).toHaveCount(0)
  await expect(page.getByTestId('stamp-photo-varginha')).toBeVisible()
  await expect(page.getByTestId('fetimon-placeholder-lobino')).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('minasguess_travel_progress_v1')!).partidasJogadas)).toBe(1)
  await page.reload()
  await expect(page.getByTestId('stamp-photo-varginha')).toBeVisible()
  await expect(page.getByTestId('stamp-photo-caxambu')).toHaveCount(0)
})

test('collection search finds discovered accents without revealing locked cities and Sources has a target', async ({ page }, testInfo) => {
  test.skip(!['desktop', 'mobile'].includes(testInfo.project.name), 'Collection search uses desktop and mobile')
  await page.addInitScript(() => localStorage.setItem('minasguess_travel_progress_v1', JSON.stringify({
    version: 1, partidasJogadas: 1, discoveredCities: { 'pocos-de-caldas': 'Poços de Caldas' }, processedResultIds: ['one'],
  })))
  await page.goto('/?screen=collection')
  const search = page.getByRole('searchbox', { name: 'Buscar cidade descoberta' })
  await search.fill('POCOS')
  await expect(page.locator('[data-city-card]')).toHaveCount(1)
  await page.locator('[data-city-card="pocos-de-caldas"] button').click()
  const sources = page.getByRole('button', { name: 'Fontes', exact: true })
  const target = await sources.getAttribute('aria-controls')
  expect(target).toBeTruthy()
  await sources.click()
  await expect(page.locator(`[id="${target}"]`)).toBeVisible()
  await page.keyboard.press('Escape')
  await search.fill('Caxambu')
  await expect(page.locator('[data-city-card]')).toHaveCount(0)
  await expect(page.getByTestId('collection-stamp-empty')).toBeVisible()
})
