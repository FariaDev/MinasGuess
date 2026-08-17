import type { CSSProperties, ImgHTMLAttributes } from 'react'
import type { ClueMedia } from '../content/asset-loader'

type ResponsiveImageProps = Readonly<{
  media: ClueMedia
  alt?: string
  objectPosition?: string
  sizes: string
  loading?: ImgHTMLAttributes<HTMLImageElement>['loading']
  fetchPriority?: ImgHTMLAttributes<HTMLImageElement>['fetchPriority']
}>

export function ResponsiveImage({ media, alt = media.alt, objectPosition = '50% 50%', sizes, loading = 'lazy', fetchPriority = 'auto' }: ResponsiveImageProps) {
  const avif = media.sources.filter((source) => source.type === 'image/avif').map((source) => `${source.src} ${source.width}w`).join(', ')
  const webp = media.sources.filter((source) => source.type === 'image/webp').map((source) => `${source.src} ${source.width}w`).join(', ')
  const style = { '--object-position': objectPosition } as CSSProperties
  return <picture><source type="image/avif" srcSet={avif} sizes={sizes} /><source type="image/webp" srcSet={webp} sizes={sizes} /><img src={media.fallback} alt={alt} style={style} loading={loading} fetchPriority={fetchPriority} decoding="async" /></picture>
}
