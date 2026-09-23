import { expect, test, type Page, type TestInfo } from '@playwright/test'

/**
 * Curiosidade da foto: o texto completo só é acessível se os gestos reais
 * (roda, teclado e toque) rolarem a janela do balão. O pai do balão tem
 * pointer-events:none, então o E2E prova que a janela rolável volta a
 * receber eventos — e que nenhum gesto dispara ampliar imagem ou avança a
 * rodada. Roda e teclado cobrem desktop; toque usa CDP (gesto sintético de
 * verdade, não scrollTop programático).
 */

const NOTE = '[data-testid="quiz-photo-note"]'
const NOTE_TEXT = `${NOTE} [data-note]`

async function openFeedbackWithScrollableCuriosity(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Math.random = () => 0.999
  })
  await page.goto('/?screen=quiz')
  await expect(page.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()
  const correct = Number(await page.locator('[data-screen="quiz"] [data-correct-option]').getAttribute('data-correct-option'))
  await page.getByTestId(`answer-option-${correct === 1 ? 2 : 1}`).click()
  await expect(page.getByTestId('quiz-feedback')).toBeVisible()
  await expect(page.locator(NOTE)).toBeVisible()
  // Cidade determinística: a curiosidade excede a janela do balão no mobile.
  await expect(page.locator(NOTE)).toHaveAttribute('data-scrollable', 'true', { timeout: 5_000 })
}

async function expectStillOnFeedback(page: Page): Promise<void> {
  await expect(page.getByTestId('quiz-feedback')).toBeVisible()
  await expect(page.getByTestId('quiz-tourism-transition')).toHaveCount(0)
  await expect(page.getByTestId('image-viewer')).toHaveCount(0)
}

async function scrollState(page: Page): Promise<{ scrollTop: number; scrollH: number; clientH: number; pointerEvents: string; bubblePointerEvents: string }> {
  return page.evaluate(() => {
    const span = document.querySelector('[data-testid="quiz-photo-note"] [data-note]')
    const bubble = span?.closest('[class*="bubble"]')
    return {
      scrollTop: span?.scrollTop ?? -1,
      scrollH: span?.scrollHeight ?? -1,
      clientH: span?.clientHeight ?? -1,
      pointerEvents: span ? getComputedStyle(span).pointerEvents : 'missing',
      bubblePointerEvents: bubble ? getComputedStyle(bubble).pointerEvents : 'missing',
    }
  })
}

async function expectHintGone(page: Page): Promise<void> {
  await expect(page.locator(NOTE)).toHaveAttribute('data-at-end', 'true')
  await expect.poll(() => page.evaluate((selector) => {
    const paragraph = document.querySelector(selector)
    return paragraph ? getComputedStyle(paragraph, '::after').content : 'missing'
  }, `${NOTE} p`)).toBe('none')
}

async function expectAtEnd(page: Page): Promise<void> {
  // A rolagem nativa anima em passos; aguarda convergir antes de afirmar o fim.
  await expect.poll(() => page.evaluate(() => {
    const el = document.querySelector('[data-testid="quiz-photo-note"] [data-note]')
    if (!el) return -1
    return el.scrollTop + el.clientHeight >= el.scrollHeight - 2 ? 1 : 0
  })).toBe(1)
  await expectHintGone(page)
}

test('wheel sobre o balão rola a curiosidade até o fim e some com a pista', async ({ page }, testInfo: TestInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Gestos de toque e roda usam o viewport touch com cidade de curiosidade longa')
  await openFeedbackWithScrollableCuriosity(page)

  const before = await scrollState(page)
  expect(before.pointerEvents).toBe('auto')
  expect(before.bubblePointerEvents).toBe('none')
  expect(before.scrollH).toBeGreaterThan(before.clientH + 2)

  const box = await page.locator(NOTE_TEXT).boundingBox()
  expect(box).not.toBeNull()
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2)
  await page.mouse.wheel(0, 60)
  await expect.poll(() => scrollState(page).then((s) => s.scrollTop)).toBeGreaterThan(0)

  for (let spin = 0; spin < 12; spin += 1) {
    await page.mouse.wheel(0, 240)
    await page.waitForTimeout(100)
  }
  await expectAtEnd(page)
  await expectStillOnFeedback(page)
})

test('teclado rola a curiosidade focada até o fim e some com a pista', async ({ page }, testInfo: TestInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mesma cidade determinística de curiosidade longa; foco + setas bastam')
  await openFeedbackWithScrollableCuriosity(page)

  const text = page.locator(NOTE_TEXT)
  await text.focus()
  await expect(text).toBeFocused()
  const initial = await scrollState(page)
  expect(initial.pointerEvents).toBe('auto')

  await page.keyboard.press('ArrowDown')
  await expect.poll(() => scrollState(page).then((s) => s.scrollTop)).toBeGreaterThan(initial.scrollTop)

  // Keydowns muito rápidos são coalescidos pelo Chromium; rhythm real de teclas
  // com espera curta até convergir.
  for (let press = 0; press < 40; press += 1) {
    const state = await scrollState(page)
    if (state.scrollTop + state.clientH >= state.scrollH - 2) break
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(120)
  }
  await expectAtEnd(page)
  await expectStillOnFeedback(page)
})

test('toque via CDP arrasta a curiosidade até o fim sem disparar ampliar imagem', async ({ page }, testInfo: TestInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Arrasto de toque exige contexto touch (CDP Input.dispatchTouchEvent)')
  await openFeedbackWithScrollableCuriosity(page)

  const box = await page.locator(NOTE_TEXT).boundingBox()
  expect(box).not.toBeNull()
  const startX = box!.x + box!.width / 2
  const startY = box!.y + box!.height / 2

  const session = await page.context().newCDPSession(page)
  const dragUp = async (distance: number): Promise<void> => {
    await session.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: startX, y: startY }],
    })
    const steps = 8
    for (let step = 1; step <= steps; step += 1) {
      await session.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: startX, y: startY - (distance * step) / steps }],
      })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await page.waitForTimeout(120)
  }

  await dragUp(90)
  await expect.poll(() => scrollState(page).then((s) => s.scrollTop)).toBeGreaterThan(0)

  for (let drag = 0; drag < 8; drag += 1) {
    const state = await scrollState(page)
    if (state.scrollTop + state.clientH >= state.scrollH - 2) break
    await dragUp(110)
  }
  await expectAtEnd(page)
  await expectStillOnFeedback(page)
})
