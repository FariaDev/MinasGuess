import { describe, expect, it } from 'vitest'
import type { RankingAttempt } from './ranking'
import {
  ACHIEVEMENTS_KEY,
  createAchievementRepository,
  evaluateAchievements,
} from './achievements'
import type { StorageLike } from './storage'

describe('achievements', () => {
  it('evaluates C1 criteria without unlocking five-matches early', () => {
    const attempt = fixtureAttempt({ mode: 'classic', hits: 3, total: 6, status: 'completed' })
    expect(evaluateAchievements(attempt, 1)).toEqual(['first-trip', 'three-hits'])
    expect(evaluateAchievements(attempt, 5)).toContain('five-matches')
    expect(evaluateAchievements({ ...attempt, mode: 'challenge', hits: 6 }, 1)).toEqual([
      'first-trip',
      'challenge-once',
      'three-hits',
      'perfect-run',
    ])
  })

  it('does not unlock challenge-once on timeout matches', () => {
    const timeout = fixtureAttempt({
      mode: 'challenge',
      hits: 1,
      total: 6,
      status: 'timeout',
      history: [true, null, null, null, null, null],
    })
    expect(evaluateAchievements(timeout, 1)).toEqual(['first-trip'])
    expect(evaluateAchievements(timeout, 1)).not.toContain('challenge-once')
  })

  it('unlocks once and stays idempotent for the same result id', () => {
    const storage = memory()
    const repo = createAchievementRepository(storage)
    const attempt = fixtureAttempt({ mode: 'classic', hits: 6, total: 6, status: 'completed', id: 'r1' })

    const first = repo.apply(attempt, { partidasJogadas: 1 })
    const second = repo.apply(attempt, { partidasJogadas: 1 })

    expect(first.newlyUnlocked.map((item) => item.id)).toEqual(['first-trip', 'three-hits', 'perfect-run'])
    expect(second.newlyUnlocked).toEqual([])
    expect(repo.read().unlockedIds).toEqual(['first-trip', 'three-hits', 'perfect-run'])
    expect(JSON.parse(storage.getItem(ACHIEVEMENTS_KEY) ?? '{}').unlockedIds).toContain('perfect-run')
  })
})

function fixtureAttempt(overrides: Partial<RankingAttempt>): RankingAttempt {
  return {
    id: 'attempt',
    mode: 'classic',
    score: 300,
    hits: 3,
    total: 6,
    elapsed: 12,
    remaining: 0,
    bonus: 0,
    status: 'completed',
    history: [true, true, true, false, false, false],
    cityOrder: ['a', 'b', 'c', 'd', 'e', 'f'],
    date: '2026-08-02',
    ...overrides,
  }
}

function memory(): StorageLike {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }
}
