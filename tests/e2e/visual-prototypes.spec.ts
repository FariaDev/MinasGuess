import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'

const screens = [
  { id: 'home', heading: /Reconheça a cidade\. encontre o próximo lugar/i },
  { id: 'quiz', heading: /Onde é esse lugar/i },
  { id: 'result', heading: /Queijim Supremo|Lenda do Sul de Minas|Conhecedor das Praças|Mineiro em Treinamento|Turista Perdido|Tempo esgotado no caminho/i },
] as const

for (const screen of screens) {
  test(`captures the ${screen.id} prototype`, async ({ page }, testInfo) => {
    await page.clock.install({ time: new Date('2026-08-24T00:00:00.000Z') })
    await page.goto(screen.id === 'result' ? '/?screen=result&preview=board' : `/?screen=${screen.id}`)
    await expect(page.getByRole('heading', { name: screen.heading })).toBeVisible()
    if (screen.id === 'result') {
      await expect(page.getByRole('heading', { name: 'Ranking local' })).toBeVisible()
      // The carimbo count-up re-renders the score mid-animation; wait for the final stamp.
      await expect(page.getByRole('status').filter({ hasText: 'Pontuação:' })).toBeVisible()
    }
    if (screen.id === 'quiz') await expect(page.getByRole('button', { name: 'Usar dica' })).toBeVisible()
    const images = page.locator('img')
    const imageCount = await images.count()
    for (let index = 0; index < imageCount; index += 1) {
      await images.nth(index).scrollIntoViewIfNeeded()
      await expect.poll(() => images.nth(index).evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)
    }
    await page.evaluate(async () => {
      window.scrollTo(0, 0)
      await Promise.allSettled(document.getAnimations().filter((animation) => animation.effect?.getTiming().iterations !== Infinity).map((animation) => animation.finished))
    })
    const reviewDirectory = resolve(process.cwd(), 'review', 'automated-current')
    await mkdir(reviewDirectory, { recursive: true })
    await page.screenshot({ path: resolve(reviewDirectory, `${screen.id}-${testInfo.project.name}.png`), fullPage: screen.id !== 'quiz' })
  })
}
