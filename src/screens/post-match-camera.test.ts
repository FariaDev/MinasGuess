import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, renderHook } from '@testing-library/react'
import { JOURNEY_WORLD } from './post-match-journey-geometry'
import { fitZoomForViewport, focusZoomForViewport, useJourneyCamera } from './post-match-camera'

describe('fitZoomForViewport', () => {
  it.each([
    { width: 1280, height: 571 },
    { width: 360, height: 554 },
  ])('fits the complete journey world inside a $width × $height viewport', (viewport) => {
    const zoom = fitZoomForViewport(viewport, JOURNEY_WORLD)

    expect(JOURNEY_WORLD.width * zoom).toBeLessThanOrEqual(viewport.width)
    expect(JOURNEY_WORLD.height * zoom).toBeLessThanOrEqual(viewport.height)
  })

  it('keeps a safe fallback when layout dimensions are not available yet', () => {
    expect(fitZoomForViewport({ width: 0, height: 0 }, JOURNEY_WORLD)).toBeGreaterThan(0)
  })

  it('fits a focused sheet in desktop and mobile viewports without fixed zooms', () => {
    const card = { width: 440, height: 520 }
    const desktopZoom = focusZoomForViewport({ width: 1280, height: 800 }, card)
    const mobileZoom = focusZoomForViewport({ width: 360, height: 740 }, card)

    expect(card.width * desktopZoom).toBeLessThanOrEqual(1280 - 32)
    expect(card.height * desktopZoom).toBeLessThanOrEqual(800 - 32)
    expect(card.width * mobileZoom).toBeLessThanOrEqual(360 - 32)
    expect(card.height * mobileZoom).toBeLessThanOrEqual(740 - 32)
    expect(desktopZoom).toBeGreaterThan(mobileZoom)
  })
})

describe('useJourneyCamera', () => {
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('caches the viewport size and animates without per-frame layout reads', async () => {
    const { result, reads } = renderCamera({ width: 800, height: 500 })
    const readsAfterMount = reads.width + reads.height

    act(() => result.current.follow({ x: 2_100, y: 1_200 }, 1))
    act(() => result.current.follow({ x: 1_900, y: 1_100 }, 1))
    act(() => result.current.follow({ x: 2_400, y: 900 }, 1))

    expect(reads.width + reads.height).toBe(readsAfterMount)
    expect(result.current.getViewportSize()).toEqual({ width: 800, height: 500 })
  })

  it('re-clamps through ResizeObserver when the viewport resizes mid-journey', async () => {
    const { result, resize } = renderCamera({ width: 1_200, height: 800 })

    act(() => result.current.follow({ x: JOURNEY_WORLD.width, y: JOURNEY_WORLD.height }, 1))
    const travelingTransform = result.current.getState()

    // width 1200: o canto do mundo ficaria em -3600 → pose travada no limite
    expect(travelingTransform.x).toBe(1_200 - JOURNEY_WORLD.width)

    resize({ width: 4_600, height: 2_600 })
    await act(async () => {})

    // width 4600: mundo centralizado novamente, sem ler layout no caminho do frame
    expect(result.current.getState().x).toBe((4_600 - JOURNEY_WORLD.width) / 2)
    expect(result.current.getViewportSize()).toEqual({ width: 4_600, height: 2_600 })

    // segundo resize: o observer precisa continuar ativo
    resize({ width: 500, height: 900 })
    await act(async () => {})

    expect(result.current.getViewportSize()).toEqual({ width: 500, height: 900 })
    expect(result.current.getState().x).toBe(0)
  })

  it('keeps the last known viewport size while the element is collapsed', async () => {
    const { result, resize } = renderCamera({ width: 900, height: 600 })

    resize({ width: 0, height: 0 })
    await act(async () => {})

    expect(result.current.getViewportSize()).toEqual({ width: 900, height: 600 })
  })
})

type CameraHarness = Readonly<{
  result: { current: ReturnType<typeof useJourneyCamera> }
  reads: { width: number; height: number }
  resize(next: { width: number; height: number }): void
}>

function renderCamera(initialSize: { width: number; height: number }): CameraHarness {
  const reads = { width: 0, height: 0 }
  let size = initialSize
  const viewport = {
    get clientWidth() { reads.width += 1; return size.width },
    get clientHeight() { reads.height += 1; return size.height },
  } as HTMLDivElement
  const world = { style: {} as CSSStyleDeclaration } as HTMLDivElement
  const resizeCallbacks: Array<ResizeObserverCallback> = []

  class ResizeObserverStub {
    constructor(callback: ResizeObserverCallback) { resizeCallbacks.push(callback) }
    observe = vi.fn()
    unobserve = vi.fn()
    disconnect = vi.fn()
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)

  const rendered = renderHook(() => useJourneyCamera(
    { current: viewport },
    { current: world },
    JOURNEY_WORLD,
  ))

  return {
    result: rendered.result,
    reads,
    resize(next) {
      size = next
      // Os callbacks permanecem registrados para os resizes seguintes.
      for (const callback of resizeCallbacks) callback([], {} as ResizeObserver)
    },
  }
}
