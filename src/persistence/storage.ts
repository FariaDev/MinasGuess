export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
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

export function writeJson(storage: StorageLike | null | undefined, key: string, value: unknown): void {
  if (!storage) return
  try {
    storage.setItem(key, JSON.stringify(value))
  } catch {
    // Browser storage is optional; gameplay and results must remain usable.
  }
}
