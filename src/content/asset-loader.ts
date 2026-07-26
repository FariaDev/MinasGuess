import type { ContentAsset, ContentManifest } from './schema'

export type ResponsiveSource = Readonly<{ src: string; type: 'image/avif' | 'image/webp'; width: number }>

export type ClueMedia = Readonly<{
  alt: string
  fallback: string
  sources: readonly ResponsiveSource[]
}>

export interface ImagePrefetcher {
  preload(url: string): void
}

function assetFor(manifest: ContentManifest, cityId: string, imageOrder: number): ContentAsset {
  const city = manifest.cities.find((candidate) => candidate.id === cityId)
  const imageId = city?.imageIds[imageOrder]
  const asset = manifest.assets.find((candidate) => candidate.id === imageId)

  if (!asset) throw new Error(`Unknown clue image: city=${cityId}, order=${imageOrder}`)
  return asset
}

export function currentClueMedia(manifest: ContentManifest, cityId: string, imageOrder = 0): ClueMedia {
  const asset = assetFor(manifest, cityId, imageOrder)
  const sources = asset.variants.flatMap((variant) => [
    { src: variant.avif, type: 'image/avif' as const, width: variant.width },
    { src: variant.webp, type: 'image/webp' as const, width: variant.width },
  ])

  return { alt: asset.alt, fallback: asset.fallback.src, sources }
}

export function prefetchNextLikelyClue(manifest: ContentManifest, nextCityId: string, prefetcher: ImagePrefetcher): void {
  const asset = assetFor(manifest, nextCityId, 0)
  const largestVariant = asset.variants.at(-1)

  prefetcher.preload(largestVariant?.avif ?? asset.fallback.src)
}
