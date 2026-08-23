import { expect, test } from '@playwright/test'

test('keeps the MinasGuess navbar wordmark stable and serves brand metadata', async ({ page, request }) => {
  await page.goto('/?screen=home')

  const navbarMark = page.locator('[data-testid="brand-navbar-mark"]:visible').first()
  const wordmark = navbarMark.getByTestId('brand-wordmark')
  await expect(wordmark).toBeVisible()
  await expect(wordmark).toHaveText('MinasGuess')
  await expect(navbarMark.locator('img')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => document.fonts.check('24px "Londrina Solid"'))).toBe(true)

  const boxBefore = await navbarMark.boundingBox()
  await navbarMark.hover()
  await expect(wordmark).toBeVisible()
  expect(await navbarMark.boundingBox()).toEqual(boxBefore)

  const colors = await wordmark.locator('span').evaluateAll((parts) => parts.map((part) => getComputedStyle(part).color))
  expect(colors[0]).not.toBe(colors[1])

  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/brand/favicon.svg')
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/brand/apple-touch-icon.png')
  await expect(page.locator('link[rel="mask-icon"]')).toHaveAttribute('href', '/brand/safari-pinned-tab.svg')
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/site.webmanifest')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', '/brand/minasguess-og.png')

  for (const asset of ['/brand/favicon.svg', '/brand/favicon-16.png', '/brand/favicon-32.png', '/brand/safari-pinned-tab.svg', '/brand/apple-touch-icon.png', '/brand/icon-192.png', '/brand/icon-512.png', '/brand/minasguess-og.png', '/site.webmanifest']) {
    const response = await request.get(asset)
    expect(response.ok(), asset).toBe(true)
  }

  await page.goto('/?screen=credits')
  await expect(page.locator('img[src="/brand/minasguess-monogram.svg"]:visible')).toHaveCount(1)
})
