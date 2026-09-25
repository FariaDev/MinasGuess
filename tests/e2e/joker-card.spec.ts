import { expect, test, type Page } from '@playwright/test'

const JOKER_KEY = 'minasguess_joker_card_v1'
const TRAVEL_KEY = 'minasguess_travel_progress_v1'
/** Must match `JOKER_CARD_LOCK_NAME` of `src/persistence/joker-card.ts`. */
const JOKER_LOCK = 'minasguess_joker_card_v1'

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
  expect(await stored(page, JOKER_KEY)).toBeNull()
  await expect(chapter.getByRole('button', { name: 'Confirmar e carimbar' })).toBeVisible()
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

test('spends the card once when two tabs confirm at the same instant', async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Cross-tab card handling runs once on desktop-low')
  test.setTimeout(120_000)
  const context = await browser.newContext()
  // Counts the writes of a used card: two means the card was really spent twice,
  // whatever the screens answer afterwards.
  await context.addInitScript((jokerKey) => {
    const original = Storage.prototype.setItem
    let spends = 0
    Object.defineProperty(window, '__jokerSpends', { value: () => spends })
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
      if (key === jokerKey) {
        try {
          if (JSON.parse(value).usedCityId) spends += 1
        } catch {
          // Not a card record: nothing to count.
        }
      }
      return original.call(this, key, value)
    }
  }, JOKER_KEY)
  const tabA = await context.newPage()
  const tabB = await context.newPage()
  await tabA.goto('/?screen=collection')
  await tabB.goto('/?screen=collection')
  await expect(tabA.getByTestId('collection-joker-status')).toHaveText('Disponível')
  await expect(tabB.getByTestId('collection-joker-status')).toHaveText('Disponível')
  expect(await tabA.evaluate(() => Boolean(navigator.locks?.request))).toBe(true)

  await openConfirmation(tabA, 'santa-rita-do-sapucai')
  await openConfirmation(tabB, 'caxambu')

  // Both requests queue for a real lock: only one of them can spend.
  await tabA.evaluate(async (lockName) => {
    const hold = navigator.locks.request(lockName, () => new Promise<void>((resolve) => {
      ;(window as unknown as Record<string, unknown>).__releaseJoker = resolve
    }))
    void hold
    while (!(await navigator.locks.query()).held?.some((lock) => lock.name === lockName)) {
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
  }, JOKER_LOCK)

  await Promise.all([
    tabA.getByRole('button', { name: 'Confirmar e carimbar' }).click(),
    tabB.getByRole('button', { name: 'Confirmar e carimbar' }).click(),
  ])
  // Both attempts wait for their turn instead of racing against each other.
  await expect(tabA.getByRole('button', { name: 'Carimbando…' })).toBeVisible()
  await expect(tabB.getByRole('button', { name: 'Carimbando…' })).toBeVisible()

  await tabA.evaluate(() => {
    const release = (window as unknown as { __releaseJoker?: () => void }).__releaseJoker
    release?.()
  })

  const spends = () => Promise.all([
    tabA.evaluate(() => (window as unknown as { __jokerSpends: () => number }).__jokerSpends()),
    tabB.evaluate(() => (window as unknown as { __jokerSpends: () => number }).__jokerSpends()),
  ])
  // The attempts answer honestly: one spend, one refusal. Reading the messages
  // also waits for the queued attempts, so the write count below is final.
  const statuses = [
    await tabA.getByTestId('collection-joker-message').getAttribute('data-joker-status'),
    await tabB.getByTestId('collection-joker-message').getAttribute('data-joker-status'),
  ]
  expect(statuses.filter((status) => status === 'used')).toHaveLength(1)
  expect(statuses.filter((status) => status === 'already-used')).toHaveLength(1)
  // One card, one write: two would mean it was really spent twice.
  expect((await spends()).reduce((total, count) => total + count, 0)).toBe(1)

  const card = await stored(tabA, JOKER_KEY)
  expect(['santa-rita-do-sapucai', 'caxambu']).toContain(card?.usedCityId)
  const winnerCity = card.usedCityId as string
  const loserCity = winnerCity === 'caxambu' ? 'santa-rita-do-sapucai' : 'caxambu'
  const winnerName = winnerCity === 'caxambu' ? 'Caxambu' : 'Santa Rita do Sapucaí'
  const travel = await stored(tabA, TRAVEL_KEY)
  expect(Object.keys(travel.discoveredCities)).toEqual([winnerCity])
  expect(travel.discoveredCities[loserCity]).toBeUndefined()

  // Both tabs adopt the same single spend without reloading.
  for (const tab of [tabA, tabB]) {
    await expect(tab.getByTestId('collection-joker-status')).toHaveText('Usada')
    await expect(tab.getByTestId('collection-joker-used')).toContainText(winnerName)
    await expect(tab.getByTestId('collection-joker-selector')).toHaveCount(0)
  }

  await context.close()
})

test('spends the card only once when two tabs are used in sequence', async ({ browser }, testInfo) => {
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
  const card = await stored(tabB, JOKER_KEY)
  expect(card).toMatchObject({ usedCityId: 'santa-rita-do-sapucai' })
  expect(card.usedToken).toEqual(expect.any(String))
  expect(await stored(tabB, TRAVEL_KEY)).toMatchObject({ discoveredCities: { 'santa-rita-do-sapucai': 'Santa Rita do Sapucaí' } })

  await context.close()
})

