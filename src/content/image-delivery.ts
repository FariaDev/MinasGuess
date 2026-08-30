import type { ClueMedia, ImagePrefetchRequest, ResponsiveSource } from './asset-loader'

export type ImageDeliveryFormat = 'avif' | 'webp'

export function imageSourcesWithinCap(media: ClueMedia, widthCap: number | null): ClueMedia['sources'] {
  if (widthCap === null) return media.sources
  const withinCap = media.sources.filter((source) => source.width <= widthCap)
  if (withinCap.length > 0) return withinCap
  const smallestWidth = Math.min(...media.sources.map((source) => source.width))
  return media.sources.filter((source) => source.width === smallestWidth)
}

export function imageSourceSet(media: ClueMedia, widthCap: number | null, format: ImageDeliveryFormat): string {
  return sourcesForFormat(media, widthCap, format)
    .map((source) => `${source.src} ${source.width}w`)
    .join(', ')
}

export function imagePrefetchRequest(
  media: ClueMedia,
  widthCap: number | null,
  sizes: string,
  format: ImageDeliveryFormat,
): ImagePrefetchRequest {
  const candidates = sourcesForFormat(media, widthCap, format)
  return {
    src: candidates.at(-1)?.src ?? media.fallback,
    srcSet: candidates.map((source) => `${source.src} ${source.width}w`).join(', '),
    sizes,
  }
}

export function preferredImageUrl(
  media: ClueMedia,
  preferredWidth: number,
  format: ImageDeliveryFormat,
): string {
  const candidates = media.sources.filter((source) => source.type === mimeFor(format))
  return [...candidates]
    .sort((first, second) => Math.abs(first.width - preferredWidth) - Math.abs(second.width - preferredWidth))[0]?.src
    ?? media.fallback
}

function sourcesForFormat(media: ClueMedia, widthCap: number | null, format: ImageDeliveryFormat): readonly ResponsiveSource[] {
  return imageSourcesWithinCap(media, widthCap).filter((source) => source.type === mimeFor(format))
}

function mimeFor(format: ImageDeliveryFormat): ResponsiveSource['type'] {
  return format === 'avif' ? 'image/avif' : 'image/webp'
}
