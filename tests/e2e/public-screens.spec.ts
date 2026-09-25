import { expect, test } from '@playwright/test'

/** Below 60rem the central links live behind the Menu button. */
function smallViewport(projectName: string): boolean {
  return projectName === 'tablet' || projectName === 'mobile'
}

test('opens the story screen from the navbar and comes back to the landing', async ({ page }, testInfo) => {
  await page.goto('/?screen=home')

  const nav = page.getByRole('navigation', { name: 'Navegação principal' })
  const toggle = page.getByTestId('home-nav-toggle')
  if (smallViewport(testInfo.project.name)) {
    await expect(nav).toBeHidden()
    await toggle.click()
    await expect(nav).toBeVisible()
  }

  const storyNav = nav.getByTestId('home-story-nav')
  await expect(storyNav).toHaveText('Nossa história')
  await storyNav.click()

  await expect(page).toHaveURL(/\?screen=historia$/)
  const screen = page.getByTestId('story-screen')
  await expect(screen.getByRole('heading', { level: 1, name: 'A ideia nasceu numa procura de projeto para a FETIN.' })).toBeVisible()
  await expect(screen.getByTestId('story-origin')).toContainText('Maria Clara')
  await expect(screen.getByTestId('story-origin')).toContainText('Construct 3')
  await expect(screen.getByTestId('story-origin')).toContainText('Santa Rita do Sapucaí')
  await expect(screen.getByTestId('story-project-list').locator('li')).toHaveCount(4)
  // Route-level screen: the heading takes the focus.
  await expect(screen.getByRole('heading', { level: 1 })).toBeFocused()

  await screen.getByRole('button', { name: 'Voltar' }).click()
  await expect(page).toHaveURL(/\?screen=home$/)
  await expect(page.getByRole('heading', { name: 'Reconheça a cidade. Encontre o próximo lugar.' })).toBeVisible()
})

test('keeps the story route copyable, readable and keyboard-operable', async ({ page }, testInfo) => {
  test.skip(!['desktop-low', 'mobile'].includes(testInfo.project.name), 'The direct route is checked on desktop and mobile')
  await page.goto('/?screen=historia')

  const screen = page.getByTestId('story-screen')
  await expect(screen.getByRole('heading', { level: 1 })).toBeVisible()
  // The address keeps the screen name, so the link can be copied and reopened.
  expect(new URL(page.url()).search).toBe('?screen=historia')

  await screen.getByTestId('story-project-list').locator('li').last().scrollIntoViewIfNeeded()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1)
  await expect.poll(() => page.evaluate(() => [...document.querySelectorAll<HTMLElement>('button, a[href]')].every((target) => {
    if (target.offsetParent === null) return true
    const rect = target.getBoundingClientRect()
    return rect.width >= 44 && rect.height >= 44
  }))).toBe(true)

  // Keyboard only: Tab leaves the heading on Voltar, Enter returns to the landing.
  await page.keyboard.press('Tab')
  await expect(screen.getByRole('button', { name: 'Voltar' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\?screen=home$/)
})

test('opens both public screens from the mobile disclosure', async ({ page }, testInfo) => {
  test.skip(!smallViewport(testInfo.project.name), 'The disclosure only exists below 60rem')
  await page.goto('/?screen=home')

  const toggle = page.getByTestId('home-nav-toggle')
  await toggle.click()
  await page.getByTestId('home-city-guide-nav').click()

  // The published guide keeps its own route and its title.
  await expect(page).toHaveURL(/\?screen=santa-rita$/)
  const guide = page.getByTestId('city-guide')
  await expect(guide.getByRole('heading', { level: 1, name: 'O que fazer em Santa Rita do Sapucaí' })).toBeVisible()
  await guide.getByRole('button', { name: 'Voltar' }).click()
  await expect(page).toHaveURL(/\?screen=home$/)

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await page.getByTestId('home-story-nav').click()
  await expect(page).toHaveURL(/\?screen=historia$/)
  await expect(page.getByTestId('story-screen').getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.getByTestId('story-screen')).toContainText('Maria Clara')
})
