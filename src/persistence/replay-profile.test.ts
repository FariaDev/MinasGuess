import { describe, expect, it } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { rulesForMode, type GameResult } from '../game-core'
import { createReplayProfileRepository, LEGACY_REPLAY_PROFILE_KEY, REPLAY_PROFILE_KEY } from './replay-profile'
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
    viewedImageIndices: [[1, 0], [0]],
    ...overrides,
  }
}

describe('adaptive replay profile', () => {
  it('keeps an empty planning read side-effect free', () => {
    const storage = memory()
    expect(createReplayProfileRepository(storage, validIds).read().matchesPlayed).toBe(0)
    expect(storage.getItem(REPLAY_PROFILE_KEY)).toBeNull()
  })

  it('records seen, missed, correct, and initial clue counts idempotently', () => {
    const storage = memory()
    const repository = createReplayProfileRepository(storage, validIds)
    const first = repository.apply('attempt-1', result())

    expect(first.matchesPlayed).toBe(1)
    expect(first.cities[validIds[0]!] ).toMatchObject({ seen: 1, correct: 0, missed: 1, lastMatch: 1, lastInitialImageIndex: 1, imageViewCounts: [1, 1] })
    expect(first.cities[validIds[1]!] ).toMatchObject({ seen: 1, correct: 1, missed: 0, lastMatch: 1, lastInitialImageIndex: 0, imageViewCounts: [1] })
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

  it('merges independent result contributions instead of losing a stale-tab result', () => {
    const storageA = memory()
    const storageB = memory()
    const repositoryA = createReplayProfileRepository(storageA, validIds)
    const repositoryB = createReplayProfileRepository(storageB, validIds)
    const cityOrder = [validIds[0]!]

    repositoryA.apply('tab-a', result({
      cityOrder,
      history: [true],
      roundsSeen: 1,
      initialImageIndices: [0],
      viewedImageIndices: [[0]],
    }))
    repositoryB.apply('tab-b', result({
      cityOrder,
      history: [true],
      roundsSeen: 1,
      initialImageIndices: [1],
      viewedImageIndices: [[1]],
    }))

    storageA.setItem(REPLAY_PROFILE_KEY, storageB.getItem(REPLAY_PROFILE_KEY)!)
    const healed = repositoryA.read()
    expect(healed).toMatchObject({ matchesPlayed: 2 })
    expect(healed.cities[cityOrder[0]!]).toMatchObject({
      seen: 2, correct: 2, missed: 0, imageViewCounts: [1, 1],
    })
    expect(healed.processedResultIds).toEqual(['tab-a', 'tab-b'])

    const reloaded = createReplayProfileRepository(storageA, validIds).read()
    expect(reloaded).toEqual(healed)
  })

  it('does not replay a stale-tab contribution after the persisted ledger compacts it', () => {
    const storage = memory()
    const staleRepository = createReplayProfileRepository(storage, validIds)
    const activeRepository = createReplayProfileRepository(storage, validIds)
    const oneRound = result({
      cityOrder: [validIds[0]!],
      history: [true],
      roundsSeen: 1,
      initialImageIndices: [0],
      viewedImageIndices: [[0]],
    })

    staleRepository.apply('stale-result', oneRound)
    for (let index = 1; index <= 400; index += 1) activeRepository.apply(`active-${index}`, oneRound)

    const before = activeRepository.read()
    expect(before).toMatchObject({ matchesPlayed: 401 })
    expect(before.cities[validIds[0]!]!.seen).toBe(401)

    const after = staleRepository.read()
    expect(after).toMatchObject({ matchesPlayed: 401 })
    expect(after.cities[validIds[0]!]!.seen).toBe(401)
  })

  it('falls back to the initial clue for legacy results without viewed-image data', () => {
    const repository = createReplayProfileRepository(null, validIds)
    const profile = repository.apply('legacy-result', result({
      cityOrder: [validIds[0]!],
      history: [true],
      roundsSeen: 1,
      initialImageIndices: [1],
      viewedImageIndices: undefined,
    }))
    expect(profile.cities[validIds[0]!]!.imageViewCounts).toEqual([0, 1])
  })

  it('preserves a valid v2 baseline when contribution metadata is malformed', () => {
    const storage = memory()
    storage.setItem(REPLAY_PROFILE_KEY, JSON.stringify({
      version: 2,
      baseline: {
        version: 2,
        matchesPlayed: 3,
        cities: {
          [validIds[0]!]: {
            seen: 3, correct: 2, missed: 1, lastMatch: 3,
            imageViewCounts: [2, 1], lastInitialImageIndex: 1,
          },
        },
        processedResultIds: ['baseline-result'],
      },
      contributions: 'bad',
    }))

    const profile = createReplayProfileRepository(storage, validIds).read()
    expect(profile).toMatchObject({ matchesPlayed: 3, processedResultIds: ['baseline-result'] })
    expect(profile.cities[validIds[0]!]).toMatchObject({ seen: 3, correct: 2, imageViewCounts: [2, 1] })
  })

  it('migrates the v1 profile, recovers malformed fields, and drops unknown city ids', () => {
    const storage = memory()
    storage.setItem(LEGACY_REPLAY_PROFILE_KEY, JSON.stringify({
      version: 1,
      matchesPlayed: 'bad',
      cities: { unknown: { seen: 99 }, [validIds[0]!]: { seen: 2, correct: 1, missed: 1, lastMatch: 2, imageStartCounts: [1, 1], lastInitialImageIndex: 1 } },
      processedResultIds: ['saved'],
    }))
    const repository = createReplayProfileRepository(storage, validIds)
    const profile = repository.read()

    expect(profile.matchesPlayed).toBe(0)
    expect(profile.cities.unknown).toBeUndefined()
    expect(profile.cities[validIds[0]!]).toMatchObject({ seen: 2, imageViewCounts: [1, 1] })
    expect(profile.processedResultIds).toEqual(['saved'])

    repository.apply('after-migration', result({ roundsSeen: 1 }))
    expect(storage.getItem(REPLAY_PROFILE_KEY)).not.toBeNull()
  })
})

function memory(): StorageLike {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }
}
