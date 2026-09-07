import { describe, expect, it, vi } from 'vitest'
import { createBackupPort, type EnumerableStorage } from './backup'
import { createSessionStorage } from './session-storage'
import { readJson, writeJson } from './storage'

class BrowserStorage implements EnumerableStorage {
  values = new Map<string, string>()
  rejectWrites = false
  rejectReads = false
  get length() { return this.values.size }
  key(index: number) { return [...this.values.keys()][index] ?? null }
  getItem(key: string) {
    if (this.rejectReads) throw new Error('blocked')
    return this.values.get(key) ?? null
  }
  setItem(key: string, value: string) {
    if (this.rejectWrites) throw new Error('quota')
    this.values.set(key, value)
  }
  removeItem(key: string) { this.values.delete(key) }
}

describe('session progress when browser storage fails', () => {
  it('reports a failed save and exports the newest unsaved progress plus older unread keys', () => {
    const backing = new BrowserStorage()
    writeJson(backing, 'minasguess_progress', { matches: 2 })
    writeJson(backing, 'minasguess_ranking_custom_old', [{ score: 400 }])
    writeJson(backing, 'unrelated_private_key', { secret: 'not part of backup' })
    const session = createSessionStorage(backing)
    const notify = vi.fn()
    session.subscribe(notify)
    expect(readJson(session.storage, 'minasguess_progress')).toEqual({ matches: 2 })
    backing.rejectWrites = true

    expect(writeJson(session.storage, 'minasguess_progress', { matches: 3 })).toBe(false)
    expect(session.getSnapshot()).toBe('failed')
    expect(notify).toHaveBeenCalledOnce()
    expect(readJson(session.storage, 'minasguess_progress')).toEqual({ matches: 3 })
    expect(readJson(backing, 'minasguess_progress')).toEqual({ matches: 2 })
    const file = JSON.parse(createBackupPort(session.exportStorage())!.exportJson('2026-09-05T12:00:00Z'))
    expect(file.data).toEqual({
      minasguess_progress: { matches: 3 },
      minasguess_ranking_custom_old: [{ score: 400 }],
    })
  })

  it('keeps and exports progress when localStorage is absent', () => {
    const session = createSessionStorage(null)
    expect(writeJson(session.storage, 'minasguess_progress', { matches: 1 })).toBe(false)
    expect(session.getSnapshot()).toBe('unavailable')
    expect(readJson(session.storage, 'minasguess_progress')).toEqual({ matches: 1 })
    expect(readJson(session.exportStorage(), 'minasguess_progress')).toEqual({ matches: 1 })
  })

  it('reports read denial and preserves already observed and pending values for export', () => {
    const backing = new BrowserStorage()
    writeJson(backing, 'minasguess_progress', { matches: 2 })
    const session = createSessionStorage(backing)
    readJson(session.storage, 'minasguess_progress')
    backing.rejectReads = true
    expect(readJson(session.storage, 'minasguess_progress')).toEqual({ matches: 2 })
    expect(session.getSnapshot()).toBe('failed')
    expect(readJson(session.exportStorage(), 'minasguess_progress')).toEqual({ matches: 2 })
  })

  it('does not resurrect removed persisted keys and discards stale pending values after a successful restore', () => {
    const backing = new BrowserStorage()
    const session = createSessionStorage(backing)
    expect(writeJson(session.storage, 'minasguess_removed', { matches: 1 })).toBe(true)
    backing.removeItem('minasguess_removed')
    expect(session.exportStorage().getItem('minasguess_removed')).toBeNull()
    backing.rejectWrites = true
    writeJson(session.storage, 'minasguess_progress', { matches: 3 })
    backing.rejectWrites = false
    writeJson(backing, 'minasguess_progress', { matches: 8 })
    session.resetAfterRestore()
    expect(session.getSnapshot()).toBe('available')
    expect(readJson(session.storage, 'minasguess_progress')).toEqual({ matches: 8 })
  })
})
