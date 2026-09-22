/**
 * Brand assets are served from long-lived cache, so every brand URL carries
 * this version. Bump it whenever any file under `public/brand/` is replaced
 * (keep `index.html`, `public/site.webmanifest`, `public/ai-catalog.json`
 * and `public/.well-known/ai-catalog.json` in sync).
 */
export const BRAND_ASSET_VERSION = '6'

export function brandAsset(path: string): string {
  return `${path}?v=${BRAND_ASSET_VERSION}`
}

export const BRAND_NAVBAR_LOCKUP = {
  png: brandAsset('/brand/minasguess-navbar-512.png'),
  webp: brandAsset('/brand/minasguess-navbar-512.webp'),
  pngSmall: brandAsset('/brand/minasguess-navbar-256.png'),
  webpSmall: brandAsset('/brand/minasguess-navbar-256.webp'),
  width: 512,
  height: 154,
} as const
