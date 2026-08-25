import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EnumerableStorage } from '../../persistence/backup'
import { createProgressBackupCommands } from './progress-backup'

class MemoryStorage implements EnumerableStorage {
  readonly values = new Map<string, string>()
  get length() { return this.values.size }
  getItem(key: string): string | null { return this.values.get(key) ?? null }
  setItem(key: string, value: string): void { this.values.set(key, value) }
  removeItem(key: string): void { this.values.delete(key) }
  key(index: number): string | null { return [...this.values.keys()][index] ?? null }
}

afterEach(() => vi.restoreAllMocks())

describe('progress backup commands', () => {
  it('reports whether the browser download was started', () => {
    const storage = new MemoryStorage()
    storage.setItem('minasguess_progress', JSON.stringify({ matches: 5 }))
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:minasguess-backup')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)

    const commands = createProgressBackupCommands(storage)

    expect(commands.downloadBackup()).toBe(true)
    expect(createObjectUrl).toHaveBeenCalledOnce()
  })

  it('returns false when storage is unavailable or the download cannot be created', () => {
    expect(createProgressBackupCommands(null).downloadBackup()).toBe(false)

    const storage = new MemoryStorage()
    storage.setItem('minasguess_corrupted', '{')
    vi.spyOn(console, 'error').mockImplementation(() => undefined)

    expect(createProgressBackupCommands(storage).downloadBackup()).toBe(false)
  })
})
