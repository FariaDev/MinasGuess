import { useLayoutEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes } from 'react'
import type { FetimonId, FetimonPlacement } from '../collectibles/catalog'
import type { ClueMedia } from '../content/asset-loader'
import { FetimonOverlay } from './FetimonOverlay'
import { ResponsiveImage } from './ResponsiveImage'
import { calculateCoverPlane, type PhotoPlane } from './photo-geometry'
import styles from './ClueScene.module.css'

export function ClueScene({ media, objectPosition, sizes, loading, fetchPriority, placement, onDiscoverFetimon, onAfterKeyboardDiscover, interactionLocked = false }: Readonly<{
  media: ClueMedia
  objectPosition?: string
  sizes: string
  loading?: ImgHTMLAttributes<HTMLImageElement>['loading']
  fetchPriority?: ImgHTMLAttributes<HTMLImageElement>['fetchPriority']
  placement: FetimonPlacement | null
  onDiscoverFetimon: (id: FetimonId) => void
  onAfterKeyboardDiscover?: () => void
  interactionLocked?: boolean
}>) {
  const sceneRef = useRef<HTMLDivElement>(null)
  const [photoPlane, setPhotoPlane] = useState<PhotoPlane | null>(null)

  useLayoutEffect(() => {
    const scene = sceneRef.current
    if (!scene || !placement || typeof ResizeObserver === 'undefined') return

    const updatePlane = () => {
      const { width, height } = scene.getBoundingClientRect()
      if (width <= 0 || height <= 0) return
      setPhotoPlane(calculateCoverPlane({
        containerWidth: width,
        containerHeight: height,
        sourceWidth: media.width,
        sourceHeight: media.height,
        objectPosition,
      }))
    }

    updatePlane()
    const observer = new ResizeObserver(updatePlane)
    observer.observe(scene)
    return () => observer.disconnect()
  }, [media.height, media.width, objectPosition, placement])

  return <div className={styles.scene} data-testid="clue-scene" ref={sceneRef}>
    <ResponsiveImage
      media={media}
      objectPosition={objectPosition}
      sizes={sizes}
      loading={loading}
      fetchPriority={fetchPriority}
    />
    {placement ? <div
      className={styles.photoPlane}
      data-testid="fetimon-photo-plane"
      style={photoPlane ? {
        left: photoPlane.left,
        top: photoPlane.top,
        width: photoPlane.width,
        height: photoPlane.height,
      } as CSSProperties : undefined}
    >
      <FetimonOverlay
        placement={placement}
        onDiscoverFetimon={onDiscoverFetimon}
        onAfterKeyboardDiscover={onAfterKeyboardDiscover}
        interactionLocked={interactionLocked}
      />
    </div> : null}
  </div>
}
