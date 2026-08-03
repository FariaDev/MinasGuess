import { describe, expect, it } from 'vitest'
import type { RankingAttempt } from './ranking'
import { createSecretsRepository, SECRETS_KEY } from './secrets'
import type { StorageLike } from './storage'

describe('secrets repository', () => {
  it('unlocks rare-line secrets as distinct cities are heard', () => {
    const storage = memory()
    const repo = createSecretsRepository(storage)

    const first = repo.recordRareLine('varginha')
    expect(first.newlyUnlocked.map((item) => item.id)).toEqual(['rare-first'])
    expect(repo.recordRareLine('varginha').newlyUnlocked).toEqual([])

    for (const cityId of ['itajuba', 'lavras', 'caxambu', 'machado']) {
      repo.recordRareLine(cityId)
    }
    expect(repo.read().unlockedIds).toContain('rare-five')
    expect(repo.read().rareLineCityIds).toHaveLength(5)

    for (const cityId of ['extrema', 'goncalves', 'baependi', 'andradas', 'alfenas']) {
      repo.recordRareLine(cityId)
    }
    expect(repo.read().unlockedIds).toContain('rare-ten')
    expect(repo.read().rareLineCityIds).toHaveLength(10)
  })

  it('silently syncs passport progress without needing a new match', () => {
    const storage = memory()
    const repo = createSecretsRepository(storage)
    const result = repo.syncCollections({ discoveredCount: 12, fetimonCount: 0 })
    expect(result.newlyUnlocked.map((item) => item.id)).toContain('passport-ten')
    expect(repo.syncCollections({ discoveredCount: 12, fetimonCount: 0 }).newlyUnlocked).toEqual([])
  })

  it('tracks modes, perfect run, passport and fetimons from match sync', () => {
    const storage = memory()
    const repo = createSecretsRepository(storage)

    const classic = repo.applyMatch(fixtureAttempt({ id: 'c1', mode: 'classic' }), {
      discoveredCount: 10,
      fetimonCount: 1,
    })
    expect(classic.newlyUnlocked.map((item) => item.id)).toContain('passport-ten')

    const challenge = repo.applyMatch(fixtureAttempt({
      id: 'ch1',
      mode: 'challenge',
      hits: 6,
      total: 6,
      status: 'completed',
    }), { discoveredCount: 10, fetimonCount: 3 })

    expect(challenge.newlyUnlocked.map((item) => item.id)).toEqual(
      expect.arrayContaining(['both-modes', 'all-fetimons', 'perfect-secret']),
    )
    expect(repo.applyMatch(fixtureAttempt({ id: 'ch1', mode: 'challenge' }), {
      discoveredCount: 10,
      fetimonCount: 3,
    }).newlyUnlocked).toEqual([])
    expect(JSON.parse(storage.getItem(SECRETS_KEY) ?? '{}').unlockedIds).toContain('both-modes')
  })

  it('does not mark modes completed on timeout matches', () => {
    const storage = memory()
    const repo = createSecretsRepository(storage)
    repo.applyMatch(fixtureAttempt({
      id: 'to1',
      mode: 'challenge',
      status: 'timeout',
      hits: 0,
      history: [null, null, null, null, null, null],
    }), { discoveredCount: 0, fetimonCount: 0 })

    expect(repo.read().modesCompleted.challenge).toBeUndefined()
    expect(repo.read().unlockedIds).not.toContain('both-modes')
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
