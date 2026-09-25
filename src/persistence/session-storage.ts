import type { EnumerableStorage } from './backup-types'
import type { PersistedRead, StorageLike } from './storage'

const MINASGUESS_KEY_PREFIX = 'minasguess_'

export type PersistenceStatus = 'available' | 'unavailable' | 'failed'

/** Keep attempted progress available for this tab and emergency export even if a write fails. */
export function createSessionStorage(backing: StorageLike | null) {
  const observed = new Map<string, string>()
  const pending = new Map<string, string>()
  const listeners = new Set<() => void>()
  let status: PersistenceStatus = backing ? 'available' : 'unavailable'
  const fail = () => {
    if (status !== 'available') return
    status = 'failed'
    for (const listener of listeners) listener()
  }
  const storage: StorageLike = {
    getItem(key) {
      if (pending.has(key)) return pending.get(key)!
      try {
        const value = backing?.getItem(key) ?? null
        if (value === null) observed.delete(key)
        else observed.set(key, value)
        return value
      } catch {
        fail()
        return observed.get(key) ?? null
      }
    },
    setItem(key, value) {
      pending.set(key, value)
      try {
        if (!backing) throw new Error('Armazenamento indisponível')
        backing.setItem(key, value)
        // Only a confirmed write becomes the last known browser value: a refused
        // one stays in the pending queue, but it must not be exported as if the
        // browser had accepted it.
        observed.set(key, value)
        pending.delete(key)
      } catch (error) {
        fail()
        throw error
      }
    },
  }

  /**
   * Reads the value the browser really holds, ignoring unsaved changes kept by
   * this tab. A single-use item needs the shared truth to decide: the pending
   * queue of a tab that failed to write must never look like a confirmed write
   * (nor like another tab's record).
   */
  const readPersisted = (key: string): PersistedRead => {
    if (!backing) return { ok: false, value: null }
    try {
      const value = backing.getItem(key)
      if (value === null) observed.delete(key)
      else observed.set(key, value)
      return { ok: true, value }
    } catch {
      fail()
      return { ok: false, value: null }
    }
  }

  return {
    storage,
    getSnapshot: (): PersistenceStatus => status,
    readPersisted,
    /**
     * Forgets an unsaved change of this tab. Called when a confirmed persisted
     * value contradicts the pending queue: from then on reads and the export
     * show the shared truth, not the refused attempt. The last known browser
     * value is refreshed first when it can be read; when it cannot, `observed`
     * keeps the last value the browser confirmed instead of promoting a refused
     * write — the queue never turns a failed save into a confirmed record.
     */
    discardPending(key: string) {
      readPersisted(key)
      pending.delete(key)
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    resetAfterRestore() {
      observed.clear()
      pending.clear()
      status = backing ? 'available' : 'unavailable'
      for (const listener of listeners) listener()
    },
    /** Export what can be read, overlaid with unsaved changes from this tab. Never write to the browser. */
    exportStorage(): EnumerableStorage {
      const values = new Map(observed)
      const enumerable = backing as Partial<EnumerableStorage> | null
      try {
        if (enumerable && typeof enumerable.length === 'number' && typeof enumerable.key === 'function') {
          // Enumeration is authoritative for persisted keys removed from another tab.
          values.clear()
          for (let index = 0; index < enumerable.length; index += 1) {
            const key = enumerable.key(index)
            if (!key?.startsWith(MINASGUESS_KEY_PREFIX)) continue
            const value = backing!.getItem(key)
            if (value !== null) values.set(key, value)
          }
        }
      } catch {
        fail()
        // Unreadable older entries cannot be recovered; the UI labels this as a tab copy.
        for (const [key, value] of observed) if (!values.has(key)) values.set(key, value)
      }
      for (const [key, value] of pending) values.set(key, value)
      return {
        get length() { return values.size },
        key: (index) => [...values.keys()][index] ?? null,
        getItem: (key) => values.get(key) ?? null,
        setItem: (key, value) => { values.set(key, value) },
        removeItem: (key) => { values.delete(key) },
      }
    },
  }
}
