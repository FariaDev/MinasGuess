import { describe, expect, it } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { createAppRuntime } from './runtime'
import { writeJson } from '../persistence/storage'
import { TRAVEL_PROGRESS_KEY } from '../persistence/travel-stamp'
import { FETIMON_COLLECTION_KEY } from '../persistence/fetimon-collection'
import { TRAVEL_INTENT_KEY } from '../persistence/travel-intent'
import { ACHIEVEMENTS_KEY } from '../persistence/achievements'
import { SECRETS_KEY } from '../persistence/secrets'
import { REPLAY_PROFILE_KEY } from '../persistence/replay-profile'
import type { EnumerableStorage } from '../persistence/backup'

const content = contentManifestSchema.parse(manifestJson)

describe('app runtime persistence cache reset', () => {
  it('drops stale in-memory progress after restore and starts subsequent play from imported data', () => {
    const backing = memoryStorage()
    const runtime = createAppRuntime(content, { storage: backing })

    writeJson(runtime.storage, TRAVEL_PROGRESS_KEY, {
      version: 1, partidasJogadas: 8, discoveredCities: { lavras: 'Lavras' }, processedResultIds: ['old'],
    })
    writeJson(runtime.storage, FETIMON_COLLECTION_KEY, { version: 1, foundIds: ['lobino'] })
    writeJson(runtime.storage, TRAVEL_INTENT_KEY, { version: 1, intents: { lavras: 'visited' } })
    writeJson(runtime.storage, ACHIEVEMENTS_KEY, { version: 1, unlockedIds: ['first-trip'], processedResultIds: ['old'] })
    writeJson(runtime.storage, SECRETS_KEY, {
      version: 1, unlockedIds: ['rare-first'], rareLineCityIds: ['lavras'], modesCompleted: { classic: true }, processedResultIds: ['old'],
    })
    writeJson(runtime.storage, REPLAY_PROFILE_KEY, {
      version: 2,
      baseline: { version: 2, matchesPlayed: 8, cities: { lavras: { seen: 8, correct: 8, missed: 0, lastMatch: 8, imageViewCounts: [8], lastInitialImageIndex: 0 } }, processedResultIds: ['old'] },
      foldedResultIds: [], contributions: [],
    })

    runtime.travel.read()
    runtime.fetimons.read()
    runtime.travelIntent.read()
    runtime.achievements.read()
    runtime.secrets.read()
    runtime.replayProfile.read()

    for (let index = backing.length - 1; index >= 0; index -= 1) {
      const key = backing.key(index)
      if (key) backing.removeItem(key)
    }
    writeJson(backing, TRAVEL_PROGRESS_KEY, { version: 1, partidasJogadas: 0, discoveredCities: {}, processedResultIds: [] })
    writeJson(backing, FETIMON_COLLECTION_KEY, { version: 1, foundIds: [] })
    writeJson(backing, TRAVEL_INTENT_KEY, { version: 1, intents: {} })
    writeJson(backing, ACHIEVEMENTS_KEY, { version: 1, unlockedIds: [], processedResultIds: [] })
    writeJson(backing, SECRETS_KEY, { version: 1, unlockedIds: [], rareLineCityIds: [], modesCompleted: {}, processedResultIds: [] })
    writeJson(backing, REPLAY_PROFILE_KEY, {
      version: 2,
      baseline: { version: 2, matchesPlayed: 0, cities: {}, processedResultIds: [] },
      foldedResultIds: [], contributions: [],
    })

    runtime.persistence.resetAfterRestore()
    runtime.resetPersistenceCaches()

    expect(runtime.travel.read().partidasJogadas).toBe(0)
    expect(runtime.travel.read().discoveredCities).toEqual({})
    expect(runtime.fetimons.read().foundIds).toEqual([])
    expect(runtime.travelIntent.read().intents).toEqual({})
    expect(runtime.achievements.read().unlockedIds).toEqual([])
    expect(runtime.secrets.read().rareLineCityIds).toEqual([])
    expect(runtime.replayProfile.read().matchesPlayed).toBe(0)

    const next = runtime.travel.apply({
      id: 'new-result', mode: 'classic', score: 0, hits: 0, total: 1, elapsed: 1, remaining: 0, bonus: 0,
      status: 'completed', history: [false], cityOrder: ['lavras'], date: '2026-09-06',
    }, { lavras: 'Lavras' })
    expect(next.progress).toBe('Cidades descobertas: 0/50')
    expect(runtime.travel.read().partidasJogadas).toBe(1)
  })
})

function memoryStorage(): EnumerableStorage {
  const values = new Map<string, string>()
  return {
    get length() { return values.size },
    key: (index) => [...values.keys()][index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
    removeItem: (key) => { values.delete(key) },
  }
}
