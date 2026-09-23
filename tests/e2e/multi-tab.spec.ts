import { expect, test, type Page } from '@playwright/test'

test('a restored copy survives in the tab that was already open', async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Multi-tab persistence runs once on desktop-low')
  test.setTimeout(90_000)
  const context = await browser.newContext()
  const seedFiveMatches = () => {
    localStorage.setItem('minasguess_travel_progress_v1', JSON.stringify({
      version: 1, partidasJogadas: 5, discoveredCities: { caxambu: 'Caxambu' }, processedResultIds: ['older'],
    }))
    localStorage.setItem('minasguess_achievements_v1', JSON.stringify({
      version: 1, unlockedIds: ['first-trip', 'five-matches'], processedResultIds: ['older'],
    }))
  }
  const tabA = await context.newPage()
  const tabB = await context.newPage()
  await tabA.addInitScript(seedFiveMatches)
  await tabB.addInitScript(seedFiveMatches)

  // Both tabs start from the same five-match progress.
  await tabB.goto('/?screen=collection')
  await expect(tabB.getByTestId('stamp-photo-caxambu')).toBeVisible()
  await tabA.goto('/?screen=collection')
  await expect(tabA.getByTestId('stamp-photo-caxambu')).toBeVisible()

  // Tab A restores a smaller copy while tab B stays open.
  await tabA.getByTestId('collection-backup-toggle').click()
  await tabA.locator('input[type="file"]').setInputFiles({
    name: 'copia-menor.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({
      app: 'minasguess',
      format: 1,
      exportedAt: '2026-09-22T12:00:00.000Z',
      data: {
        minasguess_travel_progress_v1: {
          version: 1, partidasJogadas: 1, discoveredCities: { varginha: 'Varginha' }, processedResultIds: ['imported'],
        },
      },
    })),
  })
  await tabA.getByTestId('collection-backup-confirm').click()
  await expect(tabA.getByRole('status').filter({ hasText: 'Cópia aplicada' })).toBeVisible()
  await expect(tabA.getByTestId('stamp-photo-varginha')).toBeVisible()

  // Tab B adopts the restored copy without a reload.
  await expect(tabB.getByTestId('stamp-photo-varginha')).toBeVisible()
  await expect(tabB.getByTestId('stamp-photo-caxambu')).toHaveCount(0)
  await expect(tabB.getByTestId('collection-achievement-rail').locator('[data-found="false"]')).toHaveCount(5)

  // The next match in tab B starts from the restored copy and never re-adds the old progress.
  await playFullClassic(tabB)
  await expect.poll(() => travelProgress(tabB)).toMatchObject({ partidasJogadas: 2 })
  expect(await travelProgress(tabB)).toMatchObject({ discoveredCities: { varginha: 'Varginha' } })
  expect(await unlockedAchievements(tabB)).toEqual(['first-trip'])

  await context.close()
})

async function playFullClassic(page: Page) {
  await page.getByRole('button').filter({ hasText: /^Voltar$/ }).click()
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('button', { name: 'Jogar Clássico' }).click()
  await expect(page.getByTestId('quiz-screen')).toBeVisible()
  for (let round = 0; round < 6; round += 1) {
    const correctOption = Number(await page.getByTestId('quiz-screen').getAttribute('data-correct-option'))
    await page.getByTestId(`answer-option-${correctOption === 1 ? 2 : 1}`).click()
    const continueButton = page.getByTestId('quiz-continue')
    await expect(continueButton).toBeEnabled()
    await continueButton.click()
    const transition = page.getByTestId('quiz-tourism-transition')
    await expect(transition).toBeVisible()
    await page.getByTestId('tourism-transition-continue').click()
  }
  await expect(page.getByTestId('post-match-journey').or(page.getByTestId('result-screen'))).toBeVisible()
}

function travelProgress(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('minasguess_travel_progress_v1')!))
}

function unlockedAchievements(page: Page): Promise<readonly string[]> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('minasguess_achievements_v1') ?? '{"unlockedIds":[]}').unlockedIds)
}
