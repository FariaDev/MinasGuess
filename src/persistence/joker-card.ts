import { readJson, type StorageLike, writeJson } from './storage'

/**
 * The Joker Card is a local-progress item: it belongs to the browser snapshot
 * (or to a restored copy), not to a global account. The game has no accounts.
 */
export const JOKER_CARD_KEY = 'minasguess_joker_card_v1'

export const JOKER_CARD_VERSION = 1

export type JokerCardProgress = Readonly<{
  version: typeof JOKER_CARD_VERSION
  /** City stamped by the card, or `null` while the card is still available. */
  usedCityId: string | null
  usedAt: string | null
}>

export type JokerCardUseStatus =
  | 'used'
  | 'already-used'
  | 'already-discovered'
  | 'all-discovered'
  | 'storage-failed'

export type JokerCardUseResult = Readonly<{
  status: JokerCardUseStatus
  progress: JokerCardProgress
}>

export type JokerCardContext = Readonly<{
  discoveredCities: Readonly<Record<string, string>>
  totalCities: number
}>

/**
 * Compare-and-set repository for the single-use card.
 *
 * `use` re-reads storage inside the same synchronous block that writes the
 * answer, so two tabs clicking at the same instant cannot both spend the same
 * card: the loser sees the winner's write and refuses. Merging is deliberately
 * not used here — a merge would resurrect an already spent card.
 */
export function createJokerCardRepository(
  storage: StorageLike | null | undefined,
  now: () => string = () => new Date().toISOString(),
) {
  let sessionProgress = normaliseProgress(readJson(storage, JOKER_CARD_KEY))
  let storageWriteFailed = false

  const read = (): JokerCardProgress => {
    if (!storageWriteFailed) sessionProgress = normaliseProgress(readJson(storage, JOKER_CARD_KEY))
    return sessionProgress
  }

  const reset = (): JokerCardProgress => {
    storageWriteFailed = false
    sessionProgress = normaliseProgress(readJson(storage, JOKER_CARD_KEY))
    return sessionProgress
  }

  const use = (cityId: string, context: JokerCardContext): JokerCardUseResult => {
    const current = normaliseProgress(readJson(storage, JOKER_CARD_KEY))
    sessionProgress = current
    if (current.usedCityId) return { status: 'already-used', progress: current }
    if (!cityId || context.discoveredCities[cityId]) return { status: 'already-discovered', progress: current }
    const total = Math.max(0, Math.floor(context.totalCities) || 0)
    if (total > 0 && Object.keys(context.discoveredCities).length >= total) {
      return { status: 'all-discovered', progress: current }
    }

    const next: JokerCardProgress = { version: JOKER_CARD_VERSION, usedCityId: cityId, usedAt: now() }
    if (writeJson(storage, JOKER_CARD_KEY, next)) {
      sessionProgress = next
      return { status: 'used', progress: next }
    }
    // The card is only spent when the browser confirms it: the caller must
    // release it instead of charging the player for nothing.
    storageWriteFailed = true
    sessionProgress = current
    return { status: 'storage-failed', progress: current }
  }

  /** Undo a spent card when the matching discovery could not be saved. */
  const release = (): JokerCardProgress => {
    const next = normaliseProgress(null)
    sessionProgress = next
    storageWriteFailed = !writeJson(storage, JOKER_CARD_KEY, next)
    return next
  }

  return { read, reset, use, release }
}

export type JokerCardRepository = ReturnType<typeof createJokerCardRepository>

export function isJokerCardAvailable(progress: JokerCardProgress): boolean {
  return progress.usedCityId === null
}

function normaliseProgress(value: unknown): JokerCardProgress {
  const item = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const usedCityId = typeof item.usedCityId === 'string' && item.usedCityId ? item.usedCityId : null
  const usedAt = usedCityId && typeof item.usedAt === 'string' && item.usedAt ? item.usedAt : null
  return { version: JOKER_CARD_VERSION, usedCityId, usedAt }
}
