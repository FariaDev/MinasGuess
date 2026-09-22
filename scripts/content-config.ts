export const VARIANT_WIDTHS = [480, 720, 960, 1280] as const
export const AVIF_QUALITY = 55
export const AVIF_QUALITY_CONSTRAINED = 48
export const WEBP_QUALITY = 78
export const ROUTE_GALLERY_ASSET_IDS = new Set([
  'caxambu-1',
  'goncalves-1',
  'passa-quatro-1',
  'conceicao-dos-ouros-2',
  'capitolio-1',
])
export const ROUTE_GALLERY_AVIF_QUALITY = 46
export const ROUTE_GALLERY_WEBP_QUALITY = 80
export const FALLBACK_WIDTH = 960
export const FALLBACK_QUALITY = 84
export const AVIF_EFFORT = 4

export function avifQualityFor(assetId: string, width: number): number {
  if (ROUTE_GALLERY_ASSET_IDS.has(assetId)) return ROUTE_GALLERY_AVIF_QUALITY
  if (width === 480) return AVIF_QUALITY_CONSTRAINED
  return AVIF_QUALITY
}

export function webpQualityFor(assetId: string): number {
  return ROUTE_GALLERY_ASSET_IDS.has(assetId) ? ROUTE_GALLERY_WEBP_QUALITY : WEBP_QUALITY
}
