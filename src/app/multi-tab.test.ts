import { describe, expect, it } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { rulesForMode } from '../game-core/rules'
import type { GameResult } from '../game-core/types'
import { ACHIEVEMENTS_KEY } from '../persistence/achievements'
import { createBackupPort, type EnumerableStorage } from '../persistence/backup'
import { RANKING_KEYS } from '../persistence/ranking'
import { readJson, writeJson } from '../persistence/storage'
import { TRAVEL_PROGRESS_KEY } from '../persistence/travel-stamp'
import { finishMatch } from './commands/finish-match'
import { createAppRuntime } from './runtime'

const content = contentManifestSchema.parse(manifestJson)

describe('two tabs sharing browser storage', () => {
  it('keeps the restored copy instead of the progress an older tab had cached', () => {
    const backing = sharedStorage()
    writeJson(backing, TRAVEL_PROGRESS_KEY, {
      version: 1, partidasJogadas: 5, discoveredCities: { caxambu: 'Caxambu' }, processedResultIds: ['older'],
    })
    writeJson(backing, ACHIEVEMENTS_KEY, {
      version: 1, unlockedIds: ['first-trip', 'five-matches'], processedResultIds: ['older'],
    })
    // Both tabs mount with the same five-match progress already cached in memory.
    const tabA = mountTab(backing)
    const tabB = mountTab(backing)
    expect(tabB.runtime.travel.read().partidasJogadas).toBe(5)

    // Tab A restores a smaller copy from the Collection.
    const restored = createBackupPort(backing)!.importJson(JSON.stringify({
      app: 'minasguess',
      format: 1,
      exportedAt: '2026-09-22T12:00:00.000Z',
      data: {
        [TRAVEL_PROGRESS_KEY]: {
          version: 1, partidasJogadas: 1, discoveredCities: { varginha: 'Varginha' }, processedResultIds: ['imported'],
        },
      },
    }))
    expect(restored.ok).toBe(true)
    tabA.runtime.persistence.resetAfterRestore()
    tabA.runtime.resetPersistenceCaches()
    // The browser notifies the other tab about the keys tab A replaced.
    announceOtherTabWrite([TRAVEL_PROGRESS_KEY, ACHIEVEMENTS_KEY])

    finishMatch({
      result: classicResult(),
      resultId: 'tab-b-match',
      date: '2026-09-22T12:00:00.000Z',
      content,
      storage: tabB.runtime.storage,
      travel: tabB.runtime.travel,
      achievements: tabB.runtime.achievements,
      secrets: tabB.runtime.secrets,
      replayProfile: tabB.runtime.replayProfile,
    })

    expect(tabB.refreshes).toBeGreaterThan(0)
    const travel = readJson(backing, TRAVEL_PROGRESS_KEY) as { partidasJogadas: number; discoveredCities: Record<string, string> }
    // The restored copy survives: Caxambu left with the old snapshot and does not come back.
    expect(travel.discoveredCities).not.toHaveProperty('caxambu')
    expect(travel.discoveredCities.varginha).toBe('Varginha')
    expect(travel.partidasJogadas).toBe(2)
    expect(achievements(backing)).toEqual(['first-trip', 'three-hits'])
  })

  it('counts matches finished in either tab and keeps both local ranking entries', () => {
    const backing = sharedStorage()
    const tabA = mountTab(backing)
    const tabB = mountTab(backing)

    finishMatch({
      result: classicResult(),
      resultId: 'tab-a-match',
      date: '2026-09-22T12:00:00.000Z',
      content,
      storage: tabA.runtime.storage,
      travel: tabA.runtime.travel,
      achievements: tabA.runtime.achievements,
      secrets: tabA.runtime.secrets,
      replayProfile: tabA.runtime.replayProfile,
    })
    announceOtherTabWrite([RANKING_KEYS.classic, TRAVEL_PROGRESS_KEY])

    finishMatch({
      result: classicResult(400),
      resultId: 'tab-b-match',
      date: '2026-09-22T12:00:00.000Z',
      content,
      storage: tabB.runtime.storage,
      travel: tabB.runtime.travel,
      achievements: tabB.runtime.achievements,
      secrets: tabB.runtime.secrets,
      replayProfile: tabB.runtime.replayProfile,
    })

    expect(tabB.refreshes).toBeGreaterThan(0)
    expect(readJson(backing, TRAVEL_PROGRESS_KEY)).toMatchObject({ partidasJogadas: 2 })
    expect((readJson(backing, RANKING_KEYS.classic) as readonly { id: string }[]).map((entry) => entry.id))
      .toEqual(['tab-b-match', 'tab-a-match'])
    expect(achievements(backing)).toEqual(['first-trip', 'three-hits'])
  })
})

/** A browser tab: the App runtime plus the external-progress watch it mounts. */
function mountTab(backing: EnumerableStorage) {
  const runtime = createAppRuntime(content, { storage: backing })
  const refreshes = { count: 0 }
  runtime.watchExternalProgress(() => { refreshes.count += 1 })
  return { runtime, get refreshes() { return refreshes.count } }
}

/** The browser delivers a `storage` event to every other tab that shares the origin. */
function announceOtherTabWrite(keys: readonly string[]) {
  for (const key of keys) window.dispatchEvent(new StorageEvent('storage', { key }))
}

function achievements(backing: EnumerableStorage): readonly string[] {
  return (readJson(backing, ACHIEVEMENTS_KEY) as { unlockedIds?: readonly string[] } | null)?.unlockedIds ?? []
}

function classicResult(score = 300): GameResult {
  return {
    mode: 'classic',
    rules: rulesForMode('classic'),
    status: 'completed',
    cityOrder: content.cities.slice(0, 6).map((city) => city.id),
    score,
    hits: 3,
    elapsedMs: 3_000,
    remainingMs: null,
    speedBonus: 0,
    history: [true, true, true, false, false, false],
  }
}

function sharedStorage(): EnumerableStorage {
  const values = new Map<string, string>()
  return {
    get length() { return values.size },
    key: (index) => [...values.keys()][index] ?? null,
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
    removeItem: (key) => { values.delete(key) },
  }
}
