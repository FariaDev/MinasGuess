import { expect, test } from '@playwright/test'

test('keeps the photographic Home functional and responsive', async ({ page }, testInfo) => {
  await page.goto('/?screen=home')

  await expect(page.getByRole('heading', { name: 'Reconhece Minas só de olhar?' })).toBeVisible()
  const previewNavigation = page.getByRole('navigation', { name: 'Navegação principal' })
  if (testInfo.project.name === 'tablet' || testInfo.project.name === 'mobile') await expect(previewNavigation).toHaveCount(0)
  else await expect(previewNavigation).toBeVisible()
  await expect(page.locator('svg')).toHaveCount(0)
  const contentImages = page.locator('img:not([src^="/brand/"])')
  await expect(contentImages).toHaveCount(1)
  await expect(contentImages.first()).toHaveAttribute('loading', 'eager')
  await expect(contentImages.first()).toHaveAttribute('fetchpriority', 'high')
  await contentImages.first().scrollIntoViewIfNeeded()
  await expect.poll(() => contentImages.first().evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)

  await page.getByRole('button', { name: 'Mostrar pista 2' }).click()
  await expect(page.getByTestId('atlas-clue-viewer')).toContainText('Pista 2 de 2')
  await expect(page.getByTestId('home-cities-rail')).toHaveCount(0)
  await expect(page.getByTestId('home-demo-photo-note')).toHaveCount(0)

  await expect(page.getByTestId('home-mechanics-rail')).toContainText('dicas entram se o modo permitir')
  await expect(page.getByTestId('home-mechanics-rail').locator('li')).toHaveCount(4)
  await expect(page.getByRole('link', { name: 'Escolha um modo abaixo' })).toHaveAttribute('href', '#atlas-modos')

  const modesRail = page.getByTestId('home-modes-rail')
  await expect(modesRail).toContainText('Com fotos e dicas')
  await expect(modesRail).toContainText('Uma foto, sem dicas')
  await expect(modesRail).toContainText('Um contra o outro')
  await expect(modesRail).toContainText('Você monta as regras')
  await expect(modesRail.getByRole('button', { name: 'Jogar Clássico' })).toBeVisible()
  await expect(modesRail.getByRole('button', { name: 'Jogar Desafio' })).toBeVisible()
  await expect(modesRail.getByRole('button', { name: 'Montar disputa' })).toBeVisible()
  await expect(modesRail.getByRole('button', { name: 'Montar partida' })).toBeVisible()
  await expect(modesRail).not.toContainText('Exemplo de rodada')
  await expect(modesRail).not.toContainText('Olhe com calma.')

  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, a[href]')].every((target) => {
    if (target.offsetParent === null) return true
    const rect = target.getBoundingClientRect()
    return rect.width >= 44 && rect.height >= 44
  }))).toBe(true)

  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await expect(page).toHaveURL(/\?screen=modes$/)
  await expect(page.getByRole('heading', { name: 'Escolha o modo' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Clássico' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Desafio' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Competição' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Personalizado' })).toBeVisible()
  await expect(page.locator('[data-mode="custom"]')).toBeVisible()
})
