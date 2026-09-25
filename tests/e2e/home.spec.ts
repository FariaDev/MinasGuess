import { expect, test } from '@playwright/test'

test('auto-advances the Home photo stack with the existing transition and keeps manual control', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'The autoplay timing check runs once on desktop')
  await page.goto('/?screen=home')

  const viewer = page.getByTestId('atlas-clue-viewer')
  await expect(viewer).toHaveAttribute('data-auto-rotation', 'running')
  await expect(viewer).toHaveAttribute('data-auto-rotation-delay', '4000')
  await expect.poll(() => viewer.locator('figure[data-active="true"] figcaption').textContent(), { timeout: 5_500 }).toContain('Pista 2 de 4')
  await expect.poll(() => viewer.locator('figure[data-active="true"]').evaluate((card) => getComputedStyle(card).transitionDuration)).toContain('0.52s')

  await page.getByRole('button', { name: 'Mostrar próxima pista 3 de 4' }).click()
  await expect(viewer).toContainText('Pista 3 de 4')
})

test('shows a ghost touch on every Home visit until manual interaction', async ({ page }, testInfo) => {
  test.skip(!['desktop', 'mobile'].includes(testInfo.project.name), 'The touch cue is inspected at its desktop and mobile sizes')
  await page.goto('/?screen=home')

  const interactionCue = page.getByTestId('home-photo-interaction-cue')
  await expect(interactionCue).toHaveCount(1)
  await expect(interactionCue).toHaveText('')
  const presentation = await interactionCue.evaluate((cue) => {
    const cueStyle = getComputedStyle(cue)
    const rippleStyle = getComputedStyle(cue, '::after')
    const cueBounds = cue.getBoundingClientRect()
    const photoBounds = cue.parentElement!.getBoundingClientRect()
    return {
      animationName: cueStyle.animationName,
      bottomInset: Number.parseFloat(cueStyle.bottom),
      height: Number.parseFloat(cueStyle.height),
      pointerEvents: cueStyle.pointerEvents,
      renderedBottomInset: photoBounds.bottom - cueBounds.bottom,
      renderedRightInset: photoBounds.right - cueBounds.right,
      rightInset: Number.parseFloat(cueStyle.right),
      rippleAnimationName: rippleStyle.animationName,
      width: Number.parseFloat(cueStyle.width),
    }
  })
  const expectedSize = testInfo.project.name === 'mobile' ? 50 : 58
  const expectedInset = testInfo.project.name === 'mobile' ? 24 : 32
  expect(presentation.animationName).toContain('home-photo-touch-cue')
  expect(presentation.rippleAnimationName).toContain('home-photo-touch-ripple')
  expect(presentation.pointerEvents).toBe('none')
  expect(presentation.width).toBeCloseTo(expectedSize, 0)
  expect(presentation.height).toBeCloseTo(expectedSize, 0)
  expect(presentation.rightInset).toBeCloseTo(expectedInset, 0)
  expect(presentation.bottomInset).toBeCloseTo(expectedInset, 0)
  expect(presentation.renderedRightInset).toBeGreaterThanOrEqual(expectedInset)
  expect(presentation.renderedBottomInset).toBeGreaterThanOrEqual(expectedInset)

  await page.getByTestId('atlas-clue-viewer').locator('figure[data-active="true"] button').click()
  await expect(interactionCue).toHaveCount(0)

  await page.reload()
  await expect(interactionCue).toHaveCount(1)
})

