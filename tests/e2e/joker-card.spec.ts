import { expect, test, type Page } from '@playwright/test'

const JOKER_KEY = 'minasguess_joker_card_v1'
const TRAVEL_KEY = 'minasguess_travel_progress_v1'

test('stamps a locked city with the single Carta Coringa and keeps it after reload', async ({ page }, testInfo) => {
  test.skip(!['desktop-low', 'mobile'].includes(testInfo.project.name), 'The card flow is checked on desktop and mobile')
  await page.goto('/?screen=collection')

  const chapter = page.getByTestId('collection-joker')
  await chapter.scrollIntoViewIfNeeded()
  await expect(chapter.getByTestId('collection-joker-status')).toHaveText('Disponível')
  // The Album keeps hiding locked city names: only the card reveals them.
  await expect(page.getByTestId('collection-passport-rail').getByText('Cidade não descoberta')).toHaveCount(50)
  await expect(chapter.getByTestId('collection-joker-selector').locator('[data-joker-city]')).toHaveCount(50)

  await chapter.locator('[data-joker-city="santa-rita-do-sapucai"] input').check()
  await chapter.getByTestId('collection-joker-use').click()

  // Spending needs one explicit confirmation.
  await expect(chapter.getByTestId('collection-joker-confirm-panel')).toContainText('Santa Rita do Sapucaí')
  expect(await page.evaluate(() => localStorage.getItem('minasguess_joker_card_v1'))).toBeNull()
  await chapter.getByRole('button', { name: 'Confirmar e carimbar' }).click()

  await expect(chapter.getByTestId('collection-joker-message')).toHaveAttribute('data-joker-status', 'used')
  await expect(chapter.getByTestId('collection-joker-status')).toHaveText('Usada')
  await expect(chapter.getByTestId('collection-joker-used')).toBeVisible()
  await expect(page.getByTestId('stamp-photo-santa-rita-do-sapucai')).toBeVisible()
  await expect(page.getByTestId('collection-passport-rail').getByText('Cidade não descoberta')).toHaveCount(49)

  // A discovery by card is not a match: no hits, score, match count or achievement.
  expect(await stored(page, TRAVEL_KEY)).toMatchObject({
    partidasJogadas: 0,
    processedResultIds: [],
    discoveredCities: { 'santa-rita-do-sapucai': 'Santa Rita do Sapucaí' },
  })
  expect(await stored(page, 'minasguess_achievements_v1')).toBeNull()

  await page.reload()
  await expect(page.getByTestId('collection-joker-status')).toHaveText('Usada')
  await expect(page.getByTestId('collection-joker-message')).toHaveCount(0)
  await expect(page.getByTestId('stamp-photo-santa-rita-do-sapucai')).toBeVisible()
  await expect(page.getByTestId('collection-joker-selector')).toHaveCount(0)
})

test('spends the card only once when two tabs are open', async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Multi-tab card handling runs once on desktop-low')
  test.setTimeout(90_000)
  const context = await browser.newContext()
  const tabA = await context.newPage()
  const tabB = await context.newPage()
  await tabA.goto('/?screen=collection')
  await tabB.goto('/?screen=collection')
  await expect(tabB.getByTestId('collection-joker-status')).toHaveText('Disponível')

  await spendCard(tabA, 'santa-rita-do-sapucai')
  await expect(tabA.getByTestId('collection-joker-status')).toHaveText('Usada')

  // The other tab adopts the spent card without reloading and never spends it again.
  await expect(tabB.getByTestId('collection-joker-status')).toHaveText('Usada')
  await expect(tabB.getByTestId('collection-joker-used')).toContainText('Santa Rita do Sapucaí')
  await expect(tabB.getByTestId('stamp-photo-santa-rita-do-sapucai')).toBeVisible()
  await expect(tabB.getByTestId('collection-joker-selector')).toHaveCount(0)
  expect(await stored(tabB, JOKER_KEY)).toMatchObject({ usedCityId: 'santa-rita-do-sapucai' })
  expect(await stored(tabB, TRAVEL_KEY)).toMatchObject({ discoveredCities: { 'santa-rita-do-sapucai': 'Santa Rita do Sapucaí' } })

  await context.close()
})

