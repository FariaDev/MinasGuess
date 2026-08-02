import { describe, expect, it } from 'vitest'
import { pickRareLineReveal, RARE_LINE_CHANCE_PERCENT } from './quiz-rare-line'

describe('pickRareLineReveal', () => {
  it('is stable for the same seed', () => {
    const first = pickRareLineReveal({ cityId: 'varginha', roundIndex: 2, outcome: 'correct' })
    const again = pickRareLineReveal({ cityId: 'varginha', roundIndex: 2, outcome: 'correct' })
    expect(first).toEqual(again)
  })

  it('returns null for unknown cities', () => {
    expect(pickRareLineReveal({ cityId: 'cidade-fantasma', roundIndex: 0, outcome: 'wrong' })).toBeNull()
  })

  it('reveals on a minority of seeds for a known city', () => {
    let hits = 0
    for (let roundIndex = 0; roundIndex < 100; roundIndex += 1) {
      if (pickRareLineReveal({ cityId: 'itajuba', roundIndex, outcome: 'correct' })) hits += 1
    }
    expect(hits).toBeGreaterThan(5)
    expect(hits).toBeLessThan(50)
    expect(RARE_LINE_CHANCE_PERCENT).toBe(22)
  })
})
