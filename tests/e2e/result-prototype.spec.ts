import { expect, test } from '@playwright/test'

const variants = ['placar', 'caderno', 'passaporte'] as const

for (const variant of variants) {
  test(`keeps the ${variant} result prototype responsive and route-first`, async ({ page }, testInfo) => {
    await page.goto(`/?screen=result&prototype=board&variant=${variant}&state=perfect`)

    const prototype = page.getByTestId('result-prototype')
    await expect(prototype).toHaveAttribute('data-prototype-variant', variant)
    await expect(page.getByRole('heading', { name: 'Rota perfeita.' })).toBeVisible()
    await expect(page.getByTestId('result-prototype-route')).toBeVisible()
    await expect(page.getByTestId('result-prototype-switcher')).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)

    if (testInfo.project.name === 'mobile') {
      await expect.poll(() => page.getByTestId('result-prototype-route').evaluate((element) => {
        const rect = element.getBoundingClientRect()
        return rect.top < window.innerHeight
      })).toBe(true)
      const compareButton = page.getByRole('button', { name: /Abrir comparação/ })
      await expect(compareButton).toBeVisible()
      await expect.poll(() => compareButton.evaluate((element) => element.getBoundingClientRect().bottom)).toBeLessThan(76)
    }
  })
}

test('keeps prototype motion to one brief result beat', async ({ page }) => {
  await page.goto('/?screen=result&prototype=board&variant=placar&state=perfect')

  const prototype = page.getByTestId('result-prototype')
  await expect.poll(() => prototype.evaluate((element) => getComputedStyle(element).animationName)).toBe('none')
  const celebration = page.getByTestId('result-prototype-celebration')
  await expect(celebration).toBeVisible()
  await expect(celebration.locator('i')).toHaveCount(16)
  const longestAnimationMs = await celebration.locator('i').evaluateAll((particles) => Math.max(...particles.map((particle) => {
    const style = getComputedStyle(particle)
    return (Number.parseFloat(style.animationDelay) + Number.parseFloat(style.animationDuration)) * 1_000
  })))
  expect(longestAnimationMs).toBeLessThanOrEqual(1_700)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => celebration.evaluate((element) => getComputedStyle(element).display)).toBe('none')
})

test('restores the Caderno spread and celebrates across the full viewport', async ({ page }) => {
  await page.goto('/?screen=result&prototype=board&variant=caderno&state=perfect')

  const celebration = page.getByTestId('result-prototype-celebration')

  await expect(page.getByRole('heading', { name: 'Rota da partida' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'A viagem em números' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ver coleção' })).toBeVisible()
  await expect(celebration.locator('i')).toHaveCount(48)
  await expect.poll(() => celebration.evaluate((element) => getComputedStyle(element).position)).toBe('fixed')

  const horizontalSpan = await celebration.locator('i').evaluateAll((particles) => {
    const positions = particles.map((particle) => particle.getBoundingClientRect().left)
    return Math.max(...positions) - Math.min(...positions)
  })
  expect(horizontalSpan).toBeGreaterThan((await page.evaluate(() => window.innerWidth)) * 0.8)

  const longestAnimationMs = await celebration.locator('i').evaluateAll((particles) => Math.max(...particles.map((particle) => {
    const style = getComputedStyle(particle)
    return (Number.parseFloat(style.animationDelay) + Number.parseFloat(style.animationDuration)) * 1_000
  })))
  expect(longestAnimationMs).toBeLessThanOrEqual(2_300)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect.poll(() => celebration.evaluate((element) => getComputedStyle(element).display)).toBe('none')
})

test('keeps mixed and timeout Caderno states calm', async ({ page }) => {
  await page.goto('/?screen=result&prototype=board&variant=caderno&state=mixed')
  await expect(page.getByTestId('result-prototype-celebration').locator('i')).toHaveCount(48)

  await page.goto('/?screen=result&prototype=board&variant=caderno&state=timeout')
  await expect(page.getByTestId('result-prototype-celebration')).toHaveCount(0)
  await expect(page.getByTestId('result-prototype-route')).toBeVisible()
})

test('previews timeout as a distinct, non-celebratory state', async ({ page }) => {
  await page.goto('/?screen=result&prototype=board&variant=passaporte&state=timeout')

  await expect(page.getByTestId('result-prototype')).toHaveAttribute('data-result-tone', 'timeout')
  await expect(page.getByRole('heading', { name: 'Partida encerrada.' })).toBeVisible()
  await expect(page.getByTestId('result-prototype-celebration')).toHaveCount(0)
  await expect(page.getByTestId('result-prototype-score')).toContainText('200')
})
