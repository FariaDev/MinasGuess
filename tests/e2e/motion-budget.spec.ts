import { expect, test, type Locator } from '@playwright/test'

test('reserves expressive motion for one beat at a time', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.999 })

  await page.goto('/?screen=home')
  const photoStack = page.getByTestId('atlas-clue-viewer')
  await expect(photoStack).toBeVisible()
  await expect.poll(() => photoStack.evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  const activePhoto = photoStack.locator('[data-active="true"]')
  await expect(activePhoto).toBeVisible()
  await expect.poll(() => activePhoto.evaluate((element) => getComputedStyle(element).transitionDuration)).toContain('0.52s')

  await page.goto('/?screen=quiz')
  const quiz = page.getByTestId('quiz-screen')
  await expect(quiz).toBeVisible()
  await expect.poll(() => quiz.evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  const correct = Number(await quiz.getAttribute('data-correct-option'))
  const wrong = correct === 1 ? 2 : 1
  await page.getByTestId(`answer-option-${wrong}`).click()
  await expect(page.getByTestId('quiz-feedback')).toBeVisible()
  await expect(page.getByTestId('quiz-photo-note')).toBeVisible()
  for (const testId of ['quiz-feedback', 'quiz-photo-note', 'quiz-continuation']) {
    await expect.poll(() => page.getByTestId(testId).evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  }

  await page.goto('/?screen=result&preview=board')
  const result = page.getByTestId('result-screen')
  await expect(result).toBeVisible()
  await expect.poll(() => result.evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  const celebration = page.getByTestId('result-celebration')
  await expect(celebration).toBeVisible()
  const burstCount = await celebration.locator('i').count()
  expect(burstCount).toBe(14)
  await expect.poll(() => page.getByTestId('result-stage').evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  await expect.poll(() => page.getByTestId('result-route').locator('li').first().evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  const longestBurstMs = await celebration.locator('i').evaluateAll((particles) => Math.max(...particles.map((particle) => {
    const style = getComputedStyle(particle)
    return (Number.parseFloat(style.animationDelay) + Number.parseFloat(style.animationDuration)) * 1_000
  })))
  expect(longestBurstMs).toBeGreaterThanOrEqual(1_200)
  expect(longestBurstMs).toBeLessThanOrEqual(1_700)

  await page.goto('/?screen=collection')
  const collection = page.getByTestId('collection-screen')
  await expect(collection).toBeVisible()
  await expect.poll(() => collection.evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  await expect(page.locator('[data-city-card]')).toHaveCount(50)
  await expect.poll(() => page.getByTestId('collection-passport-rail').evaluate((element) => getComputedStyle(element).animationName)).toBe('none')

  await page.goto('/?screen=credits')
  const credits = page.locator('section[aria-labelledby="credits-title"]')
  await expect(credits).toBeVisible()
  await expect.poll(() => credits.evaluate((element) => getComputedStyle(element).animationName)).toContain('credits-enter')
  await expect.poll(() => credits.getByText('Maria Clara').evaluate((element) => getComputedStyle(element.closest('div')!).animationName)).toBe('none')
})

test('removes Home autoplay and Collection and Credits motion when reduced motion is requested', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })

  await page.goto('/?screen=home')
  const reducedMotionStack = page.getByTestId('atlas-clue-viewer')
  await expect(reducedMotionStack).toHaveAttribute('data-auto-rotation', 'disabled')
  await expect(page.getByTestId('home-photo-interaction-cue')).toHaveCount(0)
  await page.getByRole('button', { name: 'História Passa Quatro', exact: true }).click()
  await expect.poll(() => page.getByTestId('home-route-gallery-story').evaluate((element) => getComputedStyle(element).animationName)).toBe('none')

  await page.goto('/?screen=collection')
  await expect.poll(() => page.getByTestId('collection-screen').evaluate((element) => getComputedStyle(element).animationName)).toBe('none')

  await page.goto('/?screen=quiz')
  const hintButton = page.getByTestId('quiz-hint-button')
  const hintBox = await hintButton.boundingBox()
  if (!hintBox) throw new Error('Quiz hint ticket did not expose a bounding box')
  // Park the pointer on the ticket's top border: a hover that moves the button
  // slips it out from under the cursor and oscillates between two positions.
  await page.mouse.move(hintBox.x + hintBox.width / 2, hintBox.y + 1)
  await expect.poll(() => hintButton.evaluate((element) => element.matches(':hover'))).toBe(true)
  await expect.poll(() => distinctPositions(hintButton)).toBe(1)
  // Reduced motion also removes the press feedback, which used to win on specificity.
  await page.mouse.down()
  await expect.poll(() => hintButton.evaluate((element) => getComputedStyle(element).transform)).toBe('none')
  await page.mouse.up()
  const hintSheet = page.getByRole('dialog', { name: 'Dica da parada' })
  await expect(hintSheet).toBeVisible()
  await expect.poll(() => hintSheet.evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  await expect(page.getByRole('button', { name: 'Fechar dica' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(hintButton).toBeFocused()

  await page.goto('/?screen=credits')
  await expect.poll(() => page.locator('section[aria-labelledby="credits-title"]').evaluate((element) => getComputedStyle(element).animationName)).toContain('credits-fade')
})

/** How many distinct positions the element holds across consecutive frames. */
function distinctPositions(locator: Locator): Promise<number> {
  return locator.evaluate(async (element) => {
    const seen = new Set<string>()
    for (let index = 0; index < 24; index += 1) {
      await new Promise((resolve) => requestAnimationFrame(resolve))
      const rect = element.getBoundingClientRect()
      seen.add(`${Math.round(rect.x)}:${Math.round(rect.y)}`)
    }
    return seen.size
  })
}
