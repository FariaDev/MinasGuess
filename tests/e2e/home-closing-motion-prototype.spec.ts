import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, test } from '@playwright/test'

const variants = ['film', 'darkroom', 'projector'] as const

test.beforeEach(({ page }, testInfo) => {
  void page
  test.skip(
    testInfo.project.name !== 'desktop' && testInfo.project.name !== 'mobile',
    'Prototype captures run only at the comparison viewports',
  )
})

for (const variant of variants) {
  test(`captures the ${variant} Home closing prototype`, async ({ page }, testInfo) => {
    await page.goto(`/?screen=home&variant=${variant}`)

    const prototype = page.getByTestId('home-motion-prototype')
    await expect(prototype).toHaveAttribute('data-home-motion-variant', variant)

    const mechanics = page.getByTestId('home-mechanics-rail')
    await expect(mechanics.locator('li')).toHaveCount(4)
    await expect(page.getByRole('button', { name: 'Jogar agora' })).toHaveCount(2)
    await expect(page.getByText('Pronto?', { exact: true })).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => (
      document.documentElement.scrollWidth - document.documentElement.clientWidth
    ))).toBeLessThanOrEqual(1)

    const revealTarget = variant === 'projector'
      ? mechanics.locator('li').first()
      : page.locator('#atlas-mechanics')
    await expect(revealTarget).toHaveAttribute('data-revealed', 'false')
    await revealTarget.scrollIntoViewIfNeeded()
    await expect(revealTarget).toHaveAttribute('data-revealed', 'true')
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect(revealTarget).toHaveAttribute('data-revealed', 'true')

    const images = prototype.locator('img')
    for (let index = 0; index < await images.count(); index += 1) {
      await images.nth(index).scrollIntoViewIfNeeded()
      await expect.poll(() => images.nth(index).evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)
    }

    await page.getByTestId('home-final-cta').scrollIntoViewIfNeeded()
    await expect(page.getByTestId('home-final-cta')).toBeVisible()
    await page.waitForTimeout(900)
    await page.evaluate(() => window.scrollTo(0, 0))

    const reviewDirectory = resolve(process.cwd(), 'review', 'home-closing-motion-prototype')
    await mkdir(reviewDirectory, { recursive: true })
    await page.screenshot({
      fullPage: true,
      path: resolve(reviewDirectory, `${variant}-${testInfo.project.name}.png`),
    })
  })
}

test('settles the photographic sequence immediately with reduced motion', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Reduced-motion contract runs once')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?screen=home&variant=film')

  const mechanicsSection = page.locator('#atlas-mechanics')
  await expect(mechanicsSection).toHaveAttribute('data-revealed', 'true')
  await expect.poll(() => page.getByTestId('home-mechanics-rail').locator('li').first().evaluate((element) => (
    window.getComputedStyle(element).transitionDuration
  ))).toBe('0s')
})
