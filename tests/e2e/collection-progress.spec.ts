import { expect, test, type Page } from '@playwright/test'
import { dismissResultReveal } from './result-reveal'

for (const targetProject of ['desktop-low', 'mobile'] as const) {
  test(`a finished match unlocks achievements and secrets that stay in the Collection on ${targetProject}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== targetProject, `Progress flow runs only on ${targetProject}`)
    // Deterministic city order keeps the unlocked set stable across runs.
    await page.addInitScript(() => { Math.random = () => 0.999 })
    await page.goto('/?screen=home')
    await page.getByRole('button', { name: 'Jogar agora' }).first().click()
    await page.getByRole('button', { name: 'Jogar Clássico' }).click()
    await expect(page.getByTestId('quiz-screen')).toBeVisible()

    for (let round = 0; round < 6; round += 1) {
      const correctOption = await page.getByTestId('quiz-screen').getAttribute('data-correct-option')
      await page.getByTestId(`answer-option-${correctOption}`).click()
      const continueButton = page.getByTestId('quiz-continue')
      await expect(continueButton).toBeEnabled()
      await continueButton.click()
      const transition = page.getByTestId('quiz-tourism-transition')
      await expect(transition).toBeVisible()
      await page.getByTestId('tourism-transition-continue').click()
    }

    await dismissResultReveal(page)
    // The board names what this match unlocked instead of leaving it to the Collection.
    const finds = page.getByTestId('result-finds')
    await expect(finds.locator('li[data-kind="achievement"]')).toHaveCount(3)
    await expect(finds.getByText('Primeira viagem')).toBeVisible()
    await expect(finds.getByText('Três na rota')).toBeVisible()
    await expect(finds.getByText('Queijim Supremo')).toBeVisible()
    await expect(finds.locator('li[data-kind="secret"]').filter({ hasText: 'Arquivo da rota perfeita' })).toHaveCount(1)

    await page.getByRole('button', { name: 'Ver coleção' }).click()
    await expect(page.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
    await expectProgressInCollection(page)

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
    await expectProgressInCollection(page)
    expect(await unlockedIds(page, 'minasguess_achievements_v1')).toEqual(['first-trip', 'three-hits', 'perfect-run'])
    expect(await unlockedIds(page, 'minasguess_secrets_v1')).toContain('perfect-secret')
  })
}

async function expectProgressInCollection(page: Page) {
  const achievements = page.getByTestId('collection-achievement-rail')
  await expect(achievements.locator('[data-found="true"]')).toHaveCount(3)
  await expect(achievements.getByText('Queijim Supremo')).toBeVisible()
  await expect(achievements.getByText('Primeira viagem')).toBeVisible()
  await expect(achievements.getByText('Teimoso da serra')).toHaveCount(0)
  await expect(achievements.getByText('Conquista escondida')).toHaveCount(2)

  const secrets = page.getByTestId('collection-secret-rail')
  await expect(secrets.getByText('Arquivo da rota perfeita')).toBeVisible()
  await expect(page.getByTestId('stamp-photo-varginha')).toBeVisible()
}

function unlockedIds(page: Page, key: string): Promise<readonly string[]> {
  return page.evaluate((storageKey) => JSON.parse(localStorage.getItem(storageKey) ?? '{"unlockedIds":[]}').unlockedIds, key)
}
