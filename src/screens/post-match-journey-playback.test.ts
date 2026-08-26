import { describe, expect, it } from 'vitest'
import {
  JOURNEY_PLAYBACK,
  advanceJourneySpeed,
  boostJourneySpeed,
  createJourneySpeedState,
} from './post-match-journey-playback'

describe('post-match journey playback', () => {
  it('keeps normal playback at one-to-one time', () => {
    const step = advanceJourneySpeed(createJourneySpeedState(), 16)

    expect(step.state).toEqual({ rate: 1, targetRate: 1 })
    expect(step.scaledDeltaMs).toBe(16)
  })

  it('ramps to the boosted rate without jumping elapsed time', () => {
    let state = boostJourneySpeed(createJourneySpeedState())
    let elapsedMs = 0

    for (let index = 0; index < 9; index += 1) {
      const step = advanceJourneySpeed(state, 20)
      state = step.state
      elapsedMs += step.scaledDeltaMs
    }

    expect(state.rate).toBe(JOURNEY_PLAYBACK.boostedRate)
    expect(state.targetRate).toBe(JOURNEY_PLAYBACK.boostedRate)
    expect(elapsedMs).toBeCloseTo(270, 8)
  })

  it('ignores invalid or negative frame deltas', () => {
    const boosted = boostJourneySpeed(createJourneySpeedState())

    expect(advanceJourneySpeed(boosted, -20)).toEqual({ state: boosted, scaledDeltaMs: 0 })
    expect(advanceJourneySpeed(boosted, Number.NaN)).toEqual({ state: boosted, scaledDeltaMs: 0 })
  })

  it('does not compound repeated boost requests', () => {
    const once = boostJourneySpeed(createJourneySpeedState())

    expect(boostJourneySpeed(once)).toBe(once)
  })
})
