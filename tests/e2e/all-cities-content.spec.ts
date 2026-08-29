import { expect, test, type Page } from '@playwright/test'

const seeds = [0.0001, 0.1622, 0.1389, 0.1715, 0.1905, 0.1177, 0.2174, 0.1516, 0.2333, 0.2488]
const expectedCities = 50

for (const targetProject of ['desktop-low', 'mobile'] as const) {
  test(`renders every city, image, hint and curiosity safely on ${targetProject}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== targetProject, `Content matrix runs only on ${targetProject}`)
    test.setTimeout(180_000)
    await page.setViewportSize(targetProject === 'desktop-low'
      ? { width: 1280, height: 800 }
      : { width: 360, height: 740 })

    await page.addInitScript(() => {
      Math.random = () => Number(window.localStorage.getItem('minasguess_qa_seed') ?? '0.5')
    })

    const visited = new Set<string>()
    for (const seed of seeds) {
      await page.goto('/')
      await page.evaluate((value) => window.localStorage.setItem('minasguess_qa_seed', String(value)), seed)
      await startClassic(page)

      for (let round = 0; round < 6; round += 1) {
        const image = page.locator('[data-testid="clue-visual"] picture > img')
        await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true)
        const firstSource = await image.getAttribute('src')
        const imageCredit = page.getByTestId('quiz-image-credit')
        await expect(imageCredit).toBeVisible()
        await expect(imageCredit).toContainText(/Fonte: .+ · .+/)
        await expect(imageCredit).not.toHaveAttribute('href', /.+/)
        const cityId = firstSource?.match(/images\/(.+?)-[12]\//)?.[1]
        expect(cityId, `Could not read city id from ${firstSource}`).toBeTruthy()
        visited.add(cityId!)

        await page.locator("button[aria-label^='Mostrar pista '][aria-pressed='false']").click()
        await expect.poll(() => image.getAttribute('src')).not.toBe(firstSource)
        await expect.poll(() => image.evaluate((element) => element.complete && element.naturalWidth > 0)).toBe(true)
        await expect(imageCredit).toContainText(/Fonte: .+ · .+/)

        await page.getByTestId('quiz-hint-button').click()
        const dialog = page.getByRole('dialog')
        if (await dialog.isVisible()) {
          await dialog.getByRole('button', { name: 'Usar próxima · −25' }).click()
          await expect(dialog.getByText(/Dica 2 · −50 pontos/i)).toBeVisible()
          await dialog.getByRole('button', { name: 'Fechar dica' }).click()
        } else {
          await page.getByTestId('quiz-hint-button').click()
        }

        await expect.poll(() => page.getByTestId('quiz-decision-card').evaluate((card) => card.scrollWidth <= card.clientWidth + 1)).toBe(true)
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true)

        const correct = await page.getByTestId('quiz-screen').getAttribute('data-correct-option')
        expect(correct).toBeTruthy()
        await page.getByTestId(`answer-option-${correct}`).click()
        await expect(imageCredit).toHaveAttribute('href', /^https:\/\//)
        if (targetProject === 'desktop-low') {
          await expect(page.getByTestId('quiz-photo-note')).toBeVisible()
          await expect(page.getByTestId('quiz-photo-note').locator('[data-note]')).toHaveAttribute('data-note', /\S+/)
        } else {
          await expect(page.getByText('Curiosidade')).toBeVisible()
        }
        await expect.poll(() => page.getByTestId('quiz-decision-card').evaluate((card) => card.scrollWidth <= card.clientWidth + 1)).toBe(true)

        const continueButton = page.getByTestId('quiz-continue')
        await expect(continueButton).toBeEnabled({ timeout: 2_000 })
        await expect(page.getByTestId('quiz-tourism-card')).toHaveCount(0)
        await expect(page.getByTestId('quiz-feedback-title')).toHaveText('Acertou')
        await continueButton.scrollIntoViewIfNeeded()
        await expect.poll(() => continueButton.evaluate((button) => {
          const buttonRect = button.getBoundingClientRect()
          const cardRect = button.closest('[data-testid="quiz-decision-card"]')?.getBoundingClientRect()
          return Boolean(cardRect && buttonRect.top >= cardRect.top && buttonRect.bottom <= cardRect.bottom)
        })).toBe(true)
        await continueButton.click()
        const transition = page.getByTestId('quiz-tourism-transition')
        await expect(transition).toContainText(/Cidade reconhecida/)
        await page.getByTestId('tourism-transition-continue').click()
      }

      const { dismissResultReveal } = await import('./result-reveal')
      await dismissResultReveal(page)
    }

    expect([...visited].sort()).toHaveLength(expectedCities)
  })
}

async function startClassic(page: Page) {
  await page.getByRole('button', { name: 'Jogar agora' }).first().click()
  await page.getByRole('button', { name: 'Jogar Clássico' }).click()
  await expect(page.getByTestId('quiz-screen')).toBeVisible()
}
