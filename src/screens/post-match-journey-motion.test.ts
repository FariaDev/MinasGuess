import { describe, expect, it } from 'vitest'
import { journeyPostCenter, JOURNEY_POST_LAYOUTS } from './post-match-journey-geometry'
import { buildJourneyCameraTransitions, cameraPoseAt, cameraPoseBetween, routeCameraZoom } from './post-match-journey-motion'

describe('post-match journey motion', () => {
  it('builds a center-to-thread, thread-following and thread-to-center choreography', () => {
    const transitions = buildJourneyCameraTransitions()
    expect(transitions).toHaveLength(JOURNEY_POST_LAYOUTS.length - 1)
    expect(transitions[0]?.departure.from).toEqual(journeyPostCenter(JOURNEY_POST_LAYOUTS[0]!))
    expect(transitions[0]?.departure.to).toEqual(JOURNEY_POST_LAYOUTS[0]!.anchor)
    expect(transitions[0]?.route.a).toEqual(JOURNEY_POST_LAYOUTS[0]!.anchor)
    expect(transitions[0]?.route.b).toEqual(JOURNEY_POST_LAYOUTS[1]!.anchor)
    expect(transitions[0]?.arrival.to).toEqual(journeyPostCenter(JOURNEY_POST_LAYOUTS[1]!))
  })

  it('keeps camera position and zoom continuous with exact endpoints', () => {
    const curve = buildJourneyCameraTransitions()[0]!.route
    const start = cameraPoseAt(curve, 0, 0.8, 0.45)
    const middle = cameraPoseAt(curve, 0.5, 0.8, 0.45)
    const end = cameraPoseAt(curve, 1, 0.8, 0.45)

    expect(start.center).toEqual(curve.a)
    expect(start.zoom).toBe(0.8)
    expect(end.center).toEqual(curve.b)
    expect(end.zoom).toBe(0.45)
    expect(middle.center.x).toBeGreaterThan(Math.min(curve.a.x, curve.b.x))
    expect(middle.center.x).toBeLessThan(Math.max(curve.a.x, curve.b.x))
    expect(middle.zoom).toBeCloseTo(0.625, 5)
  })

  it('keeps the handoff phases continuous and zooms out while following the thread', () => {
    const transition = buildJourneyCameraTransitions()[0]!
    const routeZoom = routeCameraZoom(0.9, 0.75)
    const departureEnd = cameraPoseBetween(transition.departure.from, transition.departure.to, 1, 0.9, routeZoom)
    const routeStart = cameraPoseAt(transition.route, 0, routeZoom, routeZoom)
    const routeEnd = cameraPoseAt(transition.route, 1, routeZoom, routeZoom)
    const arrivalStart = cameraPoseBetween(transition.arrival.from, transition.arrival.to, 0, routeZoom, 0.75)

    expect(departureEnd).toEqual(routeStart)
    expect(routeEnd).toEqual(arrivalStart)
    expect(routeZoom).toBeLessThan(0.75)
  })
})
