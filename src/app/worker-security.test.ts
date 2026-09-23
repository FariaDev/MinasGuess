import { afterEach, describe, expect, it, vi } from 'vitest'
import worker from '../../worker/index'

afterEach(() => vi.unstubAllGlobals())

describe('Cloudflare worker hardening', () => {
  it('redirects the legacy workers.dev hostname to the canonical domain with path and query', async () => {
    const fetchAsset = vi.fn(async () => new Response('unused'))
    const response = await worker.fetch(
      new Request('https://minasguess-web.lucasfaria947.workers.dev/rota?screen=collection&filtro=novas'),
      { ASSETS: { fetch: fetchAsset } } as never,
    )

    expect(response.status).toBe(301)
    expect(response.headers.get('Location')).toBe('https://minasguess.com.br/rota?screen=collection&filtro=novas')
    expect(fetchAsset).not.toHaveBeenCalled()
  })

  it('adds nonce-bound CSP and browser security headers without erasing analytics support', async () => {
    vi.stubGlobal('crypto', { randomUUID: () => '12345678-1234-1234-1234-123456789abc' })
    const html = '<!doctype html><script type="application/ld+json">{}</script><script id="minasguess-home-image-preload">void 0</script><script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token":"@@CF_ANALYTICS_TOKEN@@"}\'></script>'
    const response = await worker.fetch(new Request('https://minasguess.test/'), {
      ASSETS: { fetch: vi.fn(async () => new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })) },
      CF_ANALYTICS_TOKEN: 'safe-token',
    } as never)

    const body = await response.text()
    const csp = response.headers.get('Content-Security-Policy') ?? ''
    expect(csp).toContain("script-src 'self' 'nonce-12345678123412341234123456789abc'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(body).toContain('nonce="12345678123412341234123456789abc"')
    expect(body).toContain('<script id="minasguess-home-image-preload" nonce="12345678123412341234123456789abc">')
    expect(body).toContain('safe-token')
    expect(response.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin')
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(response.headers.get('X-Frame-Options')).toBe('DENY')
    expect(response.headers.get('Permissions-Policy')).toContain('geolocation=()')
    expect(response.headers.get('Strict-Transport-Security')).toContain('max-age=31536000')
  })

  it('removes the analytics tag when no token is configured and retains immutable asset caching', async () => {
    vi.stubGlobal('crypto', { randomUUID: () => '00000000-0000-0000-0000-000000000000' })
    const tag = '<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon=\'{"token":"@@CF_ANALYTICS_TOKEN@@"}\'></script>'
    const env = { ASSETS: { fetch: vi.fn(async () => new Response(`<!doctype html>${tag}`, { headers: { 'Content-Type': 'text/html' } })) } } as never
    const htmlResponse = await worker.fetch(new Request('https://minasguess.test/'), env)
    expect(await htmlResponse.text()).not.toContain('data-cf-beacon')

    const assetResponse = await worker.fetch(new Request('https://minasguess.test/assets/app-hash.js'), {
      ASSETS: { fetch: vi.fn(async () => new Response('export{}', { headers: { 'Content-Type': 'text/javascript' } })) },
    } as never)
    expect(assetResponse.headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable')
    expect(assetResponse.headers.get('X-Content-Type-Options')).toBe('nosniff')
  })
})
