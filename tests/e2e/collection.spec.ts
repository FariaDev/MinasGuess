import { expect, test, type Page } from '@playwright/test'

for (const targetProject of ['desktop-low', 'mobile'] as const) {
  test(`finds a Fetimon in the enlarged Classic clue and keeps the Collection on ${targetProject}`, async ({ page }, testInfo) => {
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
    const inlineSpot = page.getByRole('button', { name: /Fetimon escondido/i })
    await expect(inlineSpot).toBeVisible()
    const fetimonId = await inlineSpot.getAttribute('data-fetimon-id')
    expect(fetimonId).toMatch(/^(lobino|tourelo|capirina)$/)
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
    const enlargedSpot = viewer.getByRole('button', { name: /Fetimon escondido/i })
    await expect(enlargedSpot).toBeVisible()
    await expect(enlargedSpot).toHaveAttribute('data-fetimon-id', fetimonId!)
    await enlargedSpot.click()

    const receipt = viewer.getByTestId('fetimon-discovery-receipt')
    await expect(receipt).toContainText('Novo na coleção')
    await expect(receipt).toContainText('1/3')
    const receiptGeometry = await receipt.evaluate((element) => {
      const receiptBounds = element.getBoundingClientRect()
      const viewportBounds = element.parentElement!.getBoundingClientRect()
      return {
        left: receiptBounds.left - viewportBounds.left,
        top: receiptBounds.top - viewportBounds.top,
        right: viewportBounds.right - receiptBounds.right,
        bottom: viewportBounds.bottom - receiptBounds.bottom,
      }
    })
    expect(receiptGeometry.left).toBeGreaterThanOrEqual(0)
    expect(receiptGeometry.top).toBeGreaterThanOrEqual(0)
    expect(receiptGeometry.right).toBeGreaterThanOrEqual(0)
    expect(receiptGeometry.bottom).toBeGreaterThanOrEqual(0)
    await expect(enlargedSpot).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => window.localStorage.getItem('minasguess_fetimon_collection_v1'))).toContain(fetimonId!)

    await viewer.getByRole('button', { name: 'Fechar imagem em tela cheia' }).click()
    await expect(receipt).toHaveCount(0)
    await expect(inlineSpot).toHaveCount(0)
    await page.getByRole('button', { name: 'Ir para Home do MinasGuess' }).click()
    await page.getByRole('button', { name: 'Coleção' }).first().click()

    await expect(page.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
    await expect(page.locator(`[data-fetimon-card="${fetimonId}"]`)).toHaveAttribute('data-found', 'true')
    const lockedCount = await page.locator('[data-fetimon-card][data-found="false"]').count()
    expect(lockedCount).toBe(2)

    await page.reload()
    await expect(page.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
    await expect(page.locator(`[data-fetimon-card="${fetimonId}"]`)).toHaveAttribute('data-found', 'true')
    await page.getByRole('button').filter({ hasText: /^Voltar$/ }).click()
    await startClassic(page)
    await page.getByTestId('clue-nav-next').click()
    // Already in the collection: Fetimons still reappear on later Classic clues.
    await expect(page.getByRole('button', { name: /Fetimon escondido/i })).toBeVisible()
  })
}

test('supports keyboard discovery, moves focus safely, and excludes Fetimons from Challenge', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Keyboard discovery runs once on desktop-low')
  await useVarginhaSeed(page)
  await startClassic(page)
  await page.getByTestId('clue-nav-next').click()

  const spot = page.getByRole('button', { name: /Fetimon escondido/i })
  await spot.focus()
  await page.keyboard.press('Enter')
  await expect(spot).toHaveCount(0)
  await expect(page.getByTestId('quiz-expand-image')).toBeFocused()

  await page.getByRole('button', { name: 'Ir para Home do MinasGuess' }).click()
  await page.evaluate(() => window.localStorage.removeItem('minasguess_fetimon_collection_v1'))
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('tab', { name: 'Desafio' }).click()
  await page.getByRole('button', { name: 'Jogar Desafio' }).click()
  await expect(page.getByRole('button', { name: /Fetimon escondido/i })).toHaveCount(0)
})

