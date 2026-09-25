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

  it('reads the persisted value without the unsaved changes of this tab', () => {
    const backing = new BrowserStorage()
    writeJson(backing, 'minasguess_joker_card_v1', { usedCityId: null })
    const session = createSessionStorage(backing)
    expect(readJson(session.storage, 'minasguess_joker_card_v1')).toEqual({ usedCityId: null })

    // A refused write stays visible for this tab and for the export...
    backing.rejectWrites = true
    expect(writeJson(session.storage, 'minasguess_joker_card_v1', { usedCityId: 'caxambu' })).toBe(false)
    expect(readJson(session.storage, 'minasguess_joker_card_v1')).toEqual({ usedCityId: 'caxambu' })
    expect(readJson(session.exportStorage(), 'minasguess_joker_card_v1')).toEqual({ usedCityId: 'caxambu' })
    // ...but the shared truth is what the browser holds, so a single-use item
    // can decide without trusting an unconfirmed write.
    expect(session.readPersisted('minasguess_joker_card_v1')).toEqual({ ok: true, value: JSON.stringify({ usedCityId: null }) })
  })

  it('forgets an unsaved change when the persisted value is the truth', () => {
    const backing = new BrowserStorage()
    writeJson(backing, 'minasguess_joker_card_v1', { usedCityId: null })
    const session = createSessionStorage(backing)
    backing.rejectWrites = true
    expect(writeJson(session.storage, 'minasguess_joker_card_v1', { usedCityId: 'caxambu' })).toBe(false)
    expect(readJson(session.storage, 'minasguess_joker_card_v1')).toEqual({ usedCityId: 'caxambu' })

    session.discardPending('minasguess_joker_card_v1')

    // Reads and the export fall back to the record the browser really holds...
    expect(readJson(session.storage, 'minasguess_joker_card_v1')).toEqual({ usedCityId: null })
    expect(readJson(session.exportStorage(), 'minasguess_joker_card_v1')).toEqual({ usedCityId: null })
    // ...and the failed save stays reported: nothing was confirmed.
    expect(session.getSnapshot()).toBe('failed')
  })

  it('keeps the last confirmed value when the browser cannot be read again', () => {
    const backing = new BrowserStorage()
    const session = createSessionStorage(backing)
    expect(writeJson(session.storage, 'minasguess_progress', { matches: 2 })).toBe(true)
    backing.rejectWrites = true
    backing.rejectReads = true
    expect(writeJson(session.storage, 'minasguess_progress', { matches: 3 })).toBe(false)

    session.discardPending('minasguess_progress')

    // A refused write is never promoted to the value the browser confirmed.
    expect(readJson(session.storage, 'minasguess_progress')).toEqual({ matches: 2 })
    expect(readJson(session.exportStorage(), 'minasguess_progress')).toEqual({ matches: 2 })
  })

  it('reports a failed persisted read instead of guessing which value the browser holds', () => {
    const backing = new BrowserStorage()
    const session = createSessionStorage(backing)
    backing.rejectReads = true

    expect(session.readPersisted('minasguess_joker_card_v1')).toEqual({ ok: false, value: null })
    expect(session.getSnapshot()).toBe('failed')
    expect(createSessionStorage(null).readPersisted('minasguess_joker_card_v1')).toEqual({ ok: false, value: null })
  })
})
