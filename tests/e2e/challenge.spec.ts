import { expect, test, type Page } from '@playwright/test'
import { dismissResultReveal } from './result-reveal'

test('completes Challenge with the real six-round flow and keeps local keys separate', async ({ page }) => {
  await prepareChallenge(page, true)
  await startChallenge(page)

  await expect(page.locator('[data-screen="quiz"] [data-mode="challenge"]')).toHaveCount(1)
  await expect(page.getByLabel(/Parada 1 de 6: 00:15, Tempo total: 01:30/)).toBeVisible()
  await expect(page.getByText(/Uma pista · bônus por tempo restante/i)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Usar dica' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Mostrar pista 2' })).toHaveCount(0)
  await expectQuizFits(page)

  for (let round = 1; round <= 6; round += 1) {
    await answerCurrentCityCorrectly(page)
    await page.clock.runFor(250)
    const next = page.getByTestId('quiz-continue')
    await expect(next).toBeEnabled()
    await next.click()
    await expect(page.getByTestId('tourism-transition-continue')).toHaveText(round === 6 ? /Ver resultado/ : /Seguir para a próxima parada/)
    await page.getByTestId('tourism-transition-continue').click()
    if (round < 6) await expect(page.getByLabel(new RegExp(`Parada ${round + 1} de 6`))).toBeVisible()
  }

  await dismissResultReveal(page)
  await expect(page.getByRole('heading', { name: 'Queijim Supremo' })).toBeVisible()
  await expect(page.getByText(/de bônus/)).toBeVisible()
  await expect(page.getByText('6 de 6 cidades', { exact: false })).toBeVisible()
  await expect(page.getByTestId('result-ranking')).toContainText('Neste navegador · Desafio')

  const keys = await page.evaluate(() => ({
    classic: JSON.parse(localStorage.getItem('minasguess_ranking_classic_6r') ?? 'null'),
    challenge: JSON.parse(localStorage.getItem('minasguess_ranking_challenge_6r') ?? 'null'),
  }))
  expect(keys.classic?.[0]?.id).toBe('classic-seed')
  expect(keys.challenge?.[0]?.mode).toBe('challenge')

  await page.getByRole('button', { name: 'Refazer rota' }).click()
  await expect(page.locator('[data-screen="quiz"] [data-mode="challenge"]')).toHaveCount(1)
  await expectQuizFits(page)
  await page.getByRole('button', { name: 'Ir para Home do MinasGuess' }).click()
  await expect(page.getByRole('heading', { name: /reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()
})

test('ends a Challenge round after 15 seconds and advances with unanswered history', async ({ page }) => {
  await prepareChallenge(page)
  await startChallenge(page)

  await page.clock.fastForward(15_000)
  await expect(page.getByTestId('quiz-feedback-title')).toBeVisible()
  await expect(page.getByTestId('quiz-feedback-title')).toContainText(/Tempo esgotado|Passou o tempo|Acabou o tempo/i)
  await page.clock.runFor(250)
  await page.getByTestId('quiz-continue').click()
  await page.getByTestId('tourism-transition-continue').click()
  await expect(page.getByLabel(/Parada 2 de 6: 00:15/)).toBeVisible()
  await expectQuizFits(page)
})

test('ends Challenge on the 90-second total timeout without a speed bonus', async ({ page }) => {
  await prepareChallenge(page)
  await startChallenge(page)

  await page.clock.fastForward(90_000)
  await dismissResultReveal(page)
  await expect(page.getByRole('heading', { name: 'Tempo esgotado no caminho' })).toBeVisible()
  await expect(page.getByTestId('result-route').locator('li[data-route-state="timeout"]')).toHaveCount(6)
  await expect(page.getByTestId('result-seal')).toHaveAttribute('aria-label', 'Pontuação: 0 pontos')
  await expect(page.getByTestId('result-celebration')).toHaveCount(0)
  await page.getByRole('button', { name: 'Refazer rota' }).click()
  await expect(page.locator('[data-screen="quiz"] [data-mode="challenge"]')).toHaveCount(1)
  await page.getByRole('button', { name: 'Ir para Home do MinasGuess' }).click()
  await expect(page.getByRole('heading', { name: /reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()
})

async function prepareChallenge(page: Page, seedClassic = false) {
  await page.addInitScript((withClassicSeed) => {
    Math.random = () => 0.999
    if (withClassicSeed) localStorage.setItem('minasguess_ranking_classic_6r', JSON.stringify([{ id: 'classic-seed', mode: 'classic', score: 10, hits: 1, total: 6, elapsed: 10, remaining: 0, bonus: 0, status: 'completed', history: [true], cityOrder: [], date: '2026-07-12' }]))
  }, seedClassic)
  await page.clock.install({ time: new Date('2026-07-12T00:00:00.000Z') })
  await page.goto('/')
}

async function startChallenge(page: Page) {
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('tab', { name: 'Desafio' }).click()
  await page.getByRole('button', { name: 'Jogar Desafio' }).click()
  // Desafio starts the match immediately (no intermediate instructions screen).
  await expect(page.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()
  await expect(page.locator('[data-screen="quiz"] [data-mode="challenge"]')).toHaveCount(1)
}

async function answerCurrentCityCorrectly(page: Page) {
  const correctOption = await page.locator('[data-screen="quiz"] [data-correct-option]').getAttribute('data-correct-option')
  if (!correctOption) throw new Error('Current Challenge round did not expose its deterministic answer index')
  await page.getByRole('button', { name: new RegExp(`Alternativa ${correctOption}:`) }).click()
}

async function expectQuizFits(page: Page) {
  const isPhone = await page.evaluate(() => window.innerWidth <= 672)
  if (isPhone) {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
    await expect.poll(() => page.getByTestId('clue-visual').evaluate((photo) => photo.getBoundingClientRect().height)).toBeGreaterThanOrEqual(280)
    await page.getByTestId('quiz-decision-card').scrollIntoViewIfNeeded()
  } else {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(8)
  }
  if (await page.getByTestId('quiz-neutral-status').count()) await expect(page.getByTestId('quiz-neutral-status')).toBeVisible()
}
