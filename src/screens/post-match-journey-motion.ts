import { buildJourneyCurves, cubicPoint, journeyPostCenter, JOURNEY_POST_LAYOUTS, type JourneyCurve, type JourneyPoint, type JourneyPostLayout } from './post-match-journey-geometry'

export type JourneyCameraPose = Readonly<{
  center: JourneyPoint
  zoom: number
}>

export type JourneyCameraTransition = Readonly<{
  departure: Readonly<{ from: JourneyPoint; to: JourneyPoint }>
  route: JourneyCurve
  arrival: Readonly<{ from: JourneyPoint; to: JourneyPoint }>
}>

export function buildJourneyCameraTransitions(
  layouts: readonly JourneyPostLayout[] = JOURNEY_POST_LAYOUTS,
): readonly JourneyCameraTransition[] {
  const routes = buildJourneyCurves(layouts.map(({ anchor }) => anchor))
  return routes.map((route, index) => ({
    departure: { from: journeyPostCenter(layouts[index]!), to: route.a },
    route,
    arrival: { from: route.b, to: journeyPostCenter(layouts[index + 1]!) },
  }))
}

export function cameraPoseAt(
  curve: Pick<JourneyCurve, 'a' | 'b' | 'c1' | 'c2'>,
  progress: number,
  startZoom: number,
  endZoom: number,
): JourneyCameraPose {
  const eased = easeInOut(progress)
  return {
    center: cubicPoint(curve, eased),
    zoom: startZoom + (endZoom - startZoom) * eased,
  }
}

export function cameraPoseBetween(
  from: JourneyPoint,
  to: JourneyPoint,
  progress: number,
  startZoom: number,
  endZoom: number,
): JourneyCameraPose {
  const eased = easeInOut(progress)
  return {
    center: {
      x: from.x + (to.x - from.x) * eased,
      y: from.y + (to.y - from.y) * eased,
    },
    zoom: startZoom + (endZoom - startZoom) * eased,
  }
}

export function routeCameraZoom(startZoom: number, endZoom: number): number {
  return Math.max(0.16, Math.min(startZoom, endZoom) * 0.72)
}

export function easeInOut(value: number): number {
  const progress = Math.min(1, Math.max(0, value))
  return progress < 0.5 ? 4 * progress ** 3 : 1 - ((-2 * progress + 2) ** 3) / 2
}
