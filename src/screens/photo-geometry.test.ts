import { describe, expect, it } from 'vitest'
import { calculateCoverPlane } from './photo-geometry'

describe('calculateCoverPlane', () => {
  it('keeps the overlay in the source-photo coordinate system when cover crops vertically', () => {
    expect(calculateCoverPlane({
      containerWidth: 360,
      containerHeight: 114,
      sourceWidth: 1290,
      sourceHeight: 1006,
      objectPosition: '50% 50%',
    })).toEqual({
      left: 0,
      top: expect.closeTo(-83.372, 3),
      width: 360,
      height: expect.closeTo(280.744, 3),
    })
  })

  it('honours a percentage object position', () => {
    expect(calculateCoverPlane({
      containerWidth: 500,
      containerHeight: 500,
      sourceWidth: 1000,
      sourceHeight: 500,
      objectPosition: '25% 75%',
    })).toEqual({
      left: -125,
      top: 0,
      width: 1000,
      height: 500,
    })
  })
})
