import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EnumerableStorage } from '../../persistence/backup'
import { MAX_BACKUP_BYTES } from '../../persistence/backup'
import { createProgressBackupCommands } from './progress-backup'
import { createSessionStorage } from '../../persistence/session-storage'
import { writeJson } from '../../persistence/storage'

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
  it('can export this tab even when the browser denies key enumeration', () => {
    const storage = new MemoryStorage()
    Object.defineProperty(storage, 'length', { get() { throw new Error('SecurityError') } })
    vi.spyOn(storage, 'setItem').mockImplementation(() => { throw new Error('SecurityError') })
    const session = createSessionStorage(storage)
    writeJson(session.storage, 'minasguess_progress', { matches: 1 })
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:emergency')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    const commands = createProgressBackupCommands(storage, session.exportStorage)
    expect(commands.available).toBe(false)
    expect(commands.downloadBackup()).toBe(true)
    expect(download).toHaveBeenCalledOnce()
  })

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

  it('rejects an oversized restore before reading the file', async () => {
    const storage = new MemoryStorage()
    const text = vi.fn(async () => '{}')
    const file = { size: MAX_BACKUP_BYTES + 1, text } as unknown as File
    const result = await createProgressBackupCommands(storage).restoreFromFile(file)

    expect(result).toEqual({ ok: false, restoredKeys: 0, error: 'A cópia excede o limite de 5 MiB.' })
    expect(text).not.toHaveBeenCalled()
  })

  it('rejects a UTF-8 payload over the limit even when File.size is inaccurate', async () => {
    const storage = new MemoryStorage()
    const file = { size: 1, text: vi.fn(async () => '😀'.repeat(MAX_BACKUP_BYTES)) } as unknown as File
    const result = await createProgressBackupCommands(storage).restoreFromFile(file)

    expect(result).toEqual({ ok: false, restoredKeys: 0, error: 'A cópia excede o limite de 5 MiB.' })
  })
})
