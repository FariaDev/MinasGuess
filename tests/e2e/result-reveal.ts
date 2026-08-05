import { expect, type Page } from '@playwright/test'

/** Board result titles after the post-match reveal (perfect / normal / timeout). */
export const RESULT_BOARD_HEADING = /Rota perfeita\.|Partida concluída\.|Partida encerrada\./i

/** Skip the post-match reveal cards so e2e can assert the full Result board. */
export async function dismissResultReveal(page: Page): Promise<void> {
  const screen = page.getByTestId('result-screen')
  await expect(screen).toBeVisible()

  // Finish effects can leave a short "waiting" phase before the reveal mounts.
  await expect.poll(async () => {
    const phase = await screen.getAttribute('data-result-phase')
    return phase === 'board' || phase === 'reveal'
  }, { timeout: 15_000 }).toBe(true)

  if ((await screen.getAttribute('data-result-phase')) === 'board') {
    await expect(page.getByTestId('result-reveal')).toHaveCount(0)
    return
  }

  const skip = page.getByTestId('result-reveal-skip')
  await expect(skip).toBeVisible({ timeout: 10_000 })
  // Prefer the explicit control; Escape is the same path as onSkip (more reliable with installed clocks).
  await skip.click({ force: true })
  if ((await screen.getAttribute('data-result-phase')) !== 'board') {
    await page.keyboard.press('Escape')
  }
  await expect(screen).toHaveAttribute('data-result-phase', 'board', { timeout: 10_000 })
  await expect(page.getByTestId('result-reveal')).toHaveCount(0)
}
