import { expect, test } from '@playwright/test'

test('keeps the photographic Home functional and responsive', async ({ page }, testInfo) => {
  await page.goto('/?screen=home')

  await expect(page.getByRole('heading', { name: 'Reconhece Minas só de olhar?' })).toBeVisible()
  const previewNavigation = page.getByRole('navigation', { name: 'Navegação principal' })
  if (testInfo.project.name === 'tablet' || testInfo.project.name === 'mobile') await expect(previewNavigation).toHaveCount(0)
  else await expect(previewNavigation).toBeVisible()
  await expect(page.getByTestId('home-observation-eye')).toBeVisible()
  const heroImages = page.getByTestId('atlas-clue-viewer').locator('img')
  await expect(heroImages).toHaveCount(2)
  await expect(heroImages.first()).toHaveAttribute('loading', 'eager')
  await expect(heroImages.first()).toHaveAttribute('fetchpriority', 'high')
  await heroImages.first().scrollIntoViewIfNeeded()
  await expect.poll(() => heroImages.evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0))).toBe(true)

  await expect(page.getByTestId('atlas-clue-viewer')).toContainText('Pista 1 de 2')
  await expect(page.getByTestId('atlas-clue-viewer')).toContainText('Pista 2 de 2')
  await expect(page.getByRole('button', { name: 'Mostrar pista 2' })).toHaveCount(0)
  await expect(page.getByTestId('home-cities-rail')).toHaveCount(0)
  await expect(page.getByTestId('home-demo-photo-note')).toHaveCount(0)

  const mechanics = page.getByTestId('home-mechanics-rail')
  await expect(mechanics).toContainText('Observe')
  await expect(mechanics).toContainText('Compare')
  await expect(mechanics).toContainText('Escolha')
  await expect(mechanics).toContainText('Descubra')
  await expect(mechanics.locator('li')).toHaveCount(4)
  await expect(mechanics).not.toContainText('Igreja')
  await expect(mechanics).not.toContainText('Cafezal')
  await mechanics.scrollIntoViewIfNeeded()
  await expect(page.locator('#atlas-mechanics')).toHaveAttribute('data-revealed', 'true')
  await expect(page.getByTestId('home-modes-rail')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Jogar agora' })).toHaveCount(3)

  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, a[href]')].every((target) => {
    if (target.offsetParent === null) return true
    const rect = target.getBoundingClientRect()
    return rect.width >= 44 && rect.height >= 44
  }))).toBe(true)

  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await expect(page).toHaveURL(/\?screen=modes$/)
  await expect(page.getByRole('heading', { name: 'Clássico' })).toBeVisible()
  await expect(page.getByTestId('mode-compass')).toBeVisible()
  await expect(page.getByRole('button', { name: /^Clássico/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: /^Desafio/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Competição/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Personalizado/ })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Jogar Clássico' })).toBeVisible()
  await page.getByRole('button', { name: /^Desafio/ }).click()
  await expect(page).toHaveURL(/\?screen=modes$/)
  await expect(page.getByRole('button', { name: /^Desafio/ })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('heading', { name: 'Desafio' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Jogar Desafio' })).toBeVisible()
})
