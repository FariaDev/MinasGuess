import { expect, type Page } from '@playwright/test'

/** Skip the post-match reveal cards so e2e can assert the full Result board. */
export async function dismissResultReveal(page: Page): Promise<void> {
  await expect(page.getByTestId('result-screen')).toBeVisible()
  const skip = page.getByTestId('result-reveal-skip')
  if (await skip.count() > 0) {
    await skip.click()
  }
  await expect(page.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'board')
  await expect(page.getByTestId('result-reveal')).toHaveCount(0)
}
