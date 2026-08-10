import { describe, expect, it } from 'vitest'
import { autoScrollDuration, POST_MATCH_TIMING } from './post-match-journey-timing'

describe('post-match journey timing', () => {
  it('returns no animation when the list has no overflow', () => {
    expect(autoScrollDuration(0)).toBe(0)
    expect(autoScrollDuration(-20)).toBe(0)
    expect(autoScrollDuration(Number.NaN)).toBe(0)
  })

  it('uses the minimum duration for small overflow and scales in the middle', () => {
    expect(autoScrollDuration(1)).toBe(POST_MATCH_TIMING.autoScrollMinMs)
    expect(autoScrollDuration(300)).toBe(3_000)
  })

  it('caps very long lists at the maximum duration', () => {
    expect(autoScrollDuration(10_000)).toBe(POST_MATCH_TIMING.autoScrollMaxMs)
  })
})
