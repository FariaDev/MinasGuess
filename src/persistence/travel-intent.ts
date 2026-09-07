import type { StorageLike } from './storage'

/** Storage key for the optional tourism intention markers. */
export const TRAVEL_INTENT_KEY = 'minasguess_travel_intent_v1'

/** Alias that makes the storage name discoverable by tourism-focused callers. */
export const TOURISM_INTENT_KEY = TRAVEL_INTENT_KEY

export const TRAVEL_INTENT_VERSION = 1

/** A marked city can either be a future destination or a place already visited. */
export type TravelIntent = 'want-to-visit' | 'visited'

/** Domain name used by city-facing consumers. */
export type CityTravelIntent = TravelIntent

/** `null` is the third state: the city has no marker. */
export type TravelIntentState = TravelIntent | null

export type TravelIntentProgress = Readonly<{
  version: typeof TRAVEL_INTENT_VERSION
  intents: Readonly<Record<string, TravelIntent>>
}>

/** Names used by callers that describe this feature as tourism intent. */
export type TourismIntent = TravelIntent
export type TourismIntentState = TravelIntentState
export type TourismIntentProgress = TravelIntentProgress

export type TravelIntentRepository = Readonly<{
  /** Read the latest valid snapshot, or the in-memory snapshot when storage is unavailable. */
  read(): TravelIntentProgress
  /** Replace the session snapshot after an explicit backup restore. */
  reset(): TravelIntentProgress
  /** Set or clear a marker. Repeating the same update is idempotent. */
  set(cityId: string, intent: TravelIntentState): TravelIntentProgress
}>

/**
 * Create a small persistence repository for tourism intent.
 *
 * The stored representation is intentionally sparse: unmarked cities do not
 * need entries. This keeps backups compact and makes `null` a stable API
 * result without requiring a city catalog in this domain layer.
 */
export function createTravelIntentRepository(
  storage: StorageLike | null | undefined,
): TravelIntentRepository {
  let sessionProgress = normaliseProgress(readStored(storage))
  let storageWriteFailed = false

  const read = (): TravelIntentProgress => {
    const stored = readStored(storage)
    // A missing value is a valid empty snapshot. An unavailable storage is not:
    // retain changes made during this session when private browsing blocks it.
    if (stored.ok && !storageWriteFailed) sessionProgress = normaliseProgress(stored.value)
    return sessionProgress
  }

  const set = (cityId: string, intent: TravelIntentState): TravelIntentProgress => {
    const id = normaliseCityId(cityId)
    if (!id || !isTravelIntentState(intent)) return read()

    // Read at mutation time so two repository instances do not overwrite each
    // other's unrelated city updates when they share a working storage.
    const current = read()
    const currentIntent = hasOwn(current.intents, id) ? current.intents[id] ?? null : null
    if (currentIntent === intent) return current

    const intents = { ...current.intents }
    if (intent === null) delete intents[id]
    else intents[id] = intent
    sessionProgress = makeProgress(intents)
    storageWriteFailed = !persist(storage, sessionProgress)
    return sessionProgress
  }

  const reset = (): TravelIntentProgress => {
    sessionProgress = normaliseProgress(readStored(storage).value)
    storageWriteFailed = false
    return sessionProgress
  }

  return { read, reset, set }
}

function readStored(storage: StorageLike | null | undefined): { ok: boolean; value: unknown } {
  if (!storage) return { ok: false, value: null }
  try {
    const raw = storage.getItem(TRAVEL_INTENT_KEY)
    if (!raw) return { ok: true, value: null }
    try {
      return { ok: true, value: JSON.parse(raw) }
    } catch {
      // Corrupt JSON is treated as an empty progress snapshot. The repository
      // remains usable and the next successful update repairs the entry.
      return { ok: true, value: null }
    }
  } catch {
    return { ok: false, value: null }
  }
}

function persist(storage: StorageLike | null | undefined, progress: TravelIntentProgress): boolean {
  if (!storage) return false
  try {
    storage.setItem(TRAVEL_INTENT_KEY, JSON.stringify(progress))
    return true
  } catch {
    // Keep the in-memory progress. Browser storage is an optional capability.
    return false
  }
}

function normaliseProgress(value: unknown): TravelIntentProgress {
  const item = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {}
  const rawIntents = item.intents && typeof item.intents === 'object' && !Array.isArray(item.intents)
    ? item.intents as Record<string, unknown>
    : {}
  const intents: Record<string, TravelIntent> = {}
  for (const [rawCityId, rawIntent] of Object.entries(rawIntents)) {
    const cityId = normaliseCityId(rawCityId)
    if (cityId && isTravelIntent(rawIntent)) intents[cityId] = rawIntent
  }
  return makeProgress(intents)
}

function makeProgress(intents: Readonly<Record<string, TravelIntent>>): TravelIntentProgress {
  const ordered: Record<string, TravelIntent> = {}
  for (const cityId of Object.keys(intents).sort(compareCityIds)) {
    const intent = intents[cityId]
    if (intent) ordered[cityId] = intent
  }
  return { version: TRAVEL_INTENT_VERSION, intents: ordered }
}

function isTravelIntent(value: unknown): value is TravelIntent {
  return value === 'want-to-visit' || value === 'visited'
}

function isTravelIntentState(value: unknown): value is TravelIntentState {
  return value === null || isTravelIntent(value)
}

function normaliseCityId(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function hasOwn(record: Readonly<Record<string, unknown>>, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(record, key)
}

function compareCityIds(first: string, second: string): number {
  return first < second ? -1 : first > second ? 1 : 0
}