test('returns the card when a restored copy predates its use, without reloading', async ({ page }, testInfo) => {
  test.skip(!['desktop', 'mobile'].includes(testInfo.project.name), 'Backup interplay uses desktop and mobile')
  await page.goto('/?screen=collection')
  const chapter = page.getByTestId('collection-joker')
  await chapter.scrollIntoViewIfNeeded()
  await expect(chapter.getByTestId('collection-joker-status')).toHaveText('Disponível')

  await spendCard(page, 'santa-rita-do-sapucai')
  await expect(chapter.getByTestId('collection-joker-status')).toHaveText('Usada')
  const spentCard = await stored(page, JOKER_KEY)

  // A copy saved before the card was spent has no card record: the card is
  // available again, and the screen must say so without a reload.
  await restoreCopy(page, {
    [TRAVEL_KEY]: { version: 1, partidasJogadas: 1, discoveredCities: { varginha: 'Varginha' }, processedResultIds: ['older'] },
  })
  await expect(chapter.getByTestId('collection-joker-status')).toHaveText('Disponível')
  await expect(chapter.getByTestId('collection-joker-selector')).toBeVisible()
  // The answer of the earlier spend does not survive the restored copy.
  await expect(chapter.getByTestId('collection-joker-message')).toHaveCount(0)
  await expect(chapter.getByTestId('collection-joker-used')).toHaveCount(0)
  expect(await stored(page, JOKER_KEY)).toBeNull()
  expect(await stored(page, TRAVEL_KEY)).toMatchObject({
    partidasJogadas: 1,
    discoveredCities: { varginha: 'Varginha' },
  })

  // The card is really available again: it stamps another locked city.
  await spendCard(page, 'caxambu')
  await expect(chapter.getByTestId('collection-joker-status')).toHaveText('Usada')
  await expect(chapter.getByTestId('collection-joker-used')).toContainText('Caxambu')

  // A copy that carries an explicit available record (the card was never used in
  // that progress) behaves the same way.
  await restoreCopy(page, {
    [TRAVEL_KEY]: { version: 1, partidasJogadas: 1, discoveredCities: { varginha: 'Varginha' }, processedResultIds: ['older'] },
    [JOKER_KEY]: { ...spentCard, usedCityId: null, usedAt: null, usedToken: null },
  })
  await expect(chapter.getByTestId('collection-joker-status')).toHaveText('Disponível')
  await expect(chapter.getByTestId('collection-joker-message')).toHaveCount(0)
  expect(await stored(page, JOKER_KEY)).toMatchObject({ usedCityId: null, usedToken: null })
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

test('never offers a spend in a review preview of the Collection', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Preview routes run once on desktop-low')
  await page.goto('/?screen=result&preview=board')
  await page.getByRole('button', { name: 'Ver coleção' }).click()

  const chapter = page.getByTestId('collection-joker')
  await chapter.scrollIntoViewIfNeeded()
  // The preview explains itself instead of answering “já usada” or spending.
  await expect(chapter.getByTestId('collection-joker-status')).toHaveText('Disponível')
  await expect(chapter.getByTestId('collection-joker-preview')).toContainText('Prévia de revisão')
  await expect(chapter.getByTestId('collection-joker-confirm-panel')).toHaveCount(0)
  await expect(chapter.getByTestId('collection-joker-use')).toHaveCount(0)
  await expect(chapter.getByTestId('collection-joker-selector')).toHaveCount(0)
  await expect(chapter.getByTestId('collection-joker-message')).toHaveCount(0)

  // Nothing was written by watching the preview.
  expect(await stored(page, JOKER_KEY)).toBeNull()
  expect(await stored(page, TRAVEL_KEY)).toBeNull()
})

async function openConfirmation(page: Page, cityId: string) {
  const chapter = page.getByTestId('collection-joker')
  await chapter.scrollIntoViewIfNeeded()
  await chapter.locator(`[data-joker-city="${cityId}"] input`).check()
  await chapter.getByTestId('collection-joker-use').click()
  await expect(chapter.getByTestId('collection-joker-confirm-panel')).toBeVisible()
}

async function spendCard(page: Page, cityId: string) {
  await openConfirmation(page, cityId)
  await page.getByTestId('collection-joker').getByRole('button', { name: 'Confirmar e carimbar' }).click()
  await expect(page.getByTestId('collection-joker-message')).toHaveAttribute('data-joker-status', 'used')
}

async function restoreCopy(page: Page, data: Record<string, unknown>) {
  const panel = page.getByTestId('collection-backup-panel')
  // The panel is a native `<details>`: keep it open when a copy was already applied.
  if (!(await panel.evaluate((element) => element.hasAttribute('open')))) {
    await page.getByTestId('collection-backup-toggle').click()
  }
  await expect(panel).toHaveAttribute('open')
  await page.locator('input[type="file"]').setInputFiles({
    name: 'copia-antes-da-carta.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      app: 'minasguess',
      format: 1,
      exportedAt: '2026-09-24T11:00:00.000Z',
      data,
    })),
  })
  await page.getByTestId('collection-backup-confirm').click()
  await expect(page.getByRole('status').filter({ hasText: 'Cópia aplicada' })).toBeVisible()
}

function stored(page: Page, key: string) {
  return page.evaluate((storageKey) => {
    const value = localStorage.getItem(storageKey)
    return value ? JSON.parse(value) : null
  }, key)
}
