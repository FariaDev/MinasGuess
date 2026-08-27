import manifestJson from '../content/generated/content-manifest.json'
import type { ContentManifest } from '../content/schema'
import { createBrowserAudioAdapter, type AudioElementLike, type BrowserAudioAdapter } from '../audio'
import { createAchievementRepository } from '../persistence/achievements'
import { createFetimonCollectionRepository } from '../persistence/fetimon-collection'
import { createReplayProfileRepository } from '../persistence/replay-profile'
import { createSecretsRepository } from '../persistence/secrets'
import type { StorageLike } from '../persistence/storage'
import { createTravelStampRepository } from '../persistence/travel-stamp'
import { createTravelIntentRepository } from '../persistence/travel-intent'
import type { GameClock, GameRng } from '../game-core'
import { createGameSession, type GameSession } from './session'

// Generated content is validated by `content:check`/the generation pipeline.
// Keeping the generated JSON as a typed value avoids shipping Zod in the app
// entry chunk while preserving the same ContentManifest contract at compile
// time.
export const appContent = manifestJson as ContentManifest

export type AppDependencies = Readonly<{
  storage?: StorageLike | null
  audio?: BrowserAudioAdapter
  clock?: GameClock
  rng?: GameRng
  resultId?: () => string
  date?: () => string
}>

export type AppRuntime = Readonly<{
  content: typeof appContent
  session: GameSession
  storage: StorageLike | null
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
}>

export function createAppRuntime(overrides: AppDependencies): AppRuntime {
  const storage = overrides.storage === undefined ? browserStorage() : overrides.storage
  const clock = overrides.clock ?? { nowMs: () => Date.now() }
  const replayProfile = createReplayProfileRepository(storage, appContent.cities.map((city) => city.id))
  const session = createGameSession(appContent, {
    clock,
    rng: overrides.rng ?? { next: () => Math.random() },
    replayHistory: () => replayProfile.read(),
  })
  return {
    content: appContent,
    session,
    storage,
    audio: overrides.audio ?? createDefaultAudio(),
    clock,
    resultId: overrides.resultId ?? defaultResultId,
    date: overrides.date ?? (() => new Date().toISOString()),
    // Collection repos always use real storage; preview routes suppress writes via suppressPersistence.
    fetimons: createFetimonCollectionRepository(storage),
    travel: createTravelStampRepository(storage, appContent.cities.length),
    travelIntent: createTravelIntentRepository(storage),
    achievements: createAchievementRepository(storage),
    replayProfile,
    secrets: createSecretsRepository(storage),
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
