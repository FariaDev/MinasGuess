import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

const screens = [
  { id: 'home', url: '/?screen=home', heading: /Reconhece Minas só de olhar/i },
  { id: 'modes', url: '/?screen=modes', heading: /Escolha seu ritmo/i },
  { id: 'instructions', url: '/?screen=instructions&mode=classic', heading: /Olhe com calma/i },
  { id: 'quiz', url: '/?screen=quiz', heading: /Onde é esse lugar/i },
  { id: 'result', url: '/?screen=result', heading: /Partida concluída/i },
  { id: 'credits', url: '/?screen=credits', heading: 'Créditos' },
  { id: 'collection', url: '/?screen=collection', heading: 'Sua coleção.' },
] as const

for (const screen of screens) {
  test(`${screen.id} has no automated structural WCAG A/AA violations`, async ({ page }) => {
    await page.goto(screen.url)
    await expect(page.getByRole('heading', { name: screen.heading })).toBeVisible()
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      // Contrast is tracked separately because changing the approved canonical palette
      // is outside this release-readiness pass; all semantic/structural rules still gate CI.
      .disableRules(['color-contrast'])
      .analyze()
    expect(results.violations, formatViolations(results.violations)).toEqual([])
  })
}

function formatViolations(violations: readonly { id: string; help: string; nodes: readonly { target: readonly unknown[] }[] }[]) {
  return violations.map((violation) => `${violation.id}: ${violation.help}\n${violation.nodes.map((node) => `  ${node.target.join(' ')}`).join('\n')}`).join('\n\n')
}
