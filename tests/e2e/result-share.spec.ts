import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-low', 'Result sharing browser contract runs once on Chromium')
  await page.goto('/?screen=result&preview=board')
  await expect(page.getByTestId('result-screen')).toBeVisible()
})

test('uses native sharing with a spoiler-free Home payload', async ({ page }) => {
  await installShareMock(page, 'success')
  await page.reload()
  await page.getByTestId('result-share').click()
  await expect(page.getByTestId('result-share-status')).toHaveText('Resultado compartilhado.')

  const payload = await page.evaluate(() => {
    const shared = (window as Window & { __sharePayload?: ShareData }).__sharePayload
    return {
      title: shared?.title,
      text: shared?.text,
      url: shared?.url,
      fileName: shared?.files?.[0]?.name ?? null,
      fileType: shared?.files?.[0]?.type ?? null,
    }
  })
  expect(payload).toMatchObject({
    title: 'MinasGuess — Clássico',
    url: undefined,
    fileName: 'minasguess-resultado.png',
    fileType: 'image/png',
  })
  expect(payload.text).toMatch(/🟩|🟥|⬜/)
  expect(payload.text).toContain('http://127.0.0.1:4173/')
  expect(payload.text).not.toMatch(/Varginha|Ouro Preto|ranking|localhost/i)
})

test('falls back to clipboard when native sharing is unavailable', async ({ page }) => {
  await installClipboardMock(page, false)
  await page.reload()
  await page.getByTestId('result-share').click()
  await expect(page.getByTestId('result-share-status')).toHaveText('Resultado copiado.')
  expect(await page.evaluate(() => (window as Window & { __clipboardText?: string }).__clipboardText)).toContain('MinasGuess — Clássico')
})

test('treats native sharing cancellation quietly', async ({ page }) => {
  await installShareMock(page, 'cancel')
  await page.reload()
  await page.getByTestId('result-share').click()
  await expect(page.getByTestId('result-share')).toHaveText('Compartilhar resultado')
  await expect(page.getByTestId('result-share-status')).toHaveCount(0)
  await expect(page.getByTestId('result-share-manual')).toHaveCount(0)
})

test('exposes manual text when clipboard copying fails', async ({ page }) => {
  await installClipboardMock(page, true)
  await page.reload()
  await page.getByTestId('result-share').click()
  await expect(page.getByTestId('result-share-manual')).toBeVisible()
  await expect(page.getByTestId('result-share-manual')).toHaveValue(/MinasGuess — Clássico/)
})

test('keeps result actions touch-sized and the initial mobile result compact', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const actions = page.getByTestId('result-actions').getByRole('button')
  await expect(actions).toHaveCount(4)
  for (const action of await actions.all()) {
    const box = await action.boundingBox()
    expect(box?.width).toBeGreaterThanOrEqual(44)
    expect(box?.height).toBeGreaterThanOrEqual(44)
  }
  const height = await page.getByTestId('result-screen').evaluate((element) => element.getBoundingClientRect().height)
  expect(height).toBeLessThan(2_400)
})

async function installShareMock(page: Page, outcome: 'success' | 'cancel') {
  await page.addInitScript((shareOutcome) => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => {
        ;(window as Window & { __sharePayload?: ShareData }).__sharePayload = data
        if (shareOutcome === 'cancel') throw Object.assign(new Error('cancelled'), { name: 'AbortError' })
      },
    })
  }, outcome)
}

async function installClipboardMock(page: Page, shouldFail: boolean) {
  await page.addInitScript((fail) => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          if (fail) throw new Error('clipboard blocked')
          ;(window as Window & { __clipboardText?: string }).__clipboardText = text
        },
      },
    })
  }, shouldFail)
}
