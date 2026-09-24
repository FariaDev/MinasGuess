import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('exhibition completes its loop, pauses, and never writes player progress', async ({ page }) => {
  await page.clock.install()
  await page.goto('/?screen=exhibition')
  const screen = page.getByTestId('exhibition')
  await expect(screen).toHaveAttribute('data-scene', 'intro')
  await expect(page.locator('section img').first()).toHaveJSProperty('complete', true)
  const storage = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))
  await page.clock.runFor(8_100)
  await expect(screen).toHaveAttribute('data-scene', 'question')
  await expect(page.getByRole('heading', { name: 'Onde é esse lugar?' })).toBeVisible()
  await page.getByRole('button', { name: 'Pausar', exact: true }).click()
  await page.clock.runFor(20_000)
  await expect(screen).toHaveAttribute('data-scene', 'question')
  await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  await page.clock.runFor(12_000)
  await expect(page.getByRole('heading', { name: 'Capitólio', exact: true })).toBeVisible()
  await expect(page.getByTestId('quiz-photo-note')).toBeVisible()
  await page.clock.runFor(9_000)
  await expect(screen).toHaveAttribute('data-scene', 'question')
  await page.clock.runFor(12_000)
  await expect(page.getByRole('heading', { name: 'Varginha', exact: true })).toBeVisible()
  await page.clock.runFor(9_000)
  await expect(screen).toHaveAttribute('data-scene', 'result')
  await expect(page.getByRole('img', { name: 'Pontuação: 420 pontos' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Uma rota cheia de descobertas' })).toBeVisible()
  await page.clock.runFor(2_000)
  await expect(page.getByTestId('exhibition-score')).toHaveText('420')
  await page.clock.runFor(10_000)
  await expect(screen).toHaveAttribute('data-scene', 'collection')
  await expect(page.getByRole('list', { name: 'Exemplos de carimbos do jogo' }).locator('li')).toHaveCount(6)
  await page.clock.runFor(10_000)
  await expect(screen).toHaveAttribute('data-scene', 'invite')
  await page.clock.runFor(12_000)
  await expect(screen).toHaveAttribute('data-scene', 'intro')
  expect(await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))).toBe(storage)
  await expect(page.locator('img[src*="mascot"], img[src*="mascote"], img[src*="result-journey"]')).toHaveCount(0)
})

test('all scenes fit the viewport and the invitation opens the real game', async ({ page }, testInfo) => {
  await page.goto('/?screen=exhibition')
  await page.getByRole('button', { name: 'Pausar', exact: true }).click()
  for (let index = 1; index <= 8; index++) {
    await page.getByRole('button', { name: new RegExp(`^Cena ${index}:`) }).click()
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(page.getByRole('img', { name: 'QR code para abrir o MinasGuess no celular' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'minasguess.com.br', exact: true }).last()).toHaveAttribute('href', 'https://minasguess.com.br')
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    if ((page.viewportSize()?.width ?? 0) > 760) {
      const sizes = await page.evaluate(() => ({ scroll: document.documentElement.scrollHeight, viewport: window.innerHeight, scene: document.querySelector('[data-scene]')?.getAttribute('data-scene') }))
      expect(sizes.scroll, JSON.stringify(sizes)).toBeLessThanOrEqual(sizes.viewport)
      if (index === 6) {
        const separation = await page.evaluate(() => {
          const stage = document.querySelector('[aria-label="Resultado da viagem"]')!
          const footer = document.querySelector('footer')!
          const board = stage.querySelector('[aria-label="Prévia do resultado oficial"]') ?? stage
          return footer.getBoundingClientRect().top - board.getBoundingClientRect().bottom
        })
        expect(separation).toBeGreaterThanOrEqual(8)
      }
    }
    await expect.poll(() => page.locator('section img').evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0))).toBe(true)
    await expect.poll(() => page.evaluate(() => document.getAnimations().every(animation => animation.playState === 'finished'))).toBe(true)
    await testInfo.attach(`exhibition-${index}`, { body: await page.screenshot({ path: testInfo.outputPath(`scene-${index}.png`), animations: 'disabled', fullPage: true }), contentType: 'image/png' })
    if (testInfo.project.name === 'desktop-low') {
      expect((await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()).violations).toEqual([])
    }
  }
  await page.getByRole('link', { name: 'Jogar agora' }).click()
  await expect(page).toHaveURL(/screen=modes/)
  await expect(page.getByTestId('exhibition')).toHaveCount(0)
})

test('reduced motion starts paused and manual scene controls still work', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.clock.install()
  await page.goto('/?screen=exhibition')
  await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeVisible()
  await page.clock.runFor(80_000)
  await expect(page.getByTestId('exhibition')).toHaveAttribute('data-scene', 'intro')
  await page.getByRole('button', { name: 'Próxima cena', exact: true }).click()
  await expect(page.getByTestId('exhibition')).toHaveAttribute('data-scene', 'question')
  await page.getByRole('button', { name: 'Cena anterior', exact: true }).click()
  await expect(page.getByTestId('exhibition')).toHaveAttribute('data-scene', 'intro')
})


test('keyboard controls work from the page and a failed image does not stall the loop', async ({ page }) => {
  await page.route('**/content/images/aiuruoca-1/**', route => route.abort())
  await page.clock.install()
  await page.goto('/?screen=exhibition')
  await expect(page.getByText('A paisagem não carregou.', { exact: false })).toBeVisible()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Continuar', exact: true })).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('exhibition')).toHaveAttribute('data-scene', 'question')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Space')
  await page.clock.runFor(8_100)
  await expect(page.getByTestId('exhibition')).toHaveAttribute('data-scene', 'question')
})
