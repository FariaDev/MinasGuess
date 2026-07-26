import { expect, test, type Page } from '@playwright/test'

for (const targetProject of ['desktop-low', 'mobile'] as const) {
  test(`finds Lobino in the enlarged Varginha clue and keeps the Collection on ${targetProject}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== targetProject, `Collection flow runs only on ${targetProject}`)
    await useVarginhaSeed(page)
    await startClassic(page)

    await page.getByTestId('clue-nav-next').click()
    const inlinePhoto = page.getByTestId('clue-visual').locator('picture > img')
    await expect(inlinePhoto).toBeVisible()
    await expect.poll(() => inlinePhoto.evaluate((image) => {
      const bounds = image.getBoundingClientRect()
      return image.naturalWidth > 0 && bounds.width > 0 && bounds.height > 0
    })).toBe(true)
    const inlineSpot = page.getByRole('button', { name: 'Fetimon escondido: Lobino' })
    await expect(inlineSpot).toBeVisible()
    await expect.poll(async () => {
      const box = await inlineSpot.boundingBox()
      return Boolean(box && box.width >= 44 && box.height >= 44)
    }).toBe(true)

    await page.getByTestId('quiz-expand-image').click()
    const viewer = page.getByTestId('image-viewer')
    const enlargedPhoto = viewer.getByTestId('image-viewer-viewport').locator(':scope > div > img')
    await expect(enlargedPhoto).toBeVisible()
    await expect.poll(() => enlargedPhoto.evaluate((image) => image.naturalWidth > 0)).toBe(true)
    await viewer.getByRole('button', { name: 'Aumentar zoom' }).click()
    await expect(viewer.getByTestId('image-viewer-viewport')).toHaveAttribute('data-zoomed', 'true')
    const enlargedSpot = viewer.getByRole('button', { name: 'Fetimon escondido: Lobino' })
    await expect(enlargedSpot).toBeVisible()
    await enlargedSpot.click()

    const notice = page.getByTestId('collection-notice')
    await expect(notice).toContainText('Lobino encontrado!')
    await expect(notice).toContainText('1/3 encontrados')
    await expect(enlargedSpot).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => window.localStorage.getItem('minasguess_fetimon_collection_v1'))).toContain('lobino')

    await viewer.getByRole('button', { name: 'Fechar imagem em tela cheia' }).click()
    await expect(inlineSpot).toHaveCount(0)
    await page.getByRole('button', { name: 'Ir para Home do MinasGuess' }).click()
    await page.getByRole('button', { name: 'Coleção' }).first().click()

    await expect(page.getByRole('heading', { name: 'Sua coleção.' })).toBeVisible()
    await expect(page.locator('[data-fetimon-card="lobino"]')).toHaveAttribute('data-found', 'true')
    await expect(page.locator('[data-fetimon-card="tourelo"]')).toHaveAttribute('data-found', 'false')
    await expect(page.locator('[data-fetimon-card="capirina"]')).toHaveAttribute('data-found', 'false')

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Sua coleção.' })).toBeVisible()
    await expect(page.locator('[data-fetimon-card="lobino"]')).toHaveAttribute('data-found', 'true')
    await page.getByRole('button').filter({ hasText: /^Voltar$/ }).click()
    await startClassic(page)
    await page.getByTestId('clue-nav-next').click()
    await expect(page.getByRole('button', { name: 'Fetimon escondido: Lobino' })).toHaveCount(0)
  })
}

test('supports keyboard discovery, moves focus safely, and excludes Fetimons from Challenge', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Keyboard discovery runs once on desktop-low')
  await useVarginhaSeed(page)
  await startClassic(page)
  await page.getByTestId('clue-nav-next').click()

  const spot = page.getByRole('button', { name: 'Fetimon escondido: Lobino' })
  await spot.focus()
  await page.keyboard.press('Enter')
  await expect(spot).toHaveCount(0)
  await expect(page.getByTestId('quiz-expand-image')).toBeFocused()

  await page.getByRole('button', { name: 'Ir para Home do MinasGuess' }).click()
  await page.evaluate(() => window.localStorage.removeItem('minasguess_fetimon_collection_v1'))
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('button', { name: 'Desafio' }).click()
  await page.getByRole('button', { name: 'Começar Desafio' }).click()
  await expect(page.getByRole('button', { name: /Fetimon escondido/i })).toHaveCount(0)
})

test('returns from the Collection to its real origin screen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Origin routing runs once on desktop-low')

  await page.goto('/?screen=collection')
  await page.getByRole('button').filter({ hasText: /^Voltar$/ }).click()
  await expect(page.getByRole('heading', { name: /reconhece Minas só de olhar/i })).toBeVisible()
  await expect(page).toHaveURL(/\?screen=home$/)

  await page.goto('/?screen=result')
  await page.getByRole('button', { name: 'Ver coleção' }).click()
  await expect(page.getByRole('heading', { name: 'Sua coleção.' })).toBeVisible()
  await page.getByRole('button').filter({ hasText: /^Voltar$/ }).click()
  await expect(page.getByRole('heading', { name: /Partida concluída|Tempo encerrado/ })).toBeVisible()
  await expect(page).toHaveURL(/\?screen=result$/)
})

async function useVarginhaSeed(page: Page) {
  await page.addInitScript(() => { Math.random = () => 0 })
  await page.goto('/')
  await page.evaluate(() => {
    window.localStorage.removeItem('minasguess_fetimon_collection_v1')
    window.localStorage.removeItem('minasguess_travel_progress_v1')
  })
}

async function startClassic(page: Page) {
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('button', { name: 'Clássico' }).click()
  await page.getByRole('button', { name: 'Começar Clássico' }).click()
  await expect(page.getByTestId('quiz-screen')).toBeVisible()
}
