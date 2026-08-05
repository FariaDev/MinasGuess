import { describe, expect, it } from 'vitest'
import {
  FETIMON_FREE_HINT_CHANCE_PERCENT,
  shouldGrantFetimonFreeHint,
} from './fetimon-reward'

describe('shouldGrantFetimonFreeHint', () => {
  it('is stable for the same seed', () => {
    const input = {
      cityId: 'itajuba',
      roundIndex: 2,
      imageId: 'itajuba-01',
      fetimonId: 'lobino',
      eligible: true,
    }
    const first = shouldGrantFetimonFreeHint(input)
    const again = shouldGrantFetimonFreeHint(input)
    expect(first).toBe(again)
  })

  it('never grants when ineligible', () => {
    expect(shouldGrantFetimonFreeHint({
      cityId: 'itajuba',
      roundIndex: 2,
      imageId: 'itajuba-01',
      fetimonId: 'lobino',
      eligible: false,
    })).toBe(false)
  })

  it('grants on a subset of seeds close to the configured chance', () => {
    let hits = 0
    for (let roundIndex = 0; roundIndex < 100; roundIndex += 1) {
      if (shouldGrantFetimonFreeHint({
        cityId: 'itajuba',
        roundIndex,
        imageId: 'itajuba-01',
        fetimonId: 'lobino',
        eligible: true,
      })) hits += 1
    }
    expect(hits).toBeGreaterThan(30)
    expect(hits).toBeLessThan(80)
    expect(FETIMON_FREE_HINT_CHANCE_PERCENT).toBe(55)
  })
})
