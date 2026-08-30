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

    const manifesto = page.getByTestId('home-manifesto')
    const routes = page.getByTestId('home-route-gallery')
    const routeStory = page.getByTestId('home-route-gallery-story')
    const gallery = routes.getByRole('list', { name: 'Rotas temáticas em fotografias' })
    await expect(routes).toBeVisible()
    await expect.poll(() => gallery.locator('picture').count()).toBeLessThanOrEqual(2)
    await expect(gallery.locator('picture')).not.toHaveCount(0)
    await expect(routes.getByTestId('home-route-gallery-furnas').locator('picture')).toHaveCount(0)
    await expect.poll(() => gallery.evaluate((rail) => rail.scrollWidth > rail.clientWidth)).toBe(true)
    await expect.poll(() => routeStory.evaluate((story) => story.scrollWidth <= story.clientWidth + 1)).toBe(true)
    await expect(manifesto).toBeVisible()
    await expect(manifesto.getByRole('heading', { name: 'Toda cidade deixa pistas.' })).toBeVisible()
    await expect(manifesto.locator('picture')).toHaveCount(1)
    await expect.poll(() => manifesto.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true)
    await expect(page.getByTestId('home-mechanics-rail')).toHaveCount(0)
    await expect(page.getByTestId('home-modes-rail')).toHaveCount(0)
  }

  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?screen=home')
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(3_800)
})

test('keeps the active route name visible when the Cinco caminhos section enters the viewport', async ({ page }) => {
  for (const viewport of [{ width: 360, height: 740 }, { width: 873, height: 536 }]) {
    await page.setViewportSize(viewport)
    await page.goto('/?screen=home#atlas-rotas')
    await page.evaluate(() => {
      const section = document.querySelector<HTMLElement>('[data-testid="home-route-gallery"]')
      const header = document.querySelector<HTMLElement>('header')
      document.documentElement.style.scrollBehavior = 'auto'
      if (section) {
        section.scrollIntoView({ block: 'start' })
        window.scrollBy(0, -(header?.offsetHeight ?? 0))
      }
    })

    await expect.poll(() => page.getByTestId('home-route-gallery-aguas').evaluate((card) => {
      const routeName = card.querySelector('strong')
      return Boolean(routeName && routeName.getBoundingClientRect().bottom <= window.innerHeight - 8)
    })).toBe(true)
  }
})

test('keeps low screens usable and gives the mobile Quiz a sticky, large-photo flow', async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 })
  await page.goto('/?screen=modes')
  await expect(page.getByRole('button', { name: 'Jogar Clássico' })).toBeVisible()
  await page.getByRole('button', { name: 'Jogar Clássico' }).scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: 'Jogar Clássico' }).click()
  await expect(page.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()

  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?screen=quiz')
  await expectNoDocumentOverflow(page)
  await expect(page.getByTestId('quiz-shortcut-legend')).toBeHidden()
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

test('keeps the Carimbo Result compact and horizontally contained on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?screen=result&preview=board')
  await expectNoDocumentOverflow(page)
  await expect(page.getByTestId('result-route')).toBeVisible()
  await expect(page.getByTestId('result-ranking')).toBeVisible()
  await expect(page.getByTestId('result-ranking')).toContainText(
    /Tentativa atual|Registrando tentativa local|Prévia visual/,
  )
  await expect(page.getByTestId('result-score')).toHaveText('600')
  const resultOrder = await Promise.all([
    page.getByRole('heading', { level: 1 }),
    page.getByTestId('result-seal'),
    page.getByTestId('result-actions'),
    page.getByTestId('result-route'),
    page.getByTestId('result-ranking'),
  ].map((locator) => locator.evaluate((element) => element.getBoundingClientRect().top)))
  expect(resultOrder).toEqual([...resultOrder].sort((left, right) => left - right))
  await expect.poll(() => page.getByTestId('result-route').evaluate((route) => {
    const cards = [...route.querySelectorAll('li')]
    if (cards.length < 3) return false
    return Math.abs(cards[0]!.getBoundingClientRect().top - cards[1]!.getBoundingClientRect().top) <= 1
      && cards[2]!.getBoundingClientRect().top > cards[0]!.getBoundingClientRect().top
  })).toBe(true)
  const notebookTrigger = page.getByTestId('result-route')
    .getByRole('button', { name: /Abrir caderno de/i })
    .first()
  await notebookTrigger.click()
  await expect(page.getByTestId('city-notebook')).toBeVisible()
  await expect(page.getByTestId('city-notebook').getByText('Caderno da cidade')).toBeVisible()
  await page.getByTestId('city-notebook-close').click()
  await expect(notebookTrigger).toBeFocused()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThan(2_400)
})

test('keeps the Collection Album grid contained and survives 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?screen=collection')
  await expectNoDocumentOverflow(page)
  await expect(page.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
  const passportTools = page.getByTestId('collection-passport-tools')
  await expect(passportTools).toHaveCSS('position', 'sticky')
  await expect(passportTools).toContainText('0/50')
  await expect(page.locator('[data-fetimon-card]')).toHaveCount(3)
  await expect(page.locator('[data-city-card]')).toHaveCount(50)
  await expect(page.getByRole('tab')).toHaveCount(0)
  const passport = page.getByTestId('collection-passport-rail')
  const emptyCta = page.getByTestId('collection-empty-cta')
  await expect.poll(async () => {
    const [ctaTop, passportTop] = await Promise.all([
      emptyCta.evaluate((element) => element.getBoundingClientRect().top),
      passport.evaluate((element) => element.getBoundingClientRect().top),
    ])
    return ctaTop < passportTop
  }).toBe(true)
  await expect.poll(() => passport.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(true)
  await expect.poll(() => passport.locator('[data-city-card]').evaluateAll((cards) => {
    const first = cards[0]?.getBoundingClientRect()
    const second = cards[1]?.getBoundingClientRect()
    const third = cards[2]?.getBoundingClientRect()
    return Boolean(first && second && third
      && Math.abs(first.top - second.top) <= 1
      && third.top > first.top)
  })).toBe(true)
  await expect.poll(() => page.locator('[data-city-card] > button').evaluateAll((buttons) => buttons.every((button) => {
    const bounds = button.getBoundingClientRect()
    return bounds.width >= 44 && bounds.height >= 44
  }))).toBe(true)

  await page.locator('[data-fetimon-card]').first().scrollIntoViewIfNeeded()
  await expect.poll(async () => (await page.locator('[data-fetimon-card]').first().boundingBox())?.height ?? 999).toBeLessThan(300)

  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  await page.getByRole('button', { name: 'Jogar para descobrir' }).scrollIntoViewIfNeeded()
  await expect(page.getByRole('button', { name: 'Jogar para descobrir' })).toBeVisible()
  await expectNoDocumentOverflow(page)
})

test('keeps the Credits source browser searchable and contained on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await page.goto('/?screen=credits')
  await page.getByText('Ver os 100 registros individuais').click()
  await page.getByRole('searchbox', { name: 'Buscar cidade ou autor' }).fill('Lavras')

  await expect(page.getByRole('status')).toHaveText('2 de 100 registros')
  await expect(page.locator('[data-source-record]')).toHaveCount(2)
  await expect(page.getByRole('link', { name: /^Abrir fonte de / })).toHaveCount(2)
  await expectNoDocumentOverflow(page)
})

async function expectNoDocumentOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
}
