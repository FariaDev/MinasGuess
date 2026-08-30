import type { ContentAsset, ContentManifest } from './schema'
import { imagePrefetchRequest, type ImageDeliveryFormat } from './image-delivery'

export type ResponsiveSource = Readonly<{ src: string; type: 'image/avif' | 'image/webp'; width: number; bytes?: number }>

export type ClueMedia = Readonly<{
  assetId: string
  alt: string
  fallback: string
  width: number
  height: number
  dominantColor: string
  sources: readonly ResponsiveSource[]
}>

export type ImagePrefetchRequest = Readonly<{
  src: string
  srcSet: string
  sizes: string
}>

export interface ImagePrefetcher {
  preload(request: ImagePrefetchRequest): void
}

const CLUE_IMAGE_SIZES = '(max-width: 62rem) 100vw, 70vw'

function assetFor(manifest: ContentManifest, cityId: string, imageOrder: number): ContentAsset {
  const city = manifest.cities.find((candidate) => candidate.id === cityId)
  const imageId = city?.imageIds[imageOrder]
  const asset = manifest.assets.find((candidate) => candidate.id === imageId)

  if (!asset) throw new Error(`Unknown clue image: city=${cityId}, order=${imageOrder}`)
  return asset
}

export function currentClueMedia(manifest: ContentManifest, cityId: string, imageOrder = 0): ClueMedia {
  const asset = assetFor(manifest, cityId, imageOrder)
  return mediaFromAsset(asset)
}

export function mediaFromAsset(asset: ContentAsset): ClueMedia {
  const sources = asset.variants.flatMap((variant) => [
    { src: variant.avif, type: 'image/avif' as const, width: variant.width, bytes: variant.bytes.avif },
    { src: variant.webp, type: 'image/webp' as const, width: variant.width, bytes: variant.bytes.webp },
  ])

  return {
    assetId: asset.id,
    alt: asset.alt,
    fallback: asset.fallback.src,
    width: asset.width,
    height: asset.height,
    dominantColor: asset.dominantColor,
    sources,
  }
}

export function prefetchNextLikelyClue(
  manifest: ContentManifest,
  nextCityId: string,
  prefetcher: ImagePrefetcher,
  imageOrder = 0,
  widthCap: number | null = null,
  format: ImageDeliveryFormat = 'avif',
): void {
  prefetcher.preload(imagePrefetchRequest(currentClueMedia(manifest, nextCityId, imageOrder), widthCap, CLUE_IMAGE_SIZES, format))
}

export { CLUE_IMAGE_SIZES }
