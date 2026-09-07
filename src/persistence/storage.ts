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
    const value = storage.getItem(key)
    return value ? JSON.parse(value) : null
  } catch {
    return null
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