test('returns the card when a restored copy predates its use', async ({ page }, testInfo) => {
  test.skip(!['desktop', 'mobile'].includes(testInfo.project.name), 'Backup interplay uses desktop and mobile')
  await page.addInitScript(([jokerKey, travelKey]) => {
    localStorage.setItem(jokerKey!, JSON.stringify({ version: 1, usedCityId: 'caxambu', usedAt: '2026-09-24T12:00:00.000Z' }))
    localStorage.setItem(travelKey!, JSON.stringify({
      version: 1, partidasJogadas: 1, discoveredCities: { caxambu: 'Caxambu' }, processedResultIds: ['older'],
    }))
  }, [JOKER_KEY, TRAVEL_KEY])
  await page.goto('/?screen=collection')
  await expect(page.getByTestId('collection-joker-status')).toHaveText('Usada')

  // A copy saved before the card was spent belongs to another snapshot of the progress.
  await page.getByTestId('collection-backup-toggle').click()
  await page.locator('input[type="file"]').setInputFiles({
    name: 'copia-antes-da-carta.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      app: 'minasguess',
      format: 1,
      exportedAt: '2026-09-24T11:00:00.000Z',
      data: {
        [TRAVEL_KEY]: { version: 1, partidasJogadas: 1, discoveredCities: { varginha: 'Varginha' }, processedResultIds: ['older'] },
      },
    })),
  })
  await page.getByTestId('collection-backup-confirm').click()
  await expect(page.getByRole('status').filter({ hasText: 'Cópia aplicada' })).toBeVisible()

  const chapter = page.getByTestId('collection-joker')
  await chapter.scrollIntoViewIfNeeded()
  await expect(chapter.getByTestId('collection-joker-status')).toHaveText('Disponível')
  await expect(chapter.getByTestId('collection-joker-selector')).toBeVisible()
  expect(await stored(page, JOKER_KEY)).toBeNull()
})

test('never offers a city the Album already discovered', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'The selector scope runs once on desktop-low')
  await page.addInitScript((travelKey) => {
    localStorage.setItem(travelKey!, JSON.stringify({
      version: 1, partidasJogadas: 2, discoveredCities: { caxambu: 'Caxambu' }, processedResultIds: ['older'],
    }))
  }, TRAVEL_KEY)
  await page.goto('/?screen=collection')

  const chapter = page.getByTestId('collection-joker')
  await chapter.scrollIntoViewIfNeeded()
  await expect(chapter.locator('[data-joker-city]')).toHaveCount(49)
  await expect(chapter.locator('[data-joker-city="caxambu"]')).toHaveCount(0)

  // Nothing was spent just by opening the Collection.
  expect(await stored(page, JOKER_KEY)).toBeNull()
  expect(await stored(page, TRAVEL_KEY)).toMatchObject({ partidasJogadas: 2 })
})

test('keeps the card when the whole passport is already stamped', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'The complete-passport state runs once on desktop-low')
  await page.goto('/?screen=collection')
  // The Collection is a lazy chunk: wait for the screen before reading the album.
  await expect(page.getByTestId('collection-passport-rail').locator('[data-city-card]')).toHaveCount(50)
  const cityIds = await page.locator('[data-city-card]')
    .evaluateAll((cards) => cards.map((card) => card.getAttribute('data-city-card') ?? ''))
  expect(cityIds).toHaveLength(50)
  await page.evaluate(([travelKey, ids]) => {
    const discoveredCities = Object.fromEntries(ids.map((id) => [id, id]))
    localStorage.setItem(travelKey, JSON.stringify({
      version: 1, partidasJogadas: 4, discoveredCities, processedResultIds: [],
    }))
  }, [TRAVEL_KEY, cityIds] as const)
  await page.reload()

  const chapter = page.getByTestId('collection-joker')
  await chapter.scrollIntoViewIfNeeded()
  await expect(chapter.getByTestId('collection-joker-complete')).toContainText('Todas as cidades já foram descobertas')
  await expect(chapter.getByTestId('collection-joker-status')).toHaveText('Disponível')
  await expect(chapter.getByTestId('collection-joker-selector')).toHaveCount(0)

  expect(await stored(page, JOKER_KEY)).toBeNull()
  expect(await stored(page, TRAVEL_KEY)).toMatchObject({ partidasJogadas: 4 })
})

async function spendCard(page: Page, cityId: string) {
  const chapter = page.getByTestId('collection-joker')
  await chapter.scrollIntoViewIfNeeded()
  await chapter.locator(`[data-joker-city="${cityId}"] input`).check()
  await chapter.getByTestId('collection-joker-use').click()
  await chapter.getByRole('button', { name: 'Confirmar e carimbar' }).click()
  await expect(chapter.getByTestId('collection-joker-message')).toHaveAttribute('data-joker-status', 'used')
}

function stored(page: Page, key: string) {
  return page.evaluate((storageKey) => {
    const value = localStorage.getItem(storageKey)
    return value ? JSON.parse(value) : null
  }, key)
}
