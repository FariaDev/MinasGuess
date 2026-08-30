import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties, type ImgHTMLAttributes } from 'react'
import type { FetimonPlacement } from '../collectibles/catalog'
import type { DiscoverFetimon, FetimonDiscoveryFeedback } from '../collectibles/fetimon-feedback'
import type { ClueMedia } from '../content/asset-loader'
import { waitForImageDecode } from '../content/image-ready'
import { FetimonOverlay } from './FetimonOverlay'
import { FetimonFeedback } from './FetimonFeedback'
import { ResponsiveImage } from './ResponsiveImage'
import { calculateCoverPlane, type PhotoPlane } from './photo-geometry'
import styles from './ClueScene.module.css'

export function ClueScene({ media, objectPosition, sizes, loading, fetchPriority, placement, onDiscoverFetimon, onAfterKeyboardDiscover, onImageLoad, interactionLocked = false }: Readonly<{
  media: ClueMedia
  objectPosition?: string
  sizes: string
  loading?: ImgHTMLAttributes<HTMLImageElement>['loading']
  fetchPriority?: ImgHTMLAttributes<HTMLImageElement>['fetchPriority']
  placement: FetimonPlacement | null
  onDiscoverFetimon: DiscoverFetimon
  onAfterKeyboardDiscover?: () => void
  onImageLoad?: (assetId: string) => void
  interactionLocked?: boolean
}>) {
  const sceneRef = useRef<HTMLDivElement>(null)
  const [photoPlane, setPhotoPlane] = useState<PhotoPlane | null>(null)
  const [imageState, setImageState] = useState<Readonly<{ assetId: string; attempt: number; failed: boolean }>>({
    assetId: media.assetId,
    attempt: 0,
    failed: false,
  })
  const [feedbackState, setFeedbackState] = useState<Readonly<{
    assetId: string
    feedback: FetimonDiscoveryFeedback
  }> | null>(null)
  const feedback = feedbackState?.assetId === media.assetId ? feedbackState.feedback : null
  const clearFeedback = useCallback(() => setFeedbackState(null), [])

  const currentImageState = imageState.assetId === media.assetId
    ? imageState
    : { assetId: media.assetId, attempt: 0, failed: false }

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
      key={`${media.assetId}:${currentImageState.attempt}`}
      media={media}
      objectPosition={objectPosition}
      sizes={sizes}
      loading={loading}
      fetchPriority={fetchPriority}
      onError={() => setImageState({ ...currentImageState, failed: true })}
      onLoad={(event) => {
        setImageState({ ...currentImageState, failed: false })
        void waitForImageDecode(event.currentTarget).then(() => onImageLoad?.(media.assetId))
      }}
    />
    {currentImageState.failed ? <div className={styles.imageError} role="alert">
      <strong>A fotografia não chegou.</strong>
      <span>Confira a conexão e tente novamente.</span>
      <button type="button" onClick={() => {
        setImageState({ assetId: media.assetId, attempt: currentImageState.attempt + 1, failed: false })
      }}>Tentar novamente</button>
    </div> : null}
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
        onDiscoverFetimon={(id) => {
          const result = onDiscoverFetimon(id)
          setFeedbackState(result && !result.freeHint ? { assetId: media.assetId, feedback: result } : null)
          return result
        }}
        onAfterKeyboardDiscover={onAfterKeyboardDiscover}
        interactionLocked={interactionLocked}
      />
      {feedback ? <FetimonFeedback
        feedback={feedback}
        placement={placement}
        surface="clue"
        onDone={clearFeedback}
      /> : null}
    </div> : null}
  </div>
}
