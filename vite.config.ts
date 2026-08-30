import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { sites } from './build/sites-vite-plugin.js'

// https://vite.dev/config/
export default defineConfig(async ({ mode, command }) => {
  const siteUrl = normalizeSiteUrl(loadEnv(mode, process.cwd(), '').VITE_SITE_URL)
  const cloudflare = command === 'build'
    ? (await import('@cloudflare/vite-plugin')).cloudflare
    : null

  return {
    build: {
      manifest: true,
    },
    plugins: [
      react(),
      ...(cloudflare
        ? [
          sites(),
          cloudflare({
            viteEnvironment: { name: 'server' },
            config: {
              main: './worker/index.ts',
              compatibility_flags: ['nodejs_compat'],
              assets: {
                directory: './dist/client',
                binding: 'ASSETS',
                not_found_handling: 'single-page-application',
                // The Worker owns cache headers and strips/injects the optional
                // analytics token. Without this, matching static assets bypass
                // worker/index.ts entirely in production.
                run_worker_first: true,
              },
            },
          }),
        ]
        : []),
      {
        name: 'minasguess-production-metadata',
        transformIndexHtml(html: string) {
          if (!siteUrl) return html
          const analyticsTag = `    <script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "@@CF_ANALYTICS_TOKEN@@"}'></script>`
          return html
            .replace('    <title>', `${analyticsTag}\n    <link rel="canonical" href="${siteUrl}/" />\n    <meta property="og:url" content="${siteUrl}/" />\n    <title>`)
            .replaceAll('content="/brand/minasguess-og-v2.png"', `content="${siteUrl}/brand/minasguess-og-v2.png"`)
        },
      },
    ],
    test: {
      environment: 'jsdom',
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['./src/test/setup.ts'],
      css: true,
    },
  }
})

function normalizeSiteUrl(value: string | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:') throw new Error('production URL must use HTTPS')
    return url.toString().replace(/\/$/, '')
  } catch {
    throw new Error('VITE_SITE_URL must be a valid absolute HTTPS URL')
  }
}
