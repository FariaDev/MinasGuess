import { expect, test } from '@playwright/test'

test('opens the Quiz photo full screen, zooms it, closes accessibly, and shows real credit', async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.999 })
  await page.goto('/?screen=quiz')

  const inlineCredit = page.getByTestId('quiz-image-credit')
  await expect(inlineCredit).toBeVisible()
  await expect(inlineCredit).toContainText(/Fonte: .+ · .+/)
  await expect(inlineCredit).not.toHaveAttribute('href', /.+/)

  await page.getByTestId('quiz-expand-image').click()
  const viewer = page.getByTestId('image-viewer')
  await expect(viewer).toBeVisible()
  await expect(viewer.getByRole('img')).toBeVisible()
  await expect(page.getByTestId('image-viewer-credit')).toContainText(/Fonte: .+/)

  await viewer.getByRole('button', { name: 'Aumentar zoom' }).click()
  await expect(viewer.getByRole('button', { name: 'Restaurar zoom' })).toHaveText('150%')

  const viewport = page.getByTestId('image-viewer-viewport')
  const scene = page.getByTestId('image-viewer-scene')
  await viewport.hover()
  await page.mouse.wheel(0, 100)
  await expect(scene).toHaveAttribute('style', /translate3d\(0px, -/)
  await scene.evaluate(async (element) => {
    await Promise.all(element.getAnimations().map((animation) => animation.finished))
  })
  await viewport.dblclick()
  await expect(viewer.getByRole('button', { name: 'Restaurar zoom' })).toHaveText('100%')

  await page.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)
  await expect(page.getByTestId('quiz-expand-image')).toBeFocused()

  const correctOption = Number(await page.getByTestId('quiz-screen').getAttribute('data-correct-option'))
  await page.getByTestId(`answer-option-${correctOption}`).click()
  await expect(page.getByTestId('quiz-feedback')).toBeVisible()
  await expect(page.getByTestId('quiz-image-credit')).toHaveAttribute('href', /^https:\/\//)
})
