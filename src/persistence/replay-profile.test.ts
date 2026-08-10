import { describe, expect, it } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { rulesForMode, type GameResult } from '../game-core'
import { createReplayProfileRepository, REPLAY_PROFILE_KEY } from './replay-profile'
import type { StorageLike } from './storage'

const content = contentManifestSchema.parse(manifestJson)
const validIds = content.cities.map((city) => city.id)

function result(overrides: Partial<GameResult> = {}): GameResult {
  return {
    mode: 'classic',
    rules: rulesForMode('classic'),
    status: 'completed',
    cityOrder: validIds.slice(0, 2),
    score: 100,
    hits: 1,
    elapsedMs: 1_000,
    remainingMs: null,
    speedBonus: 0,
    history: [false, true],
    roundsSeen: 2,
    initialImageIndices: [1, 0],
    ...overrides,
  }
}

describe('adaptive replay profile', () => {
  it('records seen, missed, correct, and initial clue counts idempotently', () => {
    const storage = memory()
    const repository = createReplayProfileRepository(storage, validIds)
    const first = repository.apply('attempt-1', result())

    expect(first.matchesPlayed).toBe(1)
    expect(first.cities[validIds[0]!] ).toMatchObject({ seen: 1, correct: 0, missed: 1, lastMatch: 1, lastInitialImageIndex: 1, imageStartCounts: [0, 1] })
    expect(first.cities[validIds[1]!] ).toMatchObject({ seen: 1, correct: 1, missed: 0, lastMatch: 1, lastInitialImageIndex: 0, imageStartCounts: [1] })
    expect(repository.apply('attempt-1', result())).toEqual(first)

    const reloaded = createReplayProfileRepository(storage, validIds).read()
    expect(reloaded).toEqual(first)
  })

  it('counts a total-timeout city as missed and ignores rounds never presented', () => {
    const repository = createReplayProfileRepository(null, validIds)
    const profile = repository.apply('timeout', result({
      status: 'timeout',
      cityOrder: validIds.slice(0, 6),
      history: [],
      roundsSeen: 1,
      initialImageIndices: [1, 0, 0, 0, 0, 0],
    }))

    expect(profile.cities[validIds[0]!] ).toMatchObject({ seen: 1, missed: 1, correct: 0, lastInitialImageIndex: 1 })
    expect(profile.cities[validIds[1]!] ).toBeUndefined()
  })

  it('recovers from malformed storage and drops unknown city ids', () => {
    const storage = memory()
    storage.setItem(REPLAY_PROFILE_KEY, JSON.stringify({
      matchesPlayed: 'bad',
      cities: { unknown: { seen: 99 }, [validIds[0]!]: { seen: 2, correct: 1, missed: 1, lastMatch: 2, imageStartCounts: [1, 1], lastInitialImageIndex: 1 } },
      processedResultIds: ['saved'],
    }))
    const profile = createReplayProfileRepository(storage, validIds).read()

    expect(profile.matchesPlayed).toBe(0)
    expect(profile.cities.unknown).toBeUndefined()
    expect(profile.cities[validIds[0]!]?.seen).toBe(2)
    expect(profile.processedResultIds).toEqual(['saved'])
  })
})

function memory(): StorageLike {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }
}