test('keeps the photographic Home functional and responsive', async ({ page }, testInfo) => {
  await page.goto('/?screen=home')

  await expect(page.getByRole('heading', { name: 'Reconheça a cidade. Encontre o próximo lugar.' })).toBeVisible()
  const previewNavigation = page.getByRole('navigation', { name: 'Navegação principal' })
  const navToggle = page.getByTestId('home-nav-toggle')
  if (testInfo.project.name === 'tablet' || testInfo.project.name === 'mobile') {
    // The central links stay reachable on small screens: they move behind one Menu button.
    await expect(previewNavigation).toBeHidden()
    await expect(navToggle).toBeVisible()
    await expect(navToggle).toHaveAttribute('aria-expanded', 'false')
    await navToggle.click()
    await expect(navToggle).toHaveAttribute('aria-expanded', 'true')
    await expect(previewNavigation).toBeVisible()
    await expect(previewNavigation.getByTestId('home-story-nav')).toBeVisible()
    await expect(previewNavigation.getByTestId('home-city-guide-nav')).toBeVisible()
    await previewNavigation.getByRole('link', { name: 'O jogo' }).click()
    await expect(navToggle).toHaveAttribute('aria-expanded', 'false')
    await expect(previewNavigation).toBeHidden()
  } else {
    await expect(navToggle).toBeHidden()
    await expect(previewNavigation).toBeVisible()
    const gameLink = page.getByRole('link', { name: 'O jogo' })
    const modesButton = page.getByRole('button', { name: 'Modos' })
    await expect(gameLink).toHaveAttribute('href', '#atlas-manifesto')
    for (const item of [gameLink, modesButton]) {
      await expect.poll(() => item.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(15)
    }
  }
  await expect(page.getByTestId('home-observation-eye')).toHaveCount(0)
  const heroImages = page.getByTestId('atlas-clue-viewer').locator('img')
  await expect(heroImages).toHaveCount(1)
  const photoCards = page.getByTestId('atlas-clue-viewer').locator('figure')
  await expect(photoCards.locator('picture')).toHaveCount(1)
  const heroImage = page.getByTestId('atlas-clue-viewer').locator('figure:not([aria-hidden]) img')
  await expect(heroImage).toHaveCount(1)
  await expect(heroImage).toHaveAttribute('loading', 'eager')
  await expect(heroImage).toHaveAttribute('fetchpriority', 'high')
  await heroImage.scrollIntoViewIfNeeded()
  await expect.poll(() => heroImage.evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)

  const activePhotoCard = page.getByTestId('atlas-clue-viewer').locator('figure[data-active="true"]')
  const transformBeforeHover = await activePhotoCard.evaluate((card) => getComputedStyle(card).transform)
  await heroImage.hover()
  await expect.poll(() => activePhotoCard.evaluate((card) => getComputedStyle(card).transform)).toBe(transformBeforeHover)

  await page.getByRole('button', { name: 'Mostrar próxima pista 2 de 4' }).click()
  await expect(page.getByTestId('atlas-clue-viewer')).toContainText('Pista 2 de 4')
  await expect.poll(() => photoCards.locator('picture').count()).toBe(1)
  await expect(page.getByTestId('atlas-clue-viewer').locator('figure[data-active="true"] picture')).toHaveCount(1)
  await page.getByRole('button', { name: 'Mostrar próxima pista 3 de 4' }).click()
  await page.getByRole('button', { name: 'Mostrar próxima pista 4 de 4' }).click()
  await page.getByRole('button', { name: 'Mostrar próxima pista 1 de 4' }).click()
  await expect(page.getByTestId('atlas-clue-viewer')).toContainText('Pista 1 de 4')
  await expect(page.getByTestId('home-cities-rail')).toHaveCount(0)
  await expect(page.getByTestId('home-demo-photo-note')).toHaveCount(0)

  const manifesto = page.getByTestId('home-manifesto')
  await manifesto.scrollIntoViewIfNeeded()
  await expect(manifesto.getByRole('heading', { name: 'Toda cidade deixa pistas.' })).toBeVisible()
  await expect(manifesto).toContainText('Elas estão na arquitetura, no relevo, na vegetação e naquele detalhe que quase passa despercebido.')
  await expect(manifesto.locator('picture')).toHaveCount(1)
  if (testInfo.project.name !== 'tablet' && testInfo.project.name !== 'mobile') {
    await expect.poll(() => manifesto.evaluate((section) => {
      const copy = section.querySelector('div')?.getBoundingClientRect()
      const mascot = section.querySelector('picture')?.getBoundingClientRect()
      if (!copy || !mascot) return Number.POSITIVE_INFINITY
      return Math.abs((copy.top + copy.height / 2) - (mascot.top + mascot.height / 2))
    })).toBeLessThanOrEqual(2)
  }
  await expect(page.locator('#atlas-mechanics')).toHaveCount(0)
  await expect(page.getByTestId('home-mechanics-rail')).toHaveCount(0)
  await expect(page.getByTestId('home-final-cta')).toHaveCount(0)
  await expect(page.getByTestId('home-modes-rail')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Jogar agora' })).toHaveCount(2)
  await expect(page.getByText('Como funciona', { exact: true })).toHaveCount(0)
  await expect(page.getByText('Pronto para jogar?', { exact: true })).toHaveCount(0)

  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, a[href]')].every((target) => {
    if (target.offsetParent === null) return true
    const rect = target.getBoundingClientRect()
    return rect.width >= 44 && rect.height >= 44
  }))).toBe(true)

  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await expect(page).toHaveURL(/\?screen=modes$/)
  await expect(page.getByTestId('mode-dial')).toBeVisible()
  await expect(page.getByTestId('mode-compass')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Escolha o modo' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Clássico' })).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByRole('tab', { name: 'Desafio' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Competição' })).toBeVisible()
  await expect(page.getByRole('tab', { name: 'Personalizado' })).toBeVisible()
  await expect(page.getByTestId('mode-sheet')).toHaveAttribute('data-mode', 'classic')
  await expect(page.getByRole('button', { name: 'Jogar Clássico' })).toBeVisible()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect.poll(() => page.getByTestId('mode-dial').evaluate((screen) => [...screen.querySelectorAll<HTMLElement>('button')].every((target) => {
    const rect = target.getBoundingClientRect()
    return rect.width >= 44 && rect.height >= 44
  }))).toBe(true)
  if (testInfo.project.name !== 'tablet' && testInfo.project.name !== 'mobile') {
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - document.documentElement.clientHeight)).toBeLessThanOrEqual(8)
  }
  await page.getByRole('tab', { name: 'Desafio' }).click()
  await expect(page).toHaveURL(/\?screen=modes$/)
  await expect(page.getByTestId('mode-sheet')).toHaveAttribute('data-mode', 'challenge')
  await expect(page.getByRole('button', { name: 'Jogar Desafio' })).toBeVisible()
})

