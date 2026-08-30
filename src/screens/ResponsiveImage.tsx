import type { CSSProperties, ImgHTMLAttributes } from 'react'
import { useNetworkPolicy } from '../app/network-policy'
import type { ClueMedia } from '../content/asset-loader'
import { imageSourceSet } from '../content/image-delivery'

type ResponsiveImageProps = Readonly<{
  media: ClueMedia
  alt?: string
  objectPosition?: string
  sizes: string
  preferredFormat?: 'avif' | 'webp'
  loading?: ImgHTMLAttributes<HTMLImageElement>['loading']
  fetchPriority?: ImgHTMLAttributes<HTMLImageElement>['fetchPriority']
  decoding?: ImgHTMLAttributes<HTMLImageElement>['decoding']
  onLoad?: ImgHTMLAttributes<HTMLImageElement>['onLoad']
  onError?: ImgHTMLAttributes<HTMLImageElement>['onError']
}>

export function ResponsiveImage({ media, alt = media.alt, objectPosition = '50% 50%', sizes, preferredFormat = 'avif', loading = 'lazy', fetchPriority = 'auto', decoding = 'async', onLoad, onError }: ResponsiveImageProps) {
  const policy = useNetworkPolicy()
  const avif = imageSourceSet(media, policy.imageWidthCap, 'avif')
  const webp = imageSourceSet(media, policy.imageWidthCap, 'webp')
  const style = { '--object-position': objectPosition, backgroundColor: media.dominantColor } as CSSProperties
  const sources = preferredFormat === 'webp'
    ? [<source key="webp" type="image/webp" srcSet={webp} sizes={sizes} />, <source key="avif" type="image/avif" srcSet={avif} sizes={sizes} />]
    : [<source key="avif" type="image/avif" srcSet={avif} sizes={sizes} />, <source key="webp" type="image/webp" srcSet={webp} sizes={sizes} />]
  return <picture data-network-tier={policy.tier}>{sources}<img
    alt={alt}
    decoding={decoding}
    fetchPriority={fetchPriority}
    height={media.height}
    loading={loading}
    onError={onError}
    onLoad={onLoad}
    src={media.fallback}
    style={style}
    width={media.width}
  /></picture>
}
