export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/** Keep the newest ids so dedupe still works without unbounded localStorage growth. */
export const PROCESSED_RESULT_ID_CAP = 200

export function capProcessedIds(ids: readonly string[], max = PROCESSED_RESULT_ID_CAP): string[] {
  if (ids.length <= max) return [...ids]
  return ids.slice(-max)
}

export function readJson(storage: StorageLike | null | undefined, key: string): unknown {
  if (!storage) return null
  try {
    return parseJson(storage.getItem(key))
  } catch {
    return null
  }
}

export function parseJson(value: string | null): unknown {
  if (!value) return null
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

/**
 * A read of the value the browser really holds, without the unsaved changes a
 * session storage keeps for this tab. `ok: false` means the read itself failed:
 * the caller must not assume either the old or the new value.
 */
export type PersistedRead = Readonly<{ ok: boolean; value: string | null }>

export type PersistedReader = (key: string) => PersistedRead

/**
 * Forgets the unsaved change this tab keeps for a key, so reads and the export
 * fall back to the value the browser really holds. Repositories call it when a
 * confirmed persisted value contradicts the pending queue: after a refused
 * write the queue must never look like a confirmed record (a spent Joker Card,
 * a passport another tab already moved).
 */
export type PendingDiscard = (key: string) => void

/** Repositories over a storage that keeps no pending queue have nothing to drop. */
export const noPendingDiscard: PendingDiscard = () => undefined

/** Default reader for repositories that own their storage directly. */
export function createPersistedReader(storage: StorageLike | null | undefined): PersistedReader {
  return (key) => {
    if (!storage) return { ok: false, value: null }
    try {
      return { ok: true, value: storage.getItem(key) }
    } catch {
      return { ok: false, value: null }
    }
  }
}

export function writeJson(storage: StorageLike | null | undefined, key: string, value: unknown): boolean {
  if (!storage) return false
  try {
    storage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    // Browser storage is optional; gameplay and results must remain usable.
    return false
  }
}
