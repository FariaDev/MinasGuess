import { loadEnv, type Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { sites } from './build/sites-vite-plugin.js'
import { createHomeImagePreloadScript, inlineStylesheetLinks } from './build/home-html-optimizations.js'

type LandingManifestForPreload = Readonly<{
  clues: readonly Readonly<{
    variants: readonly Readonly<{ avif: string; width: number }>[]
  }>[]
}>

const landingManifest = JSON.parse(readFileSync(resolve(process.cwd(), 'src/content/generated/landing-manifest.json'), 'utf8')) as LandingManifestForPreload
const firstHomeClue = landingManifest.clues[0]
if (!firstHomeClue || firstHomeClue.variants.length === 0) {
  throw new Error('The generated landing manifest must include a first Home clue with AVIF variants')
}
const firstHomeClueSrcSet = firstHomeClue.variants.map(({ avif, width }) => `${avif} ${width}w`).join(', ')
const homeImagePreloadScript = createHomeImagePreloadScript(firstHomeClueSrcSet)
const homeImagePreloadPlugin: Plugin = {
  name: 'minasguess-home-image-preload',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      if (!html.includes('</head>')) throw new Error('Could not add the Home image preload to index.html')
      return html.replace('</head>', `    <script id="minasguess-home-image-preload">${homeImagePreloadScript}</script>\n  </head>`)
    },
  },
}
const inlineInitialCssPlugin: Plugin = {
  name: 'minasguess-inline-initial-css',
  apply: 'build',
  enforce: 'post',
  generateBundle(_options, bundle) {
    const htmlAsset = bundle['index.html']
    if (!htmlAsset || htmlAsset.type !== 'asset') return
    const html = typeof htmlAsset.source === 'string'
      ? htmlAsset.source
      : new TextDecoder().decode(htmlAsset.source)
    htmlAsset.source = inlineStylesheetLinks(html, bundle)
  },
}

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
      homeImagePreloadPlugin,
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
      inlineInitialCssPlugin,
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
