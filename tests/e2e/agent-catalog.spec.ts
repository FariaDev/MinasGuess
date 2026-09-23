import { expect, test } from '@playwright/test'

const CATALOG_PATHS = ['/ai-catalog.json', '/.well-known/ai-catalog.json', '/.well-known/ard.json'] as const
const IDENTIFIER_PATTERN = /^urn:air:[a-zA-Z0-9.-]+(:[a-zA-Z0-9._-]+)+$/

for (const path of CATALOG_PATHS) {
  test(`${path} serves a real ARD catalog instead of the SPA fallback`, async ({ request }) => {
    const response = await request.get(path)
    expect(response.ok(), `${path} must answer 200`).toBe(true)
    expect(response.headers()['content-type'] ?? '', `${path} must be JSON`).toContain('json')

    const body = await response.text()
    expect(body.trimStart().toLowerCase().startsWith('<!doctype'), `${path} answered the SPA fallback HTML (Lighthouse: "Unexpected token '<'")`).toBe(false)

    const catalog = JSON.parse(body) as {
      specVersion?: unknown
      host?: { displayName?: unknown }
      entries?: unknown[]
    }
    expect(catalog.specVersion, 'ARD specVersion').toBe('1.0')
    expect(catalog.host?.displayName).toBe('MinasGuess')
    expect(Array.isArray(catalog.entries) && catalog.entries.length).toBeGreaterThan(0)

    for (const entry of catalog.entries as Record<string, unknown>[]) {
      expect(String(entry.identifier ?? ''), 'entry identifier').toMatch(IDENTIFIER_PATTERN)
      expect(String(entry.displayName ?? ''), 'entry displayName').not.toBe('')
      expect(String(entry.type ?? ''), 'entry type').not.toBe('')
      expect(Boolean(entry.url) !== Boolean(entry.data), 'entry must declare url xor data').toBe(true)
    }
  })
}

test('every ARD entry source serves identical content', async ({ request }) => {
  const bodies = await Promise.all(CATALOG_PATHS.map(async (path) => (await request.get(path)).text()))
  for (const body of bodies.slice(1)) expect(body).toBe(bodies[0])
})

test('the Home document advertises the canonical ARD source', async ({ request }) => {
  const html = await (await request.get('/')).text()
  expect(html).toContain('rel="ard" href="/.well-known/ard.json"')
})
