export type JourneyPoint = Readonly<{ x: number; y: number }>

export type JourneyPostLayout = Readonly<{
  anchor: JourneyPoint
  width: number
  height: number
  angle: number
}>

export type JourneyPostBounds = Readonly<{
  minX: number
  maxX: number
  minY: number
  maxY: number
}>

export type JourneyCurve = Readonly<{
  a: JourneyPoint
  b: JourneyPoint
  c1: JourneyPoint
  c2: JourneyPoint
  d: string
  length: number
}>

export const JOURNEY_WORLD = { width: 4200, height: 2400 } as const

// The anchor is the route pin at the top-center of each sheet. Bounds are
// validated conservatively so rotation and the paper shadow stay on the board.
export const JOURNEY_POST_LAYOUTS: readonly JourneyPostLayout[] = [
  { anchor: { x: 480, y: 220 }, width: 460, height: 540, angle: -3 },
  { anchor: { x: 1400, y: 175 }, width: 460, height: 520, angle: 2 },
  { anchor: { x: 2320, y: 280 }, width: 460, height: 560, angle: -2 },
  { anchor: { x: 3520, y: 690 }, width: 500, height: 580, angle: 4 },
  { anchor: { x: 2110, y: 1660 }, width: 540, height: 500, angle: -4 },
]

export const JOURNEY_POST_POSITIONS: readonly JourneyPoint[] = JOURNEY_POST_LAYOUTS.map(({ anchor }) => anchor)

export function journeyPostCenter(layout: JourneyPostLayout): JourneyPoint {
  return { x: layout.anchor.x, y: layout.anchor.y + layout.height / 2 }
}

const BENDS = [190, -170, 230, -220] as const

export function journeyPostBounds(layout: JourneyPostLayout, margin = 48): JourneyPostBounds {
  const radians = Math.abs(layout.angle) * Math.PI / 180
  const halfWidth = layout.width / 2
  const halfHeight = layout.height / 2
  const rotatedHalfWidth = Math.abs(Math.cos(radians)) * halfWidth + Math.abs(Math.sin(radians)) * halfHeight
  const rotatedHalfHeight = Math.abs(Math.sin(radians)) * halfWidth + Math.abs(Math.cos(radians)) * halfHeight
  const centerY = layout.anchor.y + halfHeight

  return {
    minX: layout.anchor.x - rotatedHalfWidth - margin,
    maxX: layout.anchor.x + rotatedHalfWidth + margin,
    minY: centerY - rotatedHalfHeight - margin,
    maxY: centerY + rotatedHalfHeight + margin,
  }
}

export function journeyLayoutsFitWorld(
  layouts: readonly JourneyPostLayout[] = JOURNEY_POST_LAYOUTS,
  world: Readonly<{ width: number; height: number }> = JOURNEY_WORLD,
  margin = 48,
): boolean {
  return layouts.every((layout) => {
    const bounds = journeyPostBounds(layout, margin)
    return bounds.minX >= 0 && bounds.maxX <= world.width && bounds.minY >= 0 && bounds.maxY <= world.height
  })
}

export function buildJourneyCurves(points: readonly JourneyPoint[] = JOURNEY_POST_POSITIONS): readonly JourneyCurve[] {
  return points.slice(0, -1).map((a, index) => {
    const b = points[index + 1] ?? a
    const dx = b.x - a.x
    const dy = b.y - a.y
    const distance = Math.max(1, Math.hypot(dx, dy))
    const nx = -dy / distance
    const ny = dx / distance
    const bend = BENDS[index] ?? 120
    const c1 = { x: a.x + dx * 0.26 + nx * bend, y: a.y + dy * 0.26 + ny * bend }
    const c2 = { x: a.x + dx * 0.7 + nx * bend * 0.38, y: a.y + dy * 0.7 + ny * bend * 0.38 }
    return {
      a,
      b,
      c1,
      c2,
      d: `M ${a.x} ${a.y} C ${c1.x} ${c1.y}, ${c2.x} ${c2.y}, ${b.x} ${b.y}`,
      length: approximateCurveLength({ a, b, c1, c2 }),
    }
  })
}

export function cubicPoint(curve: Pick<JourneyCurve, 'a' | 'b' | 'c1' | 'c2'>, progress: number): JourneyPoint {
  const t = Math.min(1, Math.max(0, progress))
  const u = 1 - t
  return {
    x: u ** 3 * curve.a.x + 3 * u ** 2 * t * curve.c1.x + 3 * u * t ** 2 * curve.c2.x + t ** 3 * curve.b.x,
    y: u ** 3 * curve.a.y + 3 * u ** 2 * t * curve.c1.y + 3 * u * t ** 2 * curve.c2.y + t ** 3 * curve.b.y,
  }
}

function approximateCurveLength(curve: Pick<JourneyCurve, 'a' | 'b' | 'c1' | 'c2'>): number {
  let length = 0
  let previous = curve.a
  for (let index = 1; index <= 32; index += 1) {
    const current = cubicPoint(curve, index / 32)
    length += Math.hypot(current.x - previous.x, current.y - previous.y)
    previous = current
  }
  return Math.max(1, Math.round(length))
}