test('invites the story screen from the Nossa história section', async ({ page }) => {
  await page.goto('/?screen=home')

  const story = page.getByTestId('home-story')
  await story.scrollIntoViewIfNeeded()
  await expect(story.getByRole('heading', { name: /FETIN/ })).toBeVisible()
  await expect(story).toContainText('Maria Clara')
  await expect(story).toContainText('Construct 3')
  // The landing only invites: the long copy lives on its own screen.
  await expect(story).not.toContainText('campanha de projetos turísticos')
  await expect(story.locator('li')).toHaveCount(0)
  // No automatic offline claim survives on the landing.
  expect(await story.innerText()).not.toMatch(/offline/i)
  // Only confirmed facts: no dates, prizes or announced partnerships.
  expect(await story.innerText()).not.toMatch(/\b(?:19|20)\d{2}\b/)
  expect(await story.innerText()).not.toMatch(/premia|vencedor|ganhou|parceria com/i)

  await story.getByTestId('home-story-invite').click()
  await expect(page).toHaveURL(/\?screen=historia$/)
  const screen = page.getByTestId('story-screen')
  await expect(screen.getByRole('heading', { level: 1, name: /FETIN/ })).toBeVisible()
  await expect(screen.getByTestId('story-origin')).toContainText('campanha de projetos turísticos')
  await expect(screen.getByRole('button', { name: 'Quem construiu e as fontes' })).toBeVisible()
})

