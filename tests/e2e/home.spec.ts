import { expect, test } from '@playwright/test'

test('keeps the photographic Home functional and responsive', async ({ page }, testInfo) => {
  await page.goto('/?screen=home')

  await expect(page.getByRole('heading', { name: 'Reconhece Minas só de olhar?' })).toBeVisible()
  const previewNavigation = page.getByRole('navigation', { name: 'Navegação principal' })
  if (testInfo.project.name === 'tablet' || testInfo.project.name === 'mobile') await expect(previewNavigation).toHaveCount(0)
  else await expect(previewNavigation).toBeVisible()
  await expect(page.locator('svg')).toHaveCount(0)
  const contentImages = page.locator('img:not([src^="/brand/"])')
  await expect(contentImages).toHaveCount(8)
  await expect(contentImages.first()).toHaveAttribute('loading', 'eager')
  await expect(contentImages.first()).toHaveAttribute('fetchpriority', 'high')
  for (let index = 1; index < 8; index += 1) await expect(contentImages.nth(index)).toHaveAttribute('loading', 'lazy')
  for (let index = 0; index < 8; index += 1) {
    await contentImages.nth(index).scrollIntoViewIfNeeded()
    await expect.poll(() => contentImages.nth(index).evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)
  }

  await page.getByRole('button', { name: 'Mostrar pista 2' }).click()
  await expect(page.getByTestId('atlas-clue-viewer')).toContainText('Pista 2 de 2')
  await expect(page.getByTestId('atlas-contact-sheet')).not.toContainText(/Poços de Caldas|Varginha|Itajubá|Lavras|Caxambu|Passa Quatro/)

  await expect(page.getByTestId('atlas-step-explorer')).toContainText('No Clássico, alterne entre dois pontos de vista')
  await expect(page.getByTestId('atlas-step-explorer').locator('article')).toHaveCount(4)

  await page.getByRole('link', { name: 'Experimentar uma rodada' }).click()
  await page.getByRole('button', { name: /Poços de Caldas/ }).click()
  await expect(page.getByText('Certo: esta pista mostra Poços de Caldas.')).toBeVisible()
  const demoCuriosity = 'Poços tem cara de estância clássica: jardins, teleférico, Palace Casino e águas termais no mesmo passeio.'
  if (testInfo.project.name === 'tablet' || testInfo.project.name === 'mobile') {
    await expect(page.getByText(demoCuriosity)).toBeVisible()
  } else {
    await expect(page.getByTestId('home-demo-photo-note')).toBeVisible()
    await expect(page.getByTestId('home-demo-photo-note').locator('[data-note]')).toHaveAttribute('data-note', demoCuriosity)
  }

  const challengePreview = page.getByRole('button', { name: 'Ver modo Desafio' })
  await challengePreview.click()
  await expect(challengePreview).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('atlas-mode-stops')).toContainText('Selecionado para comparar')

  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, a[href]')].every((target) => {
    if (target.offsetParent === null) return true
    const rect = target.getBoundingClientRect()
    return rect.width >= 44 && rect.height >= 44
  }))).toBe(true)

  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await expect(page).toHaveURL(/\?screen=modes$/)
  await expect(page.getByRole('heading', { name: 'Escolha seu ritmo.' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Clássico' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Desafio' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(1)
})
