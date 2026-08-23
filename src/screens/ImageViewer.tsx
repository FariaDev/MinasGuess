import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent as ReactPointerEvent, type WheelEvent } from 'react'
import type { FetimonPlacement } from '../collectibles/catalog'
import type { DiscoverFetimon, FetimonDiscoveryFeedback } from '../collectibles/fetimon-feedback'
import type { ClueMedia } from '../content/asset-loader'
import { FetimonOverlay } from './FetimonOverlay'
import { FetimonFeedback } from './FetimonFeedback'
import styles from './ImageViewer.module.css'

export type ImageCredit = Readonly<{
  sourceName: string
  licenseName: string
  licenseUrl: string | null
  sourceUrl: string
}>

const MIN_SCALE = 1
const MAX_SCALE = 4
const ZOOM_STEP = 0.5

type Point = Readonly<{ x: number; y: number }>
type Gesture =
  | Readonly<{ kind: 'pan'; pointerId: number; start: Point; origin: Point }>
  | Readonly<{ kind: 'pinch'; distance: number; scale: number }>
  | null

export function ImageViewer({ media, credit, revealSource, placement, onDiscoverFetimon, onClose, interactionLocked = false, title = 'Imagem da pista', ariaLabel = 'Imagem da pista em tela cheia' }: Readonly<{
  media: ClueMedia
  credit: ImageCredit
  revealSource: boolean
  placement: FetimonPlacement | null
  onDiscoverFetimon: DiscoverFetimon
  onClose: () => void
  interactionLocked?: boolean
  title?: string
  ariaLabel?: string
}>) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const pointersRef = useRef(new Map<number, Point>())
  const gestureRef = useRef<Gesture>(null)
  const [scale, setScale] = useState(MIN_SCALE)
  const [offset, setOffset] = useState<Point>({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [feedback, setFeedback] = useState<FetimonDiscoveryFeedback | null>(null)
  const imageSource = largestImageSource(media)
  const clearFeedback = useCallback(() => setFeedback(null), [])

  useEffect(() => {
    const dialog = dialogRef.current
    const previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    if (dialog && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
    }
    return () => {
      if (dialog?.open && typeof dialog.close === 'function') dialog.close()
      document.documentElement.style.overflow = previousOverflow
    }
  }, [])

  const constrainOffset = (point: Point, nextScale = scale): Point => {
    const viewport = viewportRef.current?.getBoundingClientRect()
    if (!viewport || nextScale <= MIN_SCALE) return { x: 0, y: 0 }
    const maxX = viewport.width * (nextScale - 1) / 2
    const maxY = viewport.height * (nextScale - 1) / 2
    return {
      x: clamp(point.x, -maxX, maxX),
      y: clamp(point.y, -maxY, maxY),
    }
  }

  const applyScale = (value: number) => {
    const nextScale = clamp(value, MIN_SCALE, MAX_SCALE)
    setScale(nextScale)
    setOffset((current) => constrainOffset(current, nextScale))
  }

  const resetView = () => {
    setScale(MIN_SCALE)
    setOffset({ x: 0, y: 0 })
  }

  const beginGesture = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const points = [...pointersRef.current.values()]
    if (points.length >= 2) {
      gestureRef.current = { kind: 'pinch', distance: distance(points[0]!, points[1]!), scale }
    } else {
      gestureRef.current = {
        kind: 'pan',
        pointerId: event.pointerId,
        start: { x: event.clientX, y: event.clientY },
        origin: offset,
      }
    }
    setDragging(true)
  }

  const moveGesture = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(event.pointerId)) return
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const points = [...pointersRef.current.values()]
    const gesture = gestureRef.current
    if (points.length >= 2) {
      if (!gesture || gesture.kind !== 'pinch') {
        gestureRef.current = { kind: 'pinch', distance: distance(points[0]!, points[1]!), scale }
        return
      }
      const startDistance = Math.max(1, gesture.distance)
      applyScale(gesture.scale * distance(points[0]!, points[1]!) / startDistance)
      return
    }
    if (gesture?.kind === 'pan' && gesture.pointerId === event.pointerId && scale > MIN_SCALE) {
      setOffset(constrainOffset({
        x: gesture.origin.x + event.clientX - gesture.start.x,
        y: gesture.origin.y + event.clientY - gesture.start.y,
      }))
    }
  }

  const endGesture = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId)
    const remaining = [...pointersRef.current.entries()]
    if (remaining.length === 1) {
      const [pointerId, point] = remaining[0]!
      gestureRef.current = { kind: 'pan', pointerId, start: point, origin: offset }
    } else if (remaining.length === 0) {
      gestureRef.current = null
      setDragging(false)
    }
  }

  const handleWheel = (event: WheelEvent<HTMLDivElement>) => {
    if (scale <= MIN_SCALE) return
    event.preventDefault()
    setOffset((current) => constrainOffset({
      x: current.x - event.deltaX,
      y: current.y - event.deltaY,
    }))
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const movement = {
      ArrowUp: { x: 0, y: 80 },
      ArrowDown: { x: 0, y: -80 },
      ArrowLeft: { x: 80, y: 0 },
      ArrowRight: { x: -80, y: 0 },
    }[event.key]
    if (!movement || scale <= MIN_SCALE) return
    event.preventDefault()
    setOffset((current) => constrainOffset({ x: current.x + movement.x, y: current.y + movement.y }))
  }

  return <dialog
    aria-label={ariaLabel}
    className={styles.dialog}
    data-testid="image-viewer"
    onCancel={(event) => { event.preventDefault(); onClose() }}
    ref={dialogRef}
  >
    <header className={styles.toolbar}>
      <div>
        <strong>{title}</strong>
        <span>Role ou arraste para explorar quando houver zoom.</span>
      </div>
      <div className={styles.zoomControls} aria-label="Controles de zoom">
        <button aria-label="Diminuir zoom" disabled={scale <= MIN_SCALE} onClick={() => applyScale(scale - ZOOM_STEP)}>−</button>
        <button aria-label="Restaurar zoom" className={styles.zoomValue} onClick={resetView}>{Math.round(scale * 100)}%</button>
        <button aria-label="Aumentar zoom" disabled={scale >= MAX_SCALE} onClick={() => applyScale(scale + ZOOM_STEP)}>+</button>
      </div>
      <button autoFocus aria-label="Fechar imagem em tela cheia" className={styles.closeButton} onClick={onClose}>Fechar</button>
    </header>

    <div
      aria-label="Imagem ampliada; role, arraste ou use as setas para explorar"
      className={`${styles.viewport} ${dragging ? styles.dragging : ''}`}
      data-testid="image-viewer-viewport"
      data-zoomed={scale > MIN_SCALE ? 'true' : undefined}
      onDoubleClick={() => scale > MIN_SCALE ? resetView() : applyScale(2)}
      onKeyDown={handleKeyDown}
      onPointerCancel={endGesture}
      onPointerDown={beginGesture}
      onPointerMove={moveGesture}
      onPointerUp={endGesture}
      onWheel={handleWheel}
      ref={viewportRef}
      tabIndex={0}
    >
      <div
        className={styles.imageScene}
        data-testid="image-viewer-scene"
        style={{
          '--scene-ratio': media.width / media.height,
          aspectRatio: `${media.width} / ${media.height}`,
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
        } as CSSProperties}
      >
        <img alt={media.alt} draggable="false" src={imageSource} />
        <FetimonOverlay
          placement={placement}
          onDiscoverFetimon={(id) => {
            const result = onDiscoverFetimon(id)
            setFeedback(result && !result.freeHint ? result : null)
            return result
          }}
          onAfterKeyboardDiscover={() => viewportRef.current?.focus()}
          interactionLocked={interactionLocked}
        />
      </div>
      {feedback && placement ? <div className={styles.feedbackLayer}>
        <FetimonFeedback
          feedback={feedback}
          placement={placement}
          surface="viewer"
          onDone={clearFeedback}
        />
      </div> : null}
    </div>

    <footer className={styles.credit} data-testid="image-viewer-credit">
      {revealSource
        ? <a href={credit.sourceUrl} rel="noreferrer" target="_blank">Fonte: {credit.sourceName}</a>
        : <span>Fonte: {credit.sourceName}</span>}
      <span aria-hidden="true">·</span>
      {credit.licenseUrl
        ? <a href={credit.licenseUrl} rel="noreferrer" target="_blank">{credit.licenseName}</a>
        : <span>{credit.licenseName}</span>}
    </footer>
  </dialog>
}

function largestImageSource(media: ClueMedia): string {
  const webpSources = media.sources.filter((source) => source.type === 'image/webp')
  return webpSources.sort((left, right) => right.width - left.width)[0]?.src ?? media.fallback
}

function distance(first: Point, second: Point): number {
  return Math.hypot(second.x - first.x, second.y - first.y)
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value))
}
