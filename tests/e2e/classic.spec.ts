import { expect, test, type Page } from '@playwright/test'
import { dismissResultReveal } from './result-reveal'

test('completes deterministic Classic at every responsive target and returns through replay/home', async ({ page }, testInfo) => {
  const isMobile = testInfo.project.name === 'mobile'
  await page.addInitScript(() => {
    Math.random = () => 0.999
    const motion = {
      scoreValues: [] as number[],
      burstStarted: false,
    }
    Reflect.set(window, '__officialResultMotion', motion)
    document.addEventListener('animationstart', (event) => {
      const target = event.target
      if (target instanceof Element && target.closest('[data-testid="result-celebration"]')) {
        motion.burstStarted = true
      }
    })
    const observeScore = () => {
      const score = document.querySelector('[data-testid="result-score"]')
      if (score) {
        const value = Number(score.textContent)
        if (Number.isFinite(value) && motion.scoreValues.at(-1) !== value) motion.scoreValues.push(value)
      }
      requestAnimationFrame(observeScore)
    }
    requestAnimationFrame(observeScore)
  })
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
  await expect(page.getByTestId('quiz-question')).toHaveText(playedCities[0]!)
  await expect(page.getByTestId('quiz-tourism-card')).toHaveCount(0)
  await expect(page.getByTestId('quiz-feedback-body')).toContainText('A cidade era')
  await expect(page.getByTestId('quiz-feedback-learn-more')).toHaveCount(0)
  await expect(page.getByTestId('quiz-learn-more')).toBeVisible()
  if (!isMobile) {
    const decisionHeightAfterAnswer = await page.getByTestId('quiz-decision-card').evaluate((card) => card.getBoundingClientRect().height)
    const boardHeight = await page.getByTestId('quiz-board').evaluate((board) => board.getBoundingClientRect().height)
    expect(decisionHeightAfterAnswer).toBeGreaterThanOrEqual(decisionHeightBeforeAnswer - 2)
    expect(decisionHeightAfterAnswer).toBeLessThanOrEqual(boardHeight + 1)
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
    if (round <= 2) await answerCurrentCityCorrectly(page)
    else await answerCurrentCityWrongly(page)
    if (round === 2) await expect(page.getByTestId('quiz-feedback-title')).toBeVisible()
    await continueFromFeedback(page, round === 5 ? null : round + 1)
  }

  await dismissResultReveal(page)
  await expect(page.getByRole('heading', { name: 'Mineiro em Treinamento' })).toBeVisible()
  await expect(page.getByTestId('result-score')).toHaveText('200')
  const resultMotion = await page.evaluate(() => Reflect.get(window, '__officialResultMotion') as {
    scoreValues: number[]
    burstStarted: boolean
  })
  expect(resultMotion.scoreValues[0]).toBe(0)
  expect(resultMotion.scoreValues.at(-1)).toBe(200)
  expect(resultMotion.scoreValues.length).toBeGreaterThanOrEqual(3)
  expect(resultMotion.burstStarted).toBe(true)
  await expect(page.getByTestId('result-seal')).toHaveAttribute('aria-label', 'Pontuação: 200 pontos')
  await expect(page.getByTestId('result-route')).toBeVisible()
  await expect(page.getByTestId('result-route').locator('li')).toHaveCount(6)
  await expect(page.getByTestId('result-route').locator('li[data-route-state="wrong"]')).toHaveCount(4)
  await expect(page.getByTestId('result-route').locator('li[data-route-state="correct"]')).toHaveCount(2)
  await expect(page.getByText('2 de 6 cidades', { exact: false })).toBeVisible()
  await expect(page.getByTestId('result-ranking').getByRole('heading', { name: 'Ranking local' })).toBeVisible()

  const notebookTriggers = page.getByTestId('result-route').getByRole('button', { name: /Abrir caderno de/i })
  await expect(notebookTriggers).toHaveCount(6)
  await expect(page.getByTestId('result-route').locator('li[data-route-state="wrong"] button')).toHaveCount(4)

  const notebookTrigger = page.getByTestId('result-route').locator('li[data-route-state="wrong"] button').first()
  await notebookTrigger.click()
  await expect(page.getByTestId('city-notebook')).toBeVisible()
  await expect(page.getByText('Anotação de passagem', { exact: true })).toBeVisible()
  await expect(page.getByTestId('city-notebook-travel-card')).toBeVisible()
  await expect(page.getByTestId('city-notebook-stamp-locked')).toBeVisible()
  await expect(page.getByTestId('city-notebook-share')).toHaveCount(0)
  await page.getByTestId('city-notebook-close').click()
  await expect(notebookTrigger).toBeFocused()

  await page.getByRole('button', { name: 'Refazer rota' }).click()
  await expect(page.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()
  expect(playedCities).not.toContain(await correctCityName(page))
  if (isMobile) {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  } else {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(8)
  }
  await page.getByRole('button', { name: 'Ir para Home do MinasGuess' }).click()
  await expect(page.getByRole('heading', { name: /reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()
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

async function answerCurrentCityWrongly(page: Page) {
  const quiz = page.locator('[data-screen="quiz"] [data-correct-option]')
  const correctOption = Number(await quiz.getAttribute('data-correct-option'))
  if (!correctOption) throw new Error('Current round did not expose its deterministic answer index')
  const wrongOption = correctOption === 1 ? 2 : 1
  await page.getByTestId(`answer-option-${wrongOption}`).click()
}

async function continueFromFeedback(page: Page, nextRoundIndex: number | null) {
  const continueButton = page.getByTestId('quiz-continue')
  await expect(continueButton).toContainText('Conhecer')
  await expect(continueButton).toBeEnabled()
  await continueButton.click()
  const transition = page.getByTestId('quiz-tourism-transition')
  await expect(transition).toBeVisible()
  await expect(page.getByTestId('tourism-transition-continue')).toHaveText(nextRoundIndex === null ? /Ver resultado/ : /Seguir para a próxima parada/)
  await page.getByTestId('tourism-transition-continue').click()
  if (nextRoundIndex !== null) {
    await expect(page.getByLabel(new RegExp(`Parada ${nextRoundIndex + 1} de 6`))).toBeVisible()
  }
}
