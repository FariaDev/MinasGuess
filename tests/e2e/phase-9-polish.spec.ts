import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { dismissResultReveal } from './result-reveal'

const reviewDirectory = resolve(process.cwd(), 'review', 'automated-current')

const states = [
  { id: 'home', kind: 'full' as const },
  { id: 'classic-quiz', kind: 'viewport' as const },
  { id: 'classic-correct-feedback', kind: 'viewport' as const },
  { id: 'classic-wrong-feedback', kind: 'viewport' as const },
  { id: 'challenge-quiz', kind: 'viewport' as const },
  { id: 'challenge-correct-feedback', kind: 'viewport' as const },
  { id: 'challenge-timeout-feedback', kind: 'viewport' as const },
  { id: 'result', kind: 'full' as const },
  { id: 'result-timeout', kind: 'full' as const },
  { id: 'credits', kind: 'full' as const },
] as const

for (const state of states) {
  test(`captures Phase 9 polish ${state.id}`, async ({ page }, testInfo) => {
    await page.addInitScript(() => { Math.random = () => 0.999 })
    await page.clock.install({ time: new Date('2026-07-12T00:00:00.000Z') })
    await page.goto(state.id === 'result'
      ? '/?screen=result&preview=board'
      : state.id === 'home' || state.id === 'credits'
        ? `/?screen=${state.id}`
        : '/')

    if (state.id === 'credits') {
      await expect(page.getByRole('heading', { name: 'Créditos' })).toBeVisible()
    } else if (state.id === 'classic-quiz' || state.id === 'classic-correct-feedback' || state.id === 'classic-wrong-feedback') {
      await startClassic(page)
      if (state.id === 'classic-correct-feedback') await page.getByRole('button', { name: /Alternativa 1: Santa Rita do Sapucaí/i }).click()
      if (state.id === 'classic-wrong-feedback') await page.getByRole('button', { name: /Alternativa 2: Itajubá/i }).click()
      if (state.id === 'classic-quiz') {
        await expect(page.getByRole('heading', { name: /Onde é esse lugar/i })).toBeVisible()
      } else {
        await expect(page.getByTestId('quiz-question')).toHaveText(/Santa Rita do Sapucaí/i)
      }
    } else if (state.id === 'challenge-quiz' || state.id === 'challenge-correct-feedback' || state.id === 'challenge-timeout-feedback') {
      await startChallenge(page)
      if (state.id === 'challenge-correct-feedback') await page.getByRole('button', { name: /Alternativa 1: Santa Rita do Sapucaí/i }).click()
      if (state.id === 'challenge-timeout-feedback') await page.clock.fastForward(15_000)
    } else if (state.id === 'result-timeout') {
      await startChallenge(page)
      await page.clock.fastForward(90_000)
      await dismissResultReveal(page)
    }

    if (state.id.includes('feedback')) {
      await expect(page.getByRole('heading', { name: /Curiosidade/i })).toHaveCount(0)
      const photoNote = page.getByTestId('quiz-photo-note')
      await expect(photoNote).toBeVisible()
      await expect(photoNote.getByText('Curiosidade')).toBeVisible()
    }
    if (state.kind === 'viewport' && !['result', 'credits', 'home'].includes(state.id)) {
      const status = state.id.includes('feedback') ? page.getByTestId('quiz-continue') : page.getByTestId('quiz-neutral-status')
      if (testInfo.project.name === 'mobile') {
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
        if (state.id.includes('feedback')) {
          await expect.poll(() => status.evaluate((element) => {
            const rect = element.getBoundingClientRect()
            return rect.top < window.innerHeight && rect.bottom > 0
          })).toBe(true)
        }
      } else {
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(8)
        if (state.id.includes('feedback')) {
          // Tourism can intentionally make the answer card scroll on a short
          // desktop viewport. Keep the page contained and the CTA actionable;
          // the screenshot should stay at the top of the planning story.
          await expect(status).toBeEnabled()
          await expect.poll(() => page.getByTestId('quiz-decision-card').evaluate((card) => card.scrollWidth <= card.clientWidth + 1)).toBe(true)
        } else {
          await expect.poll(() => status.evaluate((element) => {
            const rect = element.getBoundingClientRect()
            return rect.top >= 0 && rect.bottom <= window.innerHeight
          })).toBe(true)
        }
      }
    }
    if (state.id === 'result' || state.id === 'result-timeout') {
      await expect(page.getByRole('heading', { name: 'Ranking local' })).toBeVisible()
      // The carimbo count-up re-renders the score mid-animation; wait for the final stamp.
      await expect(page.getByRole('status').filter({ hasText: 'Pontuação:' })).toBeVisible()
    }
    if (state.id === 'credits') await expect(page.getByRole('heading', { name: 'Créditos' })).toBeVisible()
    if (state.id === 'home') await expect(page.getByRole('heading', { name: /Reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()

    await waitForImages(page)
    await page.evaluate(async () => {
      // Home may legitimately cancel a finite photo/pulse animation when the
      // stack advances. Cancellation is a settled visual state, not a failure.
      await Promise.allSettled(document.getAnimations().filter((animation) => animation.effect?.getTiming().iterations !== Infinity).map((animation) => animation.finished))
    })
    await mkdir(reviewDirectory, { recursive: true })
    await page.screenshot({
      path: resolve(reviewDirectory, `${state.id}-${testInfo.project.name}.png`),
      fullPage: state.kind === 'full',
    })
  })
}

async function startChallenge(page: Page) {
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('tab', { name: 'Desafio' }).click()
  await page.getByRole('button', { name: 'Jogar Desafio' }).click()
  await expect(page.locator('[data-screen="quiz"] [data-mode="challenge"]')).toHaveCount(1)
}

async function startClassic(page: Page) {
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('button', { name: 'Jogar Clássico' }).click()
  await expect(page.locator('[data-screen="quiz"] [data-mode="classic"]')).toHaveCount(1)
}

async function waitForImages(page: Page) {
  const images = page.locator('img')
  const count = await images.count()
  for (let index = 0; index < count; index += 1) {
    await images.nth(index).scrollIntoViewIfNeeded()
    await expect.poll(() => images.nth(index).evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
}
