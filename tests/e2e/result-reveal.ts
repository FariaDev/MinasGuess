import { expect, type Page } from '@playwright/test'

/** Board result headings after the post-match journey (performance labels, not verdict lines). */
export const RESULT_BOARD_HEADING = /Queijim Supremo|Lenda do Sul de Minas|Conhecedor das Praças|Mineiro em Treinamento|Turista Perdido|Tempo esgotado no caminho/i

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
