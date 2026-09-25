import { expect, test } from '@playwright/test'

test('opens the Santa Rita guide from the Home navigation and comes back to the landing', async ({ page }, testInfo) => {
  await page.goto('/?screen=home')

  // Below 60rem the central links live behind the Menu button.
  if (testInfo.project.name === 'tablet' || testInfo.project.name === 'mobile') {
    await page.getByTestId('home-nav-toggle').click()
  }
  await page.getByRole('button', { name: 'Santa Rita' }).click()

  await expect(page).toHaveURL(/\?screen=santa-rita$/)
  const guide = page.getByTestId('city-guide')
  await expect(guide.getByRole('heading', { level: 1, name: 'O que fazer em Santa Rita do Sapucaí' })).toBeVisible()
  await expect(guide.getByTestId('city-guide-experiences').locator('li[data-guide-experience]')).toHaveCount(5)

  // Every experience names where it came from, and every source is a public https page.
  const sources = guide.locator('a[aria-label^="Abrir fonte:"]')
  expect(await sources.count()).toBeGreaterThanOrEqual(5)
  for (const href of await sources.evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))) {
    expect(href).toMatch(/^https:\/\//)
  }
  for (const experience of await guide.locator('li[data-guide-experience]').all()) {
    await expect(experience.getByRole('heading', { name: 'Fontes desta indicação' })).toBeVisible()
    await expect(experience.getByRole('heading', { name: 'Confirme antes de ir' })).toBeVisible()
  }

  // Initial curation is declared, not disguised as a personal recommendation.
  await expect(guide.getByTestId('city-guide-review-tag')).toHaveText('Curadoria inicial')
  await expect(guide.getByTestId('city-guide-review')).toContainText('revisão editorial')

  await guide.getByRole('button', { name: 'Voltar' }).click()
  await expect(page).toHaveURL(/\?screen=home$/)
  await expect(page.getByRole('heading', { name: 'Reconheça a cidade. Encontre o próximo lugar.' })).toBeVisible()
})

test('keeps the guide reachable from the Santa Rita notebook in the Collection', async ({ page }, testInfo) => {
  test.skip(!['desktop-low', 'mobile'].includes(testInfo.project.name), 'The notebook path is checked on desktop and mobile')
  await page.addInitScript(() => {
    localStorage.setItem('minasguess_travel_progress_v1', JSON.stringify({
      version: 1,
      partidasJogadas: 1,
      discoveredCities: { 'santa-rita-do-sapucai': 'Santa Rita do Sapucaí' },
      processedResultIds: ['e2e-guide'],
    }))
  })
  await page.goto('/?screen=collection')

  await page.getByRole('button', { name: 'Abrir caderno de Santa Rita do Sapucaí' }).click()
  await page.getByTestId('city-notebook-guide').click()

  await expect(page).toHaveURL(/\?screen=santa-rita$/)
  await expect(page.getByTestId('city-guide').getByRole('heading', { level: 1 })).toBeVisible()

  // Back returns to the Collection the visitor came from.
  await page.getByTestId('city-guide').getByRole('button', { name: 'Voltar' }).click()
  await expect(page).toHaveURL(/\?screen=collection$/)
  await expect(page.getByTestId('collection-screen')).toBeVisible()
  await expect(page.getByTestId('stamp-photo-santa-rita-do-sapucai')).toBeVisible()
})

test('keeps the published guide readable without horizontal overflow', async ({ page }, testInfo) => {
  test.skip(!['desktop-low', 'mobile'].includes(testInfo.project.name), 'Overflow is checked on desktop and mobile')
  await page.goto('/?screen=santa-rita')

  const guide = page.getByTestId('city-guide')
  await expect(guide).toBeVisible()
  await guide.locator('li[data-guide-experience]').last().scrollIntoViewIfNeeded()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, a[href]')].every((target) => {
    if (target.offsetParent === null) return true
    const rect = target.getBoundingClientRect()
    return rect.width >= 44 && rect.height >= 44
  }))).toBe(true)
})
