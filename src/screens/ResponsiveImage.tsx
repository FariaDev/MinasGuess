import type { CSSProperties, ImgHTMLAttributes } from 'react'
import type { ClueMedia } from '../content/asset-loader'

type ResponsiveImageProps = Readonly<{
  media: ClueMedia
  alt?: string
  objectPosition?: string
  sizes: string
  preferredFormat?: 'avif' | 'webp'
  loading?: ImgHTMLAttributes<HTMLImageElement>['loading']
  fetchPriority?: ImgHTMLAttributes<HTMLImageElement>['fetchPriority']
}>

export function ResponsiveImage({ media, alt = media.alt, objectPosition = '50% 50%', sizes, preferredFormat = 'avif', loading = 'lazy', fetchPriority = 'auto' }: ResponsiveImageProps) {
  const avif = media.sources.filter((source) => source.type === 'image/avif').map((source) => `${source.src} ${source.width}w`).join(', ')
  const webp = media.sources.filter((source) => source.type === 'image/webp').map((source) => `${source.src} ${source.width}w`).join(', ')
  const style = { '--object-position': objectPosition } as CSSProperties
  const sources = preferredFormat === 'webp'
    ? [<source key="webp" type="image/webp" srcSet={webp} sizes={sizes} />, <source key="avif" type="image/avif" srcSet={avif} sizes={sizes} />]
    : [<source key="avif" type="image/avif" srcSet={avif} sizes={sizes} />, <source key="webp" type="image/webp" srcSet={webp} sizes={sizes} />]
  return <picture>{sources}<img src={media.fallback} alt={alt} style={style} loading={loading} fetchPriority={fetchPriority} decoding="async" /></picture>
}
