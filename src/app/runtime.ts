import type { ContentManifest } from '../content/schema'
import { createBrowserAudioAdapter, type AudioElementLike, type BrowserAudioAdapter } from '../audio'
import { createAchievementRepository } from '../persistence/achievements'
import { createFetimonCollectionRepository } from '../persistence/fetimon-collection'
import { createJokerCardRepository, JOKER_CARD_LOCK_NAME, type JokerCardLocks } from '../persistence/joker-card'
import { createReplayProfileRepository } from '../persistence/replay-profile'
import { createSecretsRepository } from '../persistence/secrets'
import type { StorageLike } from '../persistence/storage'
import { createSessionStorage } from '../persistence/session-storage'
import { watchMinasguessStorageChanges } from '../persistence/storage-events'
import { createTravelStampRepository } from '../persistence/travel-stamp'
import { createTravelIntentRepository } from '../persistence/travel-intent'
import type { GameClock, GameRng } from '../game-core'
import { createGameSession, type GameSession } from './session'

export type AppDependencies = Readonly<{
  storage?: StorageLike | null
  audio?: BrowserAudioAdapter
  clock?: GameClock
  rng?: GameRng
  resultId?: () => string
  date?: () => string
  /** Cross-tab exclusive sections; `null` disables single-use mutations. */
  locks?: JokerCardLocks | null
}>

export type AppRuntime = Readonly<{
  content: ContentManifest
  session: GameSession
  storage: StorageLike | null
  persistence: ReturnType<typeof createSessionStorage>
  backupStorage: StorageLike | null
  audio: BrowserAudioAdapter
  clock: GameClock
  resultId: () => string
  date: () => string
  fetimons: ReturnType<typeof createFetimonCollectionRepository>
  travel: ReturnType<typeof createTravelStampRepository>
  travelIntent: ReturnType<typeof createTravelIntentRepository>
  achievements: ReturnType<typeof createAchievementRepository>
  replayProfile: ReturnType<typeof createReplayProfileRepository>
  secrets: ReturnType<typeof createSecretsRepository>
  jokerCards: ReturnType<typeof createJokerCardRepository>
  /** `null` when the browser offers no cross-tab lock (single-use items refuse). */
  locks: JokerCardLocks | null
  resetPersistenceCaches(): void
  /**
   * Track progress written by another tab. Persisted data wins over cached
   * merges, so a restore is never undone by a tab that loaded earlier.
   */
  watchExternalProgress(listener: () => void): () => void
}>

export function createAppRuntime(content: ContentManifest, overrides: AppDependencies): AppRuntime {
  const backupStorage = overrides.storage === undefined ? browserStorage() : overrides.storage
  const persistence = createSessionStorage(backupStorage)
  const storage = persistence.storage
  const clock = overrides.clock ?? { nowMs: () => Date.now() }
  const replayProfile = createReplayProfileRepository(storage, content.cities.map((city) => city.id))
  const session = createGameSession(content, {
    clock,
    rng: overrides.rng ?? { next: () => Math.random() },
    replayHistory: () => replayProfile.read(),
  })
  const fetimons = createFetimonCollectionRepository(storage)
  // Repositories that must decide from the shared truth read the persisted
  // value directly, and they drop their own pending change when the browser
  // contradicts it: a refused write cannot stay looking confirmed.
  const travel = createTravelStampRepository(
    storage,
    content.cities.length,
    persistence.readPersisted,
    persistence.discardPending,
  )
  const travelIntent = createTravelIntentRepository(storage)
  const achievements = createAchievementRepository(storage)
  const secrets = createSecretsRepository(storage)
  const jokerCards = createJokerCardRepository(storage, {
    persisted: persistence.readPersisted,
    discardPending: persistence.discardPending,
  })
  const locks = overrides.locks === undefined ? browserLocks() : overrides.locks
  const resetPersistenceCaches = () => {
    fetimons.reset()
    travel.reset()
    travelIntent.reset()
    achievements.reset()
    replayProfile.reset()
    secrets.reset()
    jokerCards.reset()
  }
  const externalProgressListeners = new Set<() => void>()
  let stopWatchingExternalProgress: (() => void) | null = null
  const watchExternalProgress = (listener: () => void) => {
    externalProgressListeners.add(listener)
    stopWatchingExternalProgress ??= watchMinasguessStorageChanges(() => {
      // Another tab wrote progress. Cached merges belong to a snapshot the
      // other tab may have replaced, so re-read before the next mutation.
      if (persistence.getSnapshot() === 'available') resetPersistenceCaches()
      for (const subscriber of externalProgressListeners) subscriber()
    })
    return () => {
      externalProgressListeners.delete(listener)
      if (externalProgressListeners.size === 0) {
        stopWatchingExternalProgress?.()
        stopWatchingExternalProgress = null
      }
    }
  }
  return {
    content,
    session,
    storage,
    persistence,
    backupStorage,
    audio: overrides.audio ?? createDefaultAudio(),
    clock,
    resultId: overrides.resultId ?? defaultResultId,
    date: overrides.date ?? (() => new Date().toISOString()),
    // Collection repos always use real storage; preview routes suppress writes via suppressPersistence.
    fetimons,
    travel,
    travelIntent,
    achievements,
    replayProfile,
    secrets,
    jokerCards,
    locks,
    resetPersistenceCaches,
    watchExternalProgress,
  }
}

/**
 * Web Locks is the only primitive in the browser that serializes a section
 * across the tabs of the same origin. When it is missing there is no safe
 * fallback: single-use mutations must refuse instead of racing.
 */
function browserLocks(): JokerCardLocks | null {
  try {
    const manager = typeof navigator === 'undefined' ? null : navigator.locks
    if (!manager || typeof manager.request !== 'function') return null
    return {
      runExclusive: <T>(task: () => Promise<T>) => (
        manager.request(JOKER_CARD_LOCK_NAME, () => task()) as Promise<T>
      ),
    }
  } catch {
    return null
  }
}

function browserStorage(): StorageLike | null {
  try { return window.localStorage } catch { return null }
}

function createDefaultAudio(): BrowserAudioAdapter {
  return createBrowserAudioAdapter({
    createAudio: (src): AudioElementLike => {
      if (typeof Audio === 'function') return new Audio(src)
      return { loop: false, volume: 1, play: async () => undefined, pause: () => undefined }
    },
  })
}

function defaultResultId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}
