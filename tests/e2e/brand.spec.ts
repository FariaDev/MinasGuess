import { expect, test } from '@playwright/test'

test('keeps the MinasGuess navbar lockup stable and serves brand metadata', async ({ page, request }) => {
  await page.goto('/?screen=home')

  const navbarMark = page.locator('[data-testid="brand-navbar-mark"]:visible').first()
  const lockup = navbarMark.getByTestId('brand-wordmark')
  await expect(lockup).toBeVisible()
  await expect(lockup).toHaveAttribute('src', '/brand/minasguess-navbar-512.png?v=6')
  await expect(navbarMark.locator('img')).toHaveCount(1)

  const boxBefore = await navbarMark.boundingBox()
  await navbarMark.hover()
  await expect(lockup).toBeVisible()
  expect(await navbarMark.boundingBox()).toEqual(boxBefore)

  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute('href', '/brand/favicon.svg?v=6')
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/brand/apple-touch-icon.png?v=6')
  await expect(page.locator('link[rel="mask-icon"]')).toHaveAttribute('href', '/brand/safari-pinned-tab.svg?v=6')
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/site.webmanifest')
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', '/brand/minasguess-og-v2.png')
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', '/brand/minasguess-og-v2.png')

  for (const asset of ['/brand/favicon.svg', '/brand/favicon-16.png', '/brand/favicon-32.png', '/brand/safari-pinned-tab.svg', '/brand/apple-touch-icon.png', '/brand/icon-192.png', '/brand/icon-512.png', '/brand/minasguess-og-v2.png', '/brand/minasguess-navbar-512.png', '/brand/minasguess-navbar-512.webp', '/brand/minasguess-monogram.svg', '/brand/minasguess-monogram.png', '/site.webmanifest']) {
    const response = await request.get(asset)
    expect(response.ok(), asset).toBe(true)
  }

  await page.goto('/?screen=credits')
  const creditsHeader = page.locator('header').filter({ has: page.getByRole('button', { name: 'Ir para Home do MinasGuess' }) })
  const creditsLockup = creditsHeader.getByTestId('brand-navbar-mark').getByTestId('brand-wordmark')
  await expect(creditsLockup).toHaveAttribute('src', '/brand/minasguess-navbar-512.png?v=6')
  await expect(creditsHeader.locator('img')).toHaveCount(1)
  await expect(page.locator('main').getByText('MinasGuess', { exact: true })).toHaveCount(0)
})