test('returns from the Collection to its real origin screen', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Origin routing runs once on desktop-low')

  await page.goto('/?screen=collection')
  await page.getByRole('button').filter({ hasText: /^Voltar$/ }).click()
  await expect(page.getByRole('heading', { name: /reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()
  await expect(page).toHaveURL(/\?screen=home$/)

  await page.goto('/?screen=result&preview=board')
  await page.getByRole('button', { name: 'Ver coleção' }).click()
  await expect(page.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
  await page.getByRole('button').filter({ hasText: /^Voltar$/ }).click()
  await expect(page.getByRole('heading', { name: /Queijim Supremo|Lenda do Sul de Minas|Conhecedor das Praças|Mineiro em Treinamento|Turista Perdido|Tempo esgotado no caminho/i })).toBeVisible()
  await expect(page).toHaveURL(/\?screen=result&preview=board$/)
})

test('opens a discovered City Notebook by pointer and keyboard with nested photo focus restoration', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'City Notebook interaction runs once on desktop-low')
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => {
        const file = data.files?.[0]
        ;(window as Window & { __cityShareFile?: { name: string; size: number; type: string } }).__cityShareFile = file
          ? { name: file.name, size: file.size, type: file.type }
          : undefined
      },
    })
  })
  await seedDiscoveredVarginha(page)

  const trigger = page.getByRole('button', { name: 'Abrir caderno de Varginha' })
  await trigger.click()
  const notebook = page.getByTestId('city-notebook')
  await expect(notebook).toBeVisible()
  await expect(notebook.getByText('Caderno da cidade')).toBeVisible()
  await expect(notebook).toContainText('Varginha vai além do ET')
  const notebookBounds = await notebook.boundingBox()
  expect(notebookBounds).not.toBeNull()
  expect(notebookBounds!.x).toBeGreaterThanOrEqual(32)
  expect(1280 - notebookBounds!.x - notebookBounds!.width).toBeGreaterThanOrEqual(32)
  await expect(page.getByTestId('city-notebook-photo-1')).toBeVisible()
  await expect(page.getByTestId('city-notebook-photo-2')).toBeVisible()
  await expect(notebook.getByRole('heading', { name: /^File:/i })).toHaveCount(0)
  await notebook.getByText('Fontes').click()
  await expect(notebook.getByText('Autor')).toHaveCount(2)
  await expect(notebook.getByRole('link', { name: /^Abrir fonte de Varginha:/ })).toHaveCount(2)
  await expect(page.getByTestId('city-notebook-share')).toBeVisible()
  await page.getByTestId('city-notebook-share').click()
  await expect(page.getByTestId('city-notebook-share-status')).toHaveText('Carimbo compartilhado.')
  expect(await page.evaluate(() => (window as Window & { __cityShareFile?: { name: string; size: number; type: string } }).__cityShareFile)).toMatchObject({
    name: 'minasguess-carimbo.png',
    type: 'image/png',
  })
  expect(await page.evaluate(() => (window as Window & { __cityShareFile?: { size: number } }).__cityShareFile?.size ?? 0)).toBeGreaterThan(32)

  const expand = notebook.getByRole('button', { name: 'Ampliar fotografia' }).first()
  await expand.click()
  await expect(page.getByTestId('image-viewer')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('image-viewer')).toHaveCount(0)
  await expect(notebook).toBeVisible()
  await expect(expand).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(notebook).toHaveCount(0)
  await expect(trigger).toBeFocused()

  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('city-notebook')).toBeVisible()
  await page.getByTestId('city-notebook-close').click()
  await expect(trigger).toBeFocused()

  const passportIndex = page.getByTestId('collection-passport-rail')
  await expect(passportIndex.locator('button')).toHaveCount(50)
  await expect(passportIndex.locator('[data-found="false"]')).toHaveCount(49)
  await expect(page.getByTestId('city-notebook')).toHaveCount(0)
  await expect(page.locator('[data-city-card]')).toHaveCount(50)
  await expect(page.locator('[data-city-card="varginha"]')).toHaveAttribute('data-found', 'true')
  const locked = page.getByRole('button', { name: /não descoberta, caderno bloqueado/i }).first()
  await locked.click({ force: true })
  await expect(page.getByTestId('city-notebook')).toHaveCount(0)
})

test('keeps the City Notebook within narrow, landscape, and 200% text viewports', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Responsive notebook matrix runs once on desktop-low')
  await seedDiscoveredVarginha(page)

  for (const viewport of [{ width: 360, height: 740 }, { width: 740, height: 360 }]) {
    await page.setViewportSize(viewport)
    await page.getByRole('button', { name: 'Abrir caderno de Varginha' }).click()
    await expect(page.getByTestId('city-notebook')).toBeVisible()
    expect(await documentHasHorizontalOverflow(page)).toBe(false)
    await page.getByTestId('city-notebook-close').click()
  }

  await page.setViewportSize({ width: 393, height: 851 })
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await page.getByRole('button', { name: 'Abrir caderno de Varginha' }).click()
  await expect(page.getByText('Varginha vai além do ET')).toBeVisible()
  expect(await documentHasHorizontalOverflow(page)).toBe(false)
})

async function useVarginhaSeed(page: Page) {
  await page.addInitScript(() => {
    Math.random = () => 0
    // Force every Classic clue to host a Fetimon so e2e does not depend on the ~22% roll.
    ;(window as Window & { __MINASGUESS_FETIMON_SPAWN_PERCENT__?: number }).__MINASGUESS_FETIMON_SPAWN_PERCENT__ = 100
  })
  await page.goto('/')
  await page.evaluate(() => {
    window.localStorage.removeItem('minasguess_fetimon_collection_v1')
    window.localStorage.removeItem('minasguess_travel_progress_v1')
  })
}

async function startClassic(page: Page) {
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('button', { name: 'Jogar Clássico' }).click()
  await expect(page.getByTestId('quiz-screen')).toBeVisible()
}

async function seedDiscoveredVarginha(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem('minasguess_travel_progress_v1', JSON.stringify({
      version: 1,
      partidasJogadas: 1,
      discoveredCities: { varginha: 'Varginha' },
      processedResultIds: ['e2e-result'],
    }))
  })
  await page.goto('/?screen=collection')
}

async function documentHasHorizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1)
}
