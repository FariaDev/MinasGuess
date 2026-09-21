import { useCallback, useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import type { JourneyPoint } from './post-match-journey-geometry'

export type CameraState = Readonly<{ x: number; y: number; zoom: number }>

export type ViewportSize = Readonly<{ width: number; height: number }>

type CameraLimits = Readonly<{
  x: number | Readonly<{ min: number; max: number }>
  y: number | Readonly<{ min: number; max: number }>
}>

export type JourneyCamera = Readonly<{
  getState(): CameraState
  getViewportSize(): ViewportSize
  focus(point: JourneyPoint, zoom?: number, duration?: number): void
  follow(point: JourneyPoint, zoom?: number): void
  fit(duration?: number): void
  panBy(dx: number, dy: number): void
  zoomAt(factor: number, screenX: number, screenY: number): void
  refresh(): void
  cancel(): void
}>

const MIN_ZOOM = 0.06
const MAX_ZOOM = 2.7

export function focusZoomForViewport(
  viewportSize: Readonly<{ width: number; height: number }>,
  cardSize: Readonly<{ width: number; height: number }>,
  padding = 16,
  paddingRatio = 0.94,
): number {
  if (viewportSize.width <= 0 || viewportSize.height <= 0 || cardSize.width <= 0 || cardSize.height <= 0) {
    return MIN_ZOOM
  }
  const availableWidth = Math.max(1, viewportSize.width - padding * 2)
  const availableHeight = Math.max(1, viewportSize.height - padding * 2)
  const zoom = Math.min(availableWidth / cardSize.width, availableHeight / cardSize.height) * paddingRatio
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

export function fitZoomForViewport(
  viewportSize: Readonly<{ width: number; height: number }>,
  worldSize: Readonly<{ width: number; height: number }>,
  paddingRatio = 0.9,
): number {
  if (viewportSize.width <= 0 || viewportSize.height <= 0 || worldSize.width <= 0 || worldSize.height <= 0) {
    return MIN_ZOOM
  }
  const fitZoom = Math.min(
    viewportSize.width / worldSize.width,
    viewportSize.height / worldSize.height,
  ) * paddingRatio
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, fitZoom))
}

