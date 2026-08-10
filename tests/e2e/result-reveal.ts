import { expect, type Page } from '@playwright/test'

/** Board result titles after the post-match journey (perfect / normal / timeout). */
export const RESULT_BOARD_HEADING = /Rota perfeita\.|Partida concluída\.|Partida encerrada\./i

/** Skip the cinematic journey when present so e2e can assert the full Result board. */
export async function dismissResultReveal(page: Page): Promise<void> {
  const journey = page.getByTestId('post-match-journey')
  const result = page.getByTestId('result-screen')

  await expect.poll(async () => {
    return await journey.count() > 0 || await result.count() > 0
  }, { timeout: 15_000 }).toBe(true)

  if (await journey.count() > 0) {
    const skip = page.getByTestId('journey-skip')
    await expect(skip).toBeVisible({ timeout: 10_000 })
    await skip.click({ force: true })
  }

  await expect(result).toBeVisible({ timeout: 10_000 })
  await expect(result).toHaveAttribute('data-result-phase', 'board', { timeout: 10_000 })
  await expect(journey).toHaveCount(0)
  await expect(page.getByTestId('result-reveal')).toHaveCount(0)
}
