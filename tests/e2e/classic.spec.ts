import { expect, test, type Page } from '@playwright/test'
import { dismissResultReveal } from './result-reveal'

test('completes deterministic Classic at every responsive target and returns through replay/home', async ({ page }, testInfo) => {
  const isMobile = testInfo.project.name === 'mobile'
  await page.addInitScript(() => { Math.random = () => 0.999 })
  await page.goto('/?screen=home')
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('button', { name: 'Jogar Clássico' }).click()
  await expect(page.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()
  const initialOptions = await page.getByTestId('quiz-options').getByRole('button').allTextContents()
  expect(initialOptions).toHaveLength(4)
  expect(new Set(initialOptions).size).toBe(4)
  const playedCities = [await correctCityName(page)]

  if (isMobile) {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
    await expect.poll(() => page.getByTestId('clue-visual').evaluate((photo) => photo.getBoundingClientRect().height)).toBeGreaterThanOrEqual(280)
    await page.getByTestId('quiz-decision-card').scrollIntoViewIfNeeded()
  } else {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(8)
  }
  await expect(page.getByTestId('quiz-neutral-status')).toBeVisible()
  await expect(page.getByTestId('quiz-continue')).toHaveCount(0)
  if (!isMobile) {
    await expect.poll(() => page.getByTestId('quiz-neutral-status').evaluate((status) => {
      const rect = status.getBoundingClientRect()
      return rect.top >= 0 && rect.bottom <= window.innerHeight
    })).toBe(true)
  }

  await page.getByRole('button', { name: 'Usar dica' }).click()
  const hintDialog = page.getByRole('dialog')
  const closeHint = page.getByRole('button', { name: 'Fechar dica' })
  await expect(hintDialog).toBeVisible()
  await expect(closeHint).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(hintDialog).toHaveCount(0)
  await expect(page.getByTestId('quiz-hint-button')).toBeFocused()
  await page.getByRole('button', { name: /Dica 1 · −25 pontos/i }).click()
  await page.getByRole('button', { name: 'Usar próxima · −25' }).click()
  await expect(hintDialog.getByText(/Dica 2 · −50 pontos/i)).toBeVisible()
  await closeHint.click()
  await expect.poll(() => page.getByText(/−50 pontos/).evaluateAll((elements) => elements.some((element) => {
    const rect = element.getBoundingClientRect()
    return rect.width > 0 && rect.height > 0
  }))).toBe(true)
  expect(await page.getByTestId('quiz-options').getByRole('button').allTextContents()).toEqual(initialOptions)
  const decisionHeightBeforeAnswer = await page.getByTestId('quiz-decision-card').evaluate((card) => card.getBoundingClientRect().height)
  const photoGeometryBeforeAnswer = await page.getByTestId('clue-frame').evaluate((photo) => {
    const rect = photo.getBoundingClientRect()
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
  })
  const firstCorrectOption = Number(await page.getByTestId('quiz-screen').getAttribute('data-correct-option'))
  const firstWrongOption = firstCorrectOption === 1 ? 2 : 1
  await page.getByTestId(`answer-option-${firstWrongOption}`).click()
  await expect(page.getByTestId('quiz-feedback')).toBeVisible()
  await expect(page.getByTestId('quiz-feedback-title')).toBeVisible()
  await expect(page.getByText('Seu palpite', { exact: true })).toBeVisible()
  await expect(page.getByText('Resposta correta', { exact: true })).toBeVisible()
  await expect(page.getByTestId('quiz-feedback-learn-more')).toHaveCount(0)
  await expect(page.getByTestId('quiz-learn-more')).toBeVisible()
  if (!isMobile) {
    await expect.poll(() => page.getByTestId('quiz-decision-card').evaluate((card, expectedHeight) => Math.abs(card.getBoundingClientRect().height - expectedHeight), decisionHeightBeforeAnswer)).toBeLessThanOrEqual(8)
  }
  const photoGeometryAfterAnswer = await page.getByTestId('clue-frame').evaluate((photo) => {
    const rect = photo.getBoundingClientRect()
    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height }
  })
  if (isMobile) {
    expect({
      x: photoGeometryAfterAnswer.x,
      width: photoGeometryAfterAnswer.width,
      height: photoGeometryAfterAnswer.height,
    }).toEqual({
      x: photoGeometryBeforeAnswer.x,
      width: photoGeometryBeforeAnswer.width,
      height: photoGeometryBeforeAnswer.height,
    })
  } else {
    expect(photoGeometryAfterAnswer).toEqual(photoGeometryBeforeAnswer)
  }
  expect(await page.getByTestId('quiz-feedback').evaluate((feedback) => [
    getComputedStyle(feedback).transform,
    getComputedStyle(feedback.firstElementChild!).transform,
  ])).toEqual(['none', 'none'])
  await continueFromFeedback(page, 1)

  for (let round = 1; round < 6; round += 1) {
    playedCities.push(await correctCityName(page))
    await answerCurrentCityCorrectly(page)
    if (round === 2) await expect(page.getByTestId('quiz-feedback-title')).toBeVisible()
    await continueFromFeedback(page, round === 5 ? null : round + 1)
  }

  await dismissResultReveal(page)
  await expect(page.getByRole('heading', { name: 'Partida concluída.' })).toBeVisible()
  await expect(page.getByTestId('result-intro')).toContainText('5 de 6 cidades')
  await expect(page.getByTestId('result-performance-title')).toBeVisible()
  await expect(page.getByTestId('result-route-stop-1')).toHaveAttribute('data-route-state', 'wrong')
  await expect(page.getByTestId('result-route-stop-2')).toHaveAttribute('data-route-state', 'correct')
  await expect(page.getByText('5/6', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Ranking local' })).toBeVisible()
  await expect(page.getByLabel(/Novo carimbo/i)).toBeVisible()
  if (isMobile) await page.getByTestId('result-history-toggle').click()
  const secondRound = page.getByTestId('result-route-stop-2').getByRole('button')
  await secondRound.click()
  await expect(secondRound).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('result-history-detail')).toContainText('Rodada 2')

  await page.getByRole('button', { name: 'Jogar novamente' }).click()
  await expect(page.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()
  expect(playedCities).not.toContain(await correctCityName(page))
  if (isMobile) {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  } else {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(8)
  }
  await page.getByRole('button', { name: 'Ir para Home do MinasGuess' }).click()
  await expect(page.getByRole('heading', { name: /reconhece Minas só de olhar/i })).toBeVisible()
})

async function correctCityName(page: Page): Promise<string> {
  const quiz = page.locator('[data-screen="quiz"] [data-correct-option]')
  const correctOption = await quiz.getAttribute('data-correct-option')
  if (!correctOption) throw new Error('Current round did not expose its deterministic answer index')
  const label = await page.getByTestId(`answer-option-${correctOption}`).getAttribute('aria-label')
  if (!label) throw new Error('Correct option did not expose an accessible label')
  return label.replace(/^Alternativa \d+:\s*/, '')
}

async function answerCurrentCityCorrectly(page: Page) {
  const quiz = page.locator('[data-screen="quiz"] [data-correct-option]')
  const correctOption = await quiz.getAttribute('data-correct-option')
  if (!correctOption) throw new Error('Current round did not expose its deterministic answer index')
  await page.getByRole('button', { name: new RegExp(`Alternativa ${correctOption}:`) }).click()
}

async function continueFromFeedback(page: Page, nextRoundIndex: number | null) {
  const continueButton = page.getByRole('button', { name: nextRoundIndex === null ? 'Ver resultado' : 'Próxima rodada' })
  await expect(continueButton).toBeEnabled()
  await continueButton.click()
  if (nextRoundIndex !== null) {
    await expect(page.getByLabel(new RegExp(`Rodada: rodada ${nextRoundIndex + 1} de 6`))).toBeVisible()
  }
}
