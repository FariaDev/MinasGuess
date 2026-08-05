import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'

const screens = [
  { id: 'home', heading: /Reconhece Minas só de olhar/i },
  { id: 'quiz', heading: /Onde é esse lugar/i },
  { id: 'result', heading: /Rota perfeita|Partida concluída|Partida encerrada/i },
] as const

for (const screen of screens) {
  test(`captures the ${screen.id} prototype`, async ({ page }, testInfo) => {
    await page.goto(`/?screen=${screen.id}`)
    await expect(page.getByRole('heading', { name: screen.heading })).toBeVisible()
    if (screen.id === 'result') await expect(page.getByRole('heading', { name: 'Ranking local' })).toBeVisible()
    if (screen.id === 'quiz') await expect(page.getByRole('button', { name: 'Usar dica' })).toBeVisible()
    const images = page.locator('img')
    const imageCount = await images.count()
    for (let index = 0; index < imageCount; index += 1) {
      await images.nth(index).scrollIntoViewIfNeeded()
      await expect.poll(() => images.nth(index).evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)
    }
    await page.evaluate(async () => {
      window.scrollTo(0, 0)
      await Promise.all(document.getAnimations().filter((animation) => animation.effect?.getTiming().iterations !== Infinity).map((animation) => animation.finished))
    })
    const reviewDirectory = resolve(process.cwd(), 'review', 'automated-current')
    await mkdir(reviewDirectory, { recursive: true })
    await page.screenshot({ path: resolve(reviewDirectory, `${screen.id}-${testInfo.project.name}.png`), fullPage: screen.id !== 'quiz' })
  })
}
