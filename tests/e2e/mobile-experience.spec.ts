import { expect, test, type Page } from '@playwright/test'

const PHONE_VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 393, height: 851 },
  { width: 375, height: 667 },
] as const

test.beforeEach(({ page }, testInfo) => {
  void page
  test.skip(testInfo.project.name !== 'mobile', 'Mobile experience contracts run once in the mobile project')
})

test('keeps Home compact, ordered, and horizontally contained across phone viewports', async ({ page }) => {
  for (const viewport of PHONE_VIEWPORTS) {
    await page.setViewportSize(viewport)
    await page.goto('/?screen=home')

    await expectNoDocumentOverflow(page)
    const primary = page.getByRole('button', { name: 'Jogar agora' }).first()
    const photo = page.getByTestId('atlas-clue-viewer')
    const orderedTops = await Promise.all([primary, photo].map((locator) => locator.evaluate((element) => element.getBoundingClientRect().top)))
    expect(orderedTops[0]).toBeLessThan(orderedTops[1]!)

    // Mechanics is a vertical timeline (process); only modes stay a horizontal decision rail.
    await expect(page.getByTestId('home-mechanics-rail')).toBeVisible()
    await expect(page.getByTestId('home-mechanics-rail').locator('li')).toHaveCount(4)
    await expect.poll(() => page.getByTestId('home-mechanics-rail').evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true)

    const modesRail = page.getByTestId('home-modes-rail')
    await expect(modesRail).toBeVisible()
    await expect.poll(() => modesRail.evaluate((element) => ({
      scrollable: element.scrollWidth > element.clientWidth,
      snap: getComputedStyle(element).scrollSnapType,
    }))).toMatchObject({ scrollable: true, snap: 'inline mandatory' })

    const firstModeCard = modesRail.locator('article').first()
    const firstModeMarker = firstModeCard.locator('span').first()
    await expect.poll(async () => {
      const [railBox, markerBox] = await Promise.all([modesRail.boundingBox(), firstModeMarker.boundingBox()])
      return Boolean(railBox && markerBox && markerBox.y >= railBox.y && markerBox.y + markerBox.height <= railBox.y + railBox.height)
    }).toBe(true)
    await expect(firstModeCard).toContainText('Com fotos e dicas')
  }

  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?screen=home')
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(3_800)
})

test('keeps low screens usable and gives the mobile Quiz a sticky, large-photo flow', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 })
  await page.goto('/?screen=modes')
  await expect(page.getByRole('button', { name: 'Clássico' })).toBeVisible()
  await page.getByRole('button', { name: 'Clássico' }).scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: 'Clássico' }).click()
  await expect(page.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()

  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?screen=quiz')
  await expectNoDocumentOverflow(page)
  await expect.poll(() => page.getByTestId('clue-visual').evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(280)
  await expect(page.getByTestId('quiz-header')).toHaveCSS('position', 'sticky')
  await page.getByTestId('quiz-decision-card').scrollIntoViewIfNeeded()
  const options = page.locator('[data-testid^="answer-option-"]')
  await expect(options).toHaveCount(4)
  for (const option of await options.all()) {
    await expect.poll(async () => (await option.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(44)
  }

  await options.first().click()
  await expect(page.getByTestId('quiz-feedback')).toBeVisible()
  await expect(page.getByTestId('quiz-continuation')).toBeVisible()
  await expect.poll(() => page.getByTestId('quiz-continuation').evaluate((element) => {
    const rect = element.getBoundingClientRect()
    return rect.top < window.innerHeight && rect.bottom > 0
  })).toBe(true)
})

test('collapses Result details only on mobile and keeps the initial result below 1200px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?screen=result')
  await expectNoDocumentOverflow(page)
  await expect(page.getByTestId('result-history-toggle')).toHaveAttribute('aria-expanded', 'false')
  await expect(page.getByTestId('result-ranking-toggle')).toHaveAttribute('aria-expanded', 'false')
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(1_200)
  await expect.poll(() => page.evaluate(() => {
    const collectionButton = document.querySelector<HTMLElement>('button[class*="collectionButton"]')
    const history = document.querySelector<HTMLElement>('[data-testid="result-history"]')
    if (!collectionButton || !history) return false
    return collectionButton.getBoundingClientRect().bottom <= history.getBoundingClientRect().top
  })).toBe(true)

  await page.getByTestId('result-history-toggle').click()
  await expect(page.getByTestId('result-history-toggle')).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByTestId('result-route')).toBeVisible()
  await page.getByTestId('result-ranking-toggle').click()
  await expect(page.getByTestId('result-ranking-toggle')).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByTestId('result-ranking')).toContainText(
    /Tentativa atual|Registrando tentativa local|Prévia visual/,
  )
})

test('keeps all Collection items in two native rails and survives 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?screen=collection')
  await expectNoDocumentOverflow(page)
  await expect(page.locator('[data-fetimon-card]')).toHaveCount(3)
  await expect(page.locator('[data-city-card]')).toHaveCount(37)
  await expect(page.getByRole('tab')).toHaveCount(0)
  // Rails keep the page compact; headroom for secrets/achievements rails + stamp names.
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(2_600)

  for (const testId of ['collection-fetimon-rail', 'collection-passport-rail']) {
    const rail = page.getByTestId(testId)
    await expect.poll(() => rail.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true)
  }
  await expect.poll(() => page.locator('[data-city-card]').evaluateAll((cards) => cards.every((card) => {
    const button = card.querySelector('button')
    const [number, , name, helper] = [...(button?.children ?? [])] as HTMLElement[]
    if (!number || !name || !helper) return false
    const numberRect = number.getBoundingClientRect()
    const nameRect = name.getBoundingClientRect()
    const helperRect = helper.getBoundingClientRect()
    return numberRect.bottom <= nameRect.top && nameRect.bottom <= helperRect.top
  }))).toBe(true)

  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await page.getByRole('button', { name: 'Jogar para descobrir' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: 'Jogar para descobrir' })).toBeVisible()
})

async function expectNoDocumentOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
}