test('keeps the mobile disclosure and its accessibility contract on small screens', async ({ page }, testInfo) => {
  test.skip(!['tablet', 'mobile'].includes(testInfo.project.name), 'The disclosure only exists below 60rem')
  await page.goto('/?screen=home')

  const toggle = page.getByTestId('home-nav-toggle')
  const nav = page.getByRole('navigation', { name: 'Navegação principal' })
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(nav).toBeHidden()

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(nav).toBeVisible()
  await expect(nav.getByTestId('home-story-nav')).toBeVisible()
  await expect(nav.getByTestId('home-city-guide-nav')).toBeVisible()
  await expect(nav.getByRole('button', { name: 'Modos' })).toBeVisible()

  // The panel stays inside the viewport and keeps touch targets.
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect.poll(() => nav.evaluate((element) => [...element.querySelectorAll<HTMLElement>('a[href], button')].every((target) => {
    const rect = target.getBoundingClientRect()
    return rect.width >= 44 && rect.height >= 44
  }))).toBe(true)

  await page.keyboard.press('Escape')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(nav).toBeHidden()
  await expect(toggle).toBeFocused()

  await toggle.click()
  await expect(nav).toBeVisible()
  // Aim at the manifesto heading: the centre of the section can fall on the
  // "Jogar agora" that closes it, which would leave the Home instead.
  await page.getByRole('heading', { name: 'Toda cidade deixa pistas.' }).click()
  await expect(nav).toBeHidden()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
})

test('explores one photographic route at a time and carries the choice into setup', async ({ page }) => {
  await page.goto('/?screen=home')

  const routes = page.getByTestId('home-route-gallery')
  const story = page.getByTestId('home-route-gallery-story')
  const gallery = routes.getByRole('list', { name: 'Rotas temáticas em fotografias' })
  await routes.scrollIntoViewIfNeeded()
  await expect(gallery.getByRole('listitem')).toHaveCount(5)
  await expect(gallery.getByRole('button')).toHaveCount(10)
  await expect(gallery.getByRole('button', { name: 'Águas Caxambu', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(routes.getByTestId('home-route-gallery-aguas').locator('img')).toHaveAttribute('loading', 'lazy')
  await expect.poll(() => routes.getByTestId('home-route-gallery-aguas').locator('img').evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true)
  await expect(story.getByRole('heading', { name: 'Águas' })).toBeVisible()

  await routes.getByRole('button', { name: 'Serras e cachoeiras Gonçalves', exact: true }).click()
  await expect(routes.getByRole('button', { name: 'Serras e cachoeiras Gonçalves', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(story.getByRole('heading', { name: 'Serras e cachoeiras' })).toBeVisible()
  await expect(story).toContainText('Gonçalves, Itamonte, Extrema e Passa Quatro')

  await routes.getByRole('button', { name: 'Furnas Capitólio', exact: true }).click()
  await story.getByRole('button', { name: 'Explorar esta rota' }).click()
  await expect(page.getByRole('heading', { name: 'Montar rota' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Furnas/ })).toHaveAttribute('data-active', 'true')
  await expect(page.getByText(/Clássico · Furnas · 6 paradas/)).toBeVisible()
})

test('opens a route from its diagonal arrow or a double click on its photo', async ({ page }) => {
  await page.goto('/?screen=home')

  const routes = page.getByTestId('home-route-gallery')
  await routes.scrollIntoViewIfNeeded()
  await routes.getByRole('button', { name: 'Explorar rota História' }).click()
  await expect(page.getByRole('heading', { name: 'Montar rota' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^História/ })).toHaveAttribute('data-active', 'true')

  await page.goto('/?screen=home')
  await routes.scrollIntoViewIfNeeded()
  const furnas = routes.getByTestId('home-route-gallery-furnas')
  await furnas.scrollIntoViewIfNeeded()
  await furnas.locator('img').waitFor()
  await furnas.locator('img').dblclick()
  await expect(page.getByRole('heading', { name: 'Montar rota' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Furnas/ })).toHaveAttribute('data-active', 'true')
})
