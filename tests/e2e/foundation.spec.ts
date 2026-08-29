import { expect, test } from '@playwright/test'

test('loads the Home visual prototype', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: /Reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()
})

test('keeps review navigation hidden and assigns scroll intentionally', async ({ page }, testInfo) => {
  await page.goto('/?screen=home')
  const homeNavigation = page.getByRole('navigation', { name: 'Navegação principal' })
  if (testInfo.project.name === 'tablet' || testInfo.project.name === 'mobile') await expect(homeNavigation).toHaveCount(0)
  else await expect(homeNavigation).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeGreaterThan(8)

  await page.goto('/?screen=result&preview=board')
  await expect(page.getByRole('navigation', { name: 'Navegação do resultado' })).toBeVisible()
  await expect(page.getByTestId('result-screen')).toBeVisible()

  await page.goto('/?screen=quiz')
  await expect(page.locator('nav')).toHaveCount(0)
  await expect(page.getByTestId('quiz-neutral-status')).toBeVisible()
  await expect(page.getByTestId('quiz-continue')).toHaveCount(0)
  if (testInfo.project.name === 'mobile') {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
    await expect.poll(() => page.getByTestId('quiz-header').evaluate((header) => getComputedStyle(header).position)).toBe('sticky')
    await expect.poll(() => page.getByTestId('clue-visual').evaluate((photo) => photo.getBoundingClientRect().height)).toBeGreaterThanOrEqual(280)
    await page.getByTestId('quiz-decision-card').scrollIntoViewIfNeeded()
    await expect(page.getByTestId('quiz-neutral-status')).toBeVisible()
  } else {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(8)
  }
})

test('keeps compact mobile screens unclipped and removes repeated Quiz metadata', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mobile-only density contract')
  await page.setViewportSize({ width: 360, height: 740 })
  await page.addInitScript(() => { Math.random = () => 0.999 })

  await page.goto('/?screen=modes')
  await expect(page.getByRole('tab', { name: 'Clássico' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Desafio' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)

  await page.getByRole('button', { name: 'Jogar Clássico' }).click()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)

  await expect(page.getByTestId('quiz-round-label')).toBeVisible()
  await expect(page.getByTestId('quiz-neutral-status')).toBeVisible()
  await expect.poll(() => page.getByTestId('quiz-decision-card').evaluate((card) => card.scrollHeight - card.clientHeight)).toBeLessThanOrEqual(1)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeGreaterThan(8)
})

test('uses page scroll instead of a nested card on short landscape Quiz feedback', async ({ page }) => {
  await page.setViewportSize({ width: 873, height: 536 })
  await page.addInitScript(() => { Math.random = () => 0.999 })
  await page.goto('/?screen=quiz')

  await page.locator('[data-testid^="answer-option-"]').first().click()
  await expect(page.getByTestId('quiz-tourism-card')).toHaveCount(0)
  await expect(page.getByTestId('quiz-feedback-title')).toHaveText(/Acertou|Errou/)
  await expect.poll(() => page.getByTestId('quiz-decision-card').evaluate((card) => ({
    nestedOverflow: card.scrollHeight - card.clientHeight,
    overflowY: getComputedStyle(card).overflowY,
  }))).toEqual({ nestedOverflow: 0, overflowY: 'visible' })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeGreaterThan(8)

  await page.getByTestId('quiz-continuation').scrollIntoViewIfNeeded()
  await expect(page.getByTestId('quiz-continue')).toBeVisible()
})

test('honors reduced motion without hiding Quiz feedback', async ({ page }, testInfo) => {
  await page.addInitScript(() => { Math.random = () => 0.999 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?screen=quiz')

  await page.getByRole('button', { name: /Alternativa 1: Santa Rita do Sapucaí/i }).click()
  const feedback = page.getByTestId('quiz-feedback')
  await expect(feedback).toBeVisible()
  // Curiosity lives in the photo bubble (not inside the decision recado).
  const photoNote = page.getByTestId('quiz-photo-note')
  await expect(photoNote).toBeVisible()
  await expect(photoNote.getByText('Curiosidade')).toBeVisible()
  await expect(photoNote.locator('[data-note]')).toHaveAttribute('data-note', /Inatel/)
  if (!['desktop', 'desktop-low', 'ultrawide'].includes(testInfo.project.name)) {
    await expect(photoNote).toContainText('Inatel')
  }
  await page.evaluate(async () => {
    await Promise.all(document.getAnimations().map((animation) => animation.finished))
  })
  const motion = await page.evaluate(() => {
    const quiz = document.querySelector('section[aria-labelledby="quiz-title"]')
    const panel = document.querySelector('[data-testid="quiz-feedback"]')
    if (!quiz || !panel) return null
    const quizStyle = getComputedStyle(quiz)
    const panelStyle = getComputedStyle(panel)
    return {
      quizAnimation: quizStyle.animationName,
      feedbackAnimation: panelStyle.animationName,
      quizTransform: quizStyle.transform,
      feedbackTransform: panelStyle.transform,
      feedbackOpacity: panelStyle.opacity,
    }
  })

  expect(motion).not.toBeNull()
  expect(motion?.quizAnimation).toBe('none')
  expect(motion?.feedbackAnimation).toBe('none')
  expect(motion?.quizTransform).toBe('none')
  expect(motion?.feedbackTransform).toBe('none')
  expect(motion?.feedbackOpacity).toBe('1')
})

test('keeps keyboard focus visible and core touch targets at least 44px', async ({ page }) => {
  await page.goto('/')
  await page.keyboard.press('Tab')

  const focus = await page.evaluate(() => {
    const element = document.activeElement
    if (!(element instanceof HTMLElement)) return null
    const style = getComputedStyle(element)
    return { tag: element.tagName, outlineWidth: style.outlineWidth, outlineStyle: style.outlineStyle }
  })
  expect(['A', 'BUTTON']).toContain(focus?.tag)
  expect(focus?.outlineStyle).not.toBe('none')
  expect(focus?.outlineWidth).not.toBe('0px')

  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, a[href]')].every((target) => {
    if (target.offsetParent === null) return true
    const rect = target.getBoundingClientRect()
    return rect.width >= 44 && rect.height >= 44
  }))).toBe(true)

  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('tab', { name: 'Desafio' }).click()
  await page.getByRole('button', { name: 'Jogar Desafio' }).click()
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, a[href]')].every((target) => {
    if (target.offsetParent === null) return true
    const rect = target.getBoundingClientRect()
    return rect.width >= 44 && rect.height >= 44
  }))).toBe(true)
})
