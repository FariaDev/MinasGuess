import { describe, expect, it } from 'vitest'
import type { GameResult } from '../game-core'
import { rulesForMode } from '../game-core/rules'
import { selectResultMascot } from './result-mascot'

describe('selectResultMascot', () => {
  it('mirrors finalDefeat/finalVictory audio: timeout and below half are triste', () => {
    expect(selectResultMascot(fixture({ status: 'timeout', hits: 3 }))).toBe('triste')
    expect(selectResultMascot(fixture({ hits: 0 }))).toBe('triste')
    expect(selectResultMascot(fixture({ hits: 1 }))).toBe('triste')
    expect(selectResultMascot(fixture({ hits: 2 }))).toBe('triste')
  })

  it('uses corrida only at the same victory threshold as finalVictory SFX', () => {
    expect(selectResultMascot(fixture({ hits: 3 }))).toBe('corrida')
    expect(selectResultMascot(fixture({ hits: 5 }))).toBe('corrida')
    expect(selectResultMascot(fixture({ hits: 6 }))).toBe('corrida')
  })
})

function fixture(overrides: Partial<Omit<GameResult, 'hits'>> & { hits: number }): GameResult {
  const cityOrder = overrides.cityOrder ?? ['a', 'b', 'c', 'd', 'e', 'f']
  const hits = overrides.hits
  const mode = overrides.mode ?? 'classic'
  return {
    mode,
    rules: overrides.rules ?? rulesForMode(mode),
    status: overrides.status ?? 'completed',
    cityOrder,
    score: overrides.score ?? hits * 100,
    hits,
    elapsedMs: overrides.elapsedMs ?? 12_000,
    remainingMs: overrides.remainingMs ?? null,
    speedBonus: overrides.speedBonus ?? 0,
    history: overrides.history ?? cityOrder.map((_, index) => index < hits),
  }
}
