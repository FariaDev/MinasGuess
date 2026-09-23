interface Env {
  ASSETS: Readonly<{ fetch(request: Request): Promise<Response> }>
  /** Cloudflare Web Analytics beacon token; unset removes the placeholder tag. */
  CF_ANALYTICS_TOKEN?: string
}

type CacheRule = Readonly<{ prefix: string; value: string }>

const CACHE_RULES: readonly CacheRule[] = [
  { prefix: '/assets/', value: 'public, max-age=31536000, immutable' },
  { prefix: '/fonts/', value: 'public, max-age=31536000, immutable' },
  { prefix: '/content/images/', value: 'public, max-age=2592000' },
  { prefix: '/audio/', value: 'public, max-age=2592000' },
  { prefix: '/collectibles/', value: 'public, max-age=2592000' },
  { prefix: '/result-journey/', value: 'public, max-age=2592000' },
  { prefix: '/brand/', value: 'public, max-age=2592000' },
]

const ANALYTICS_PLACEHOLDER = '@@CF_ANALYTICS_TOKEN@@'
const ANALYTICS_TAG_PATTERN = /<script[^>]*data-cf-beacon[^>]*><\/script>\s*/i
const LEGACY_HOSTNAME = 'minasguess-web.lucasfaria947.workers.dev'
const CANONICAL_ORIGIN = 'https://minasguess.com.br'

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (url.hostname === LEGACY_HOSTNAME) {
      return Response.redirect(`${CANONICAL_ORIGIN}${url.pathname}${url.search}`, 301)
    }
    const assetResponse = await env.ASSETS.fetch(request)
    const response = new Response(assetResponse.body, assetResponse)
    applySecurityHeaders(response.headers)

    if (url.pathname === '/sw.js') {
      response.headers.set('Cache-Control', 'no-cache')
      return response
    }

    const rule = CACHE_RULES.find((candidate) => url.pathname.startsWith(candidate.prefix))
    if (rule) {
      response.headers.set('Cache-Control', rule.value)
      return response
    }

    const contentType = response.headers.get('Content-Type') ?? ''
    if (!contentType.includes('text/html')) return response

    response.headers.set('Cache-Control', 'no-cache')
    if (!response.body) return response
    let html = await response.text()
    if (html.includes(ANALYTICS_PLACEHOLDER)) {
      html = env.CF_ANALYTICS_TOKEN
        ? html.replace(ANALYTICS_PLACEHOLDER, escapeToken(env.CF_ANALYTICS_TOKEN))
        : html.replace(ANALYTICS_TAG_PATTERN, '')
    }
    const nonce = crypto.randomUUID().replaceAll('-', '')
    html = html.replace('<script type="application/ld+json">', `<script type="application/ld+json" nonce="${nonce}">`)
    html = html.replace('<script id="minasguess-home-image-preload">', `<script id="minasguess-home-image-preload" nonce="${nonce}">`)
    const finalResponse = new Response(html, response)
    finalResponse.headers.set('Content-Security-Policy', [
      "default-src 'self'",
      `script-src 'self' 'nonce-${nonce}' https://static.cloudflareinsights.com`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self'",
      "media-src 'self'",
      "connect-src 'self' https://cloudflareinsights.com https://*.cloudflareinsights.com",
      "worker-src 'self'",
      "manifest-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      'upgrade-insecure-requests',
    ].join('; '))
    return finalResponse
  },
}

function applySecurityHeaders(headers: Headers): void {
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')
  headers.set('X-Content-Type-Options', 'nosniff')
  headers.set('X-Frame-Options', 'DENY')
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
  headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
}

function escapeToken(token: string): string {
  return token.replace(/[<>&"']/g, '')
}