export function useJourneyCamera(
  viewportRef: RefObject<HTMLDivElement | null>,
  worldRef: RefObject<HTMLDivElement | null>,
  worldSize: Readonly<{ width: number; height: number }>,
): JourneyCamera {
  const stateRef = useRef<CameraState>({ x: 0, y: 0, zoom: 1 })
  const frameRef = useRef<number | null>(null)
  // The viewport size is cached and kept fresh by ResizeObserver/resize events.
  // Reading clientWidth/clientHeight every frame interleaved with the world
  // transform write can force synchronous layout when style invalidation is
  // pending; reading a cached value keeps animation frames read/write clean.
  const viewportSizeRef = useRef<ViewportSize>({ width: 0, height: 0 })

  const syncViewportSize = useCallback((): boolean => {
    const viewport = viewportRef.current
    if (!viewport) return false
    const width = viewport.clientWidth
    const height = viewport.clientHeight
    // While the viewport is collapsed (0×0), keep the last known size so an
    // in-flight camera animation does not collapse onto degenerate limits.
    if (width <= 0 || height <= 0) return false
    const cached = viewportSizeRef.current
    if (cached.width === width && cached.height === height) return false
    viewportSizeRef.current = { width, height }
    return true
  }, [viewportRef])

  const limits = useCallback((zoom: number): CameraLimits => {
    const { width, height } = viewportSizeRef.current
    const scaledWidth = worldSize.width * zoom
    const scaledHeight = worldSize.height * zoom
    return {
      x: scaledWidth <= width ? (width - scaledWidth) / 2 : { min: width - scaledWidth, max: 0 },
      y: scaledHeight <= height ? (height - scaledHeight) / 2 : { min: height - scaledHeight, max: 0 },
    }
  }, [worldSize])

  const clampTo = useCallback((value: number, axis: 'x' | 'y', limit: CameraLimits): number => {
    const axisLimit = limit[axis]
    if (typeof axisLimit === 'number') return axisLimit
    return Math.min(axisLimit.max, Math.max(axisLimit.min, value))
  }, [])

  const apply = useCallback((next: CameraState) => {
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next.zoom))
    const limit = limits(zoom)
    const state = {
      x: clampTo(next.x, 'x', limit),
      y: clampTo(next.y, 'y', limit),
      zoom,
    }
    stateRef.current = state
    const world = worldRef.current
    if (world) world.style.transform = `translate3d(${state.x}px, ${state.y}px, 0) scale(${state.zoom})`
  }, [clampTo, limits, worldRef])

  const cancel = useCallback(() => {
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current)
      frameRef.current = null
    }
  }, [])

  const targetFor = useCallback((point: JourneyPoint, zoom: number): CameraState => {
    const { width, height } = viewportSizeRef.current
    return {
      x: width / 2 - point.x * zoom,
      y: height / 2 - point.y * zoom,
      zoom,
    }
  }, [])

  const focus = useCallback((point: JourneyPoint, zoom = stateRef.current.zoom, duration = 900) => {
    cancel()
    const start = stateRef.current
    const target = targetFor(point, Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)))
    if (duration <= 0) {
      apply(target)
      return
    }
    const started = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration)
      const eased = ease(progress)
      apply({
        x: start.x + (target.x - start.x) * eased,
        y: start.y + (target.y - start.y) * eased,
        zoom: start.zoom + (target.zoom - start.zoom) * eased,
      })
      if (progress < 1) frameRef.current = window.requestAnimationFrame(tick)
      else frameRef.current = null
    }
    frameRef.current = window.requestAnimationFrame(tick)
  }, [apply, cancel, targetFor])

  const follow = useCallback((point: JourneyPoint, zoom = stateRef.current.zoom) => {
    apply(targetFor(point, zoom))
  }, [apply, targetFor])

  const fit = useCallback((duration = 1100) => {
    const fitZoom = fitZoomForViewport(viewportSizeRef.current, worldSize)
    focus({ x: worldSize.width / 2, y: worldSize.height / 2 }, fitZoom, duration)
  }, [focus, worldSize])

  const panBy = useCallback((dx: number, dy: number) => {
    cancel()
    const state = stateRef.current
    apply({ x: state.x + dx, y: state.y + dy, zoom: state.zoom })
  }, [apply, cancel])

  const zoomAt = useCallback((factor: number, screenX: number, screenY: number) => {
    cancel()
    const state = stateRef.current
    const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, state.zoom * factor))
    const worldX = (screenX - state.x) / state.zoom
    const worldY = (screenY - state.y) / state.zoom
    apply({ x: screenX - worldX * nextZoom, y: screenY - worldY * nextZoom, zoom: nextZoom })
  }, [apply, cancel])

  const refresh = useCallback(() => apply(stateRef.current), [apply])

  useEffect(() => {
    syncViewportSize()
    refresh()
    const viewport = viewportRef.current
    const handleResize = () => {
      syncViewportSize()
      refresh()
    }
    window.addEventListener('resize', handleResize)
    let observer: ResizeObserver | null = null
    if (viewport && typeof ResizeObserver === 'function') {
      observer = new ResizeObserver(() => {
        if (!syncViewportSize()) return
        refresh()
      })
      observer.observe(viewport)
    }
    return () => {
      window.removeEventListener('resize', handleResize)
      observer?.disconnect()
      cancel()
    }
  }, [cancel, refresh, syncViewportSize, viewportRef])

  return useMemo(() => ({
    getState: () => stateRef.current,
    getViewportSize: () => viewportSizeRef.current,
    focus,
    follow,
    fit,
    panBy,
    zoomAt,
    refresh,
    cancel,
  }), [cancel, fit, focus, follow, panBy, refresh, zoomAt])
}

function ease(value: number): number {
  return value < 0.5 ? 4 * value ** 3 : 1 - ((-2 * value + 2) ** 3) / 2
}
