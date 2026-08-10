import { describe, expect, it } from 'vitest'
import { JOURNEY_POST_LAYOUTS, JOURNEY_WORLD, journeyLayoutsFitWorld, journeyPostBounds } from './post-match-journey-geometry'

describe('post-match journey geometry', () => {
  it('keeps every rotated sheet inside the world with a conservative margin', () => {
    expect(journeyLayoutsFitWorld()).toBe(true)
    expect(journeyPostBounds(JOURNEY_POST_LAYOUTS[4]!)).toMatchObject({ minY: expect.any(Number), maxY: expect.any(Number) })
    expect(journeyPostBounds(JOURNEY_POST_LAYOUTS[4]!).maxY).toBeLessThanOrEqual(JOURNEY_WORLD.height)
  })

  it('leaves a readable lower lane and generous horizontal breathing room', () => {
    expect(JOURNEY_WORLD.width).toBeGreaterThanOrEqual(4_000)
    expect(JOURNEY_WORLD.height).toBeGreaterThanOrEqual(2_300)
    expect(JOURNEY_POST_LAYOUTS[4]?.width).toBeGreaterThanOrEqual(520)
    expect((JOURNEY_POST_LAYOUTS[1]!.anchor.x - JOURNEY_POST_LAYOUTS[0]!.anchor.x) - (JOURNEY_POST_LAYOUTS[0]!.width + JOURNEY_POST_LAYOUTS[1]!.width) / 2).toBeGreaterThanOrEqual(400)
    expect((JOURNEY_POST_LAYOUTS[2]!.anchor.x - JOURNEY_POST_LAYOUTS[1]!.anchor.x) - (JOURNEY_POST_LAYOUTS[1]!.width + JOURNEY_POST_LAYOUTS[2]!.width) / 2).toBeGreaterThanOrEqual(400)
    expect(JOURNEY_POST_LAYOUTS[4]!.anchor.y - (JOURNEY_POST_LAYOUTS[2]!.anchor.y + JOURNEY_POST_LAYOUTS[2]!.height)).toBeGreaterThanOrEqual(700)
  })
})
