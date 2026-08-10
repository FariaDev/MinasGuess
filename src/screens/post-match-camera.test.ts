import { describe, expect, it } from 'vitest'
import { JOURNEY_WORLD } from './post-match-journey-geometry'
import { fitZoomForViewport, focusZoomForViewport } from './post-match-camera'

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
