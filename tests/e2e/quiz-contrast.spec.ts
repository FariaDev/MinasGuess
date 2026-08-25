import { expect, test } from '@playwright/test'

test('Quiz keeps focus and answer states explicit in elevated and forced colors', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Contrast behavior only needs one Chromium viewport')
  await page.emulateMedia({ contrast: 'more' })
  await page.goto('/?screen=quiz')

  expect(await page.evaluate(() => matchMedia('(prefers-contrast: more)').matches)).toBe(true)
  const firstOption = page.getByTestId('answer-option-1')
  await firstOption.focus()
  const elevatedFocus = await firstOption.evaluate((button) => {
    const style = getComputedStyle(button)
    return { borderWidth: style.borderTopWidth, outlineStyle: style.outlineStyle }
  })
  expect(Number.parseFloat(elevatedFocus.borderWidth)).toBeGreaterThanOrEqual(3)
  expect(elevatedFocus.outlineStyle).not.toBe('none')

  const correctOption = Number(await page.getByTestId('quiz-screen').getAttribute('data-correct-option'))
  const wrongOption = correctOption === 1 ? 2 : 1
  await page.keyboard.press(String(wrongOption))
  const correct = page.getByTestId(`answer-option-${correctOption}`)
  const wrong = page.getByTestId(`answer-option-${wrongOption}`)
  await expect(correct).toHaveAttribute('data-answer-state', 'correct')
  await expect(wrong).toHaveAttribute('data-answer-state', 'wrong')
  for (const answer of [correct, wrong]) {
    const style = await answer.evaluate((button) => getComputedStyle(button))
    expect(style.outlineStyle).not.toBe('none')
    expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2)
    expect(style.boxShadow).toBe('none')
  }

  await page.emulateMedia({ contrast: 'no-preference', forcedColors: 'active' })
  expect(await page.evaluate(() => matchMedia('(forced-colors: active)').matches)).toBe(true)
  await expect(correct).toHaveAttribute('data-answer-state', 'correct')
  await expect(wrong).toHaveAttribute('data-answer-state', 'wrong')
  for (const answer of [correct, wrong]) {
    const style = await answer.evaluate((button) => getComputedStyle(button))
    expect(style.outlineStyle).not.toBe('none')
    expect(Number.parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2)
    expect(style.boxShadow).toBe('none')
  }

  await page.getByRole('button', { name: 'Ir para Home do MinasGuess' }).focus()
  const forcedFocus = await page.getByRole('button', { name: 'Ir para Home do MinasGuess' }).evaluate((button) => getComputedStyle(button))
  expect(forcedFocus.outlineStyle).not.toBe('none')
})

test('Queijim Supremo keeps the brass identity on an accessible contrast surface', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Result contrast behavior only needs one Chromium viewport')
  await page.emulateMedia({ contrast: 'more' })
  await page.goto('/?screen=result&preview=board')

  const title = page.getByRole('heading', { name: 'Queijim Supremo' })
  const colors = await title.evaluate((element) => {
    const style = getComputedStyle(element)
    return { background: style.backgroundColor, color: style.color }
  })
  expect(colors.color).toBe('rgb(221, 167, 41)')
  expect(colors.background).toBe('rgb(36, 56, 47)')
})
