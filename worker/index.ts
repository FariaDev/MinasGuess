interface Env {
  ASSETS: Fetcher
  /** Cloudflare Web Analytics beacon token; unset removes the placeholder tag. */
  CF_ANALYTICS_TOKEN?: string
}

type CacheRule = Readonly<{ prefix: string; value: string }>

const CACHE_RULES: readonly CacheRule[] = [
  { prefix: '/assets/', value: 'public, max-age=31536000, immutable' },
  { prefix: '/fonts/', value: 'public, max-age=31536000, immutable' },
  { prefix: '/content/images/', value: 'public, max-age=604800' },
  { prefix: '/audio/', value: 'public, max-age=604800' },
  { prefix: '/collectibles/', value: 'public, max-age=604800' },
  { prefix: '/result-journey/', value: 'public, max-age=604800' },
  { prefix: '/brand/', value: 'public, max-age=86400' },
]

const ANALYTICS_PLACEHOLDER = '@@CF_ANALYTICS_TOKEN@@'
const ANALYTICS_TAG_PATTERN = /<script[^>]*data-cf-beacon[^>]*><\/script>\s*/i

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    const assetResponse = await env.ASSETS.fetch(request)
    const response = new Response(assetResponse.body, assetResponse)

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
    return new Response(html, response)
  },
}

function escapeToken(token: string): string {
  return token.replace(/[<>&"']/g, '')
}
