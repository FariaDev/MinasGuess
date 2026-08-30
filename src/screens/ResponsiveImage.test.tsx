import { describe, expect, it } from 'vitest'
import type { ClueMedia } from '../content/asset-loader'
import { imagePrefetchRequest, imageSourcesWithinCap, preferredImageUrl } from '../content/image-delivery'

const media: ClueMedia = {
  assetId: 'test',
  alt: 'Teste',
  fallback: '/fallback.jpg',
  width: 1280,
  height: 1000,
  dominantColor: '#24382f',
  sources: [480, 720, 960].flatMap((width) => [
    { src: `/${width}.avif`, type: 'image/avif' as const, width },
    { src: `/${width}.webp`, type: 'image/webp' as const, width },
  ]),
}

describe('image delivery policy', () => {
  it('keeps the full responsive set on a normal connection', () => {
    expect(imageSourcesWithinCap(media, null)).toHaveLength(6)
  })

  it('offers only the light candidate on a constrained connection', () => {
    expect(imageSourcesWithinCap(media, 480).map((source) => source.src)).toEqual(['/480.avif', '/480.webp'])
  })

  it('falls back to the smallest candidate when the cap is below the manifest', () => {
    expect(imageSourcesWithinCap(media, 320).map((source) => source.width)).toEqual([480, 480])
  })

  it('uses WebP for prefetch when AVIF is unavailable', () => {
    expect(imagePrefetchRequest(media, 480, '100vw', 'webp')).toEqual({
      src: '/480.webp',
      srcSet: '/480.webp 480w',
      sizes: '100vw',
    })
  })

  it.each([
    ['avif', 720],
    ['webp', 480],
  ] as const)('uses the same %s candidate for prefetch and offline delivery', (format, width) => {
    expect(imagePrefetchRequest(media, width, '100vw', format).src)
      .toBe(preferredImageUrl(media, width, format))
  })
})
