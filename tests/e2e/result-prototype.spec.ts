import { expect, test } from '@playwright/test'

const variants = ['folha', 'carimbo', 'rota'] as const

for (const variant of variants) {
  test(`keeps the ${variant} result prototype responsive and intentionally ordered`, async ({ page }, testInfo) => {
    await page.goto(`/?screen=result&prototype=board&variant=${variant}&state=perfect`)

    const prototype = page.getByTestId('result-prototype')
    await expect(prototype).toHaveAttribute('data-prototype-variant', variant)
    await expect(page.getByTestId('result-prototype-score')).toBeVisible()
    await expect(page.getByTestId('result-prototype-route')).toBeVisible()
    await expect(page.getByTestId('result-prototype-switcher')).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)

    if (testInfo.project.name === 'mobile') {
      if (variant === 'carimbo') {
        await expect.poll(() => page.getByTestId('result-prototype-actions').evaluate((actions) => {
          const route = document.querySelector<HTMLElement>('[data-testid="result-prototype-route"]')
          return actions.getBoundingClientRect().top < window.innerHeight
            && route !== null
            && actions.getBoundingClientRect().top < route.getBoundingClientRect().top
        })).toBe(true)
      } else {
        await expect.poll(() => page.getByTestId('result-prototype-route').evaluate((element) => {
          const rect = element.getBoundingClientRect()
          return rect.top < window.innerHeight
        })).toBe(true)
      }
    }
  })
}

test('keeps Folha motion to one brief result beat', async ({ page }) => {
  await page.goto('/?screen=result&prototype=board&variant=folha&state=perfect')

  const prototype = page.getByTestId('result-prototype')
  await expect.poll(() => prototype.evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  const celebration = page.getByTestId('result-prototype-celebration')
  await expect(celebration).toBeVisible()
  await expect(celebration.locator('i')).toHaveCount(24)
  const longestAnimationMs = await celebration.locator('i').evaluateAll((particles) => Math.max(...particles.map((particle) => {
    const style = getComputedStyle(particle)
    return (Number.parseFloat(style.animationDelay) + Number.parseFloat(style.animationDuration)) * 1_000
  })))
  expect(longestAnimationMs).toBeLessThanOrEqual(1_700)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => celebration.evaluate((element) => getComputedStyle(element).display)).toBe('none')
})

test('closes Carimbo as a match result with MG seal and no city inspect', async ({ page }) => {
  await page.goto('/?screen=result&prototype=board&variant=carimbo&state=perfect')

  const celebration = page.getByTestId('result-prototype-celebration')
  const seal = page.getByTestId('result-prototype-seal')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(seal).toBeVisible()
  await expect(seal).toContainText('MG')
  await expect(seal.getByTestId('result-prototype-score')).toContainText('600')
  await expect(page.getByRole('button', { name: 'Jogar novamente' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Saiba mais' })).toHaveCount(0)
  await expect(page.getByTestId('result-prototype-route').locator('li')).toHaveCount(6)
  await expect(celebration.locator('i')).toHaveCount(14)
  await expect.poll(() => celebration.evaluate((element) => getComputedStyle(element).position)).toBe('absolute')

  const finds = page.getByTestId('result-prototype-finds')
  await expect(finds).toBeVisible()
  await expect(finds).toContainText('Lobino')
  const sealRadius = await seal.evaluate((element) => getComputedStyle(element).borderRadius)
  expect(sealRadius === '50%' || sealRadius === '999px').toBe(false)
  await expect(finds.locator('figure')).toHaveCount(1)
  await expect(finds.locator('article')).toHaveCount(0)

  const longestAnimationMs = await celebration.locator('i').evaluateAll((particles) => Math.max(...particles.map((particle) => {
    const style = getComputedStyle(particle)
    return (Number.parseFloat(style.animationDelay) + Number.parseFloat(style.animationDuration)) * 1_000
  })))
  expect(longestAnimationMs).toBeLessThanOrEqual(1_700)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => celebration.evaluate((element) => getComputedStyle(element).display)).toBe('none')
})

test('snaps Carimbo score without victory motion when reduced motion is on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/?screen=result&prototype=board&variant=carimbo&state=perfect')

  await expect(page.getByTestId('result-prototype-score')).toHaveText('600')
  await expect.poll(() => page.getByTestId('result-prototype-seal-column').evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  await expect.poll(() => page.getByTestId('result-prototype-celebration').evaluate((element) => getComputedStyle(element).display)).toBe('none')
})

test('keeps Rota as a photo strip without a full-screen burst', async ({ page }) => {
  await page.goto('/?screen=result&prototype=board&variant=rota&state=mixed')
  await expect(page.getByTestId('result-prototype-celebration')).toHaveCount(0)
  await expect(page.getByTestId('result-prototype-route')).toBeVisible()

  await page.goto('/?screen=result&prototype=board&variant=rota&state=timeout')
  await expect(page.getByTestId('result-prototype-celebration')).toHaveCount(0)
  await expect(page.getByTestId('result-prototype-route')).toBeVisible()
})

test('previews timeout as a distinct, non-celebratory state', async ({ page }) => {
  await page.goto('/?screen=result&prototype=board&variant=carimbo&state=timeout')

  await expect(page.getByTestId('result-prototype')).toHaveAttribute('data-result-tone', 'timeout')
  await expect(page.getByTestId('result-prototype-score')).toContainText('200')
  await expect(page.getByTestId('result-prototype-seal')).toContainText('MG')
  await expect(page.getByRole('link', { name: 'Saiba mais' })).toHaveCount(0)
  await expect(page.getByTestId('result-prototype-celebration')).toHaveCount(0)
})
