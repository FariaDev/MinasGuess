import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { dismissResultReveal, RESULT_BOARD_HEADING } from './result-reveal'

const screens = ['challenge-quiz', 'challenge-result', 'credits'] as const

for (const screen of screens) {
  test(`captures the ${screen} Phase 7 state`, async ({ page }, testInfo) => {
    await page.addInitScript(() => { Math.random = () => 0.999 })
    await page.clock.install({ time: new Date('2026-07-12T00:00:00.000Z') })
    await page.goto(screen === 'credits' ? '/?screen=credits' : '/')

    if (screen === 'credits') {
      await expect(page.getByRole('heading', { name: 'Créditos' })).toBeVisible()
    } else {
      await startChallenge(page)
      if (screen === 'challenge-result') {
        await completeChallenge(page)
        await dismissResultReveal(page)
      }
      await expect(page.getByRole('heading', { name: screen === 'challenge-quiz' ? /onde é esse lugar/i : RESULT_BOARD_HEADING })).toBeVisible()
      if (screen === 'challenge-result') {
        // The carimbo count-up re-renders the score mid-animation; wait for the final stamp.
        await expect(page.getByRole('status').filter({ hasText: 'Pontuação:' })).toBeVisible()
      }
    }

    const contentImages = page.locator('img:not([src^="/brand/"])')
    await expect(contentImages).toHaveCount(screen === 'challenge-quiz' ? 1 : screen === 'challenge-result' ? 6 : 0)
    if (screen === 'challenge-quiz') await expect.poll(() => contentImages.evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)
    await page.evaluate(async () => {
      await Promise.all(document.getAnimations().map((animation) => animation.finished))
    })
    const reviewDirectory = resolve(process.cwd(), 'review', 'automated-current')
    await mkdir(reviewDirectory, { recursive: true })
    await page.screenshot({ path: resolve(reviewDirectory, `${screen}-${testInfo.project.name}.png`), fullPage: screen !== 'challenge-quiz' })
  })
}

async function startChallenge(page: Page) {
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('tab', { name: 'Desafio' }).click()
  await page.getByRole('button', { name: 'Jogar Desafio' }).click()
  await expect(page.locator('[data-screen="quiz"] [data-mode="challenge"]')).toHaveCount(1)
}

async function completeChallenge(page: Page) {
  for (let round = 1; round <= 6; round += 1) {
    const correctOption = await page.locator('[data-screen="quiz"] [data-correct-option]').getAttribute('data-correct-option')
    if (!correctOption) throw new Error('Missing deterministic Challenge option')
    await page.getByRole('button', { name: new RegExp(`Alternativa ${correctOption}:`) }).click()
    await page.clock.runFor(250)
    await page.getByTestId('quiz-continue').click()
    await page.getByTestId('tourism-transition-continue').click()
  }
}
