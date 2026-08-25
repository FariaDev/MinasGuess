import { describe, expect, it } from 'vitest'
import {
  BACKUP_REMINDER_KEY,
  BACKUP_REMINDER_THRESHOLD,
  backupReminderDue,
  createBackupReminderRepository,
} from './backup-reminder'
import type { StorageLike } from './storage'

class MemoryStorage implements StorageLike {
  readonly values = new Map<string, string>()
  getItem(key: string): string | null { return this.values.get(key) ?? null }
  setItem(key: string, value: string): void { this.values.set(key, value) }
}

describe('backup reminder', () => {
  it('is recommended after five persisted partidas when no checkpoint exists', () => {
    const repository = createBackupReminderRepository(new MemoryStorage())!

    expect(repository.read()).toBeNull()
    expect(repository.isDue(BACKUP_REMINDER_THRESHOLD - 1)).toBe(false)
    expect(repository.isDue(BACKUP_REMINDER_THRESHOLD)).toBe(true)
  })

  it('resets the threshold after a successful checkpoint', () => {
    const storage = new MemoryStorage()
    const repository = createBackupReminderRepository(storage)!

    expect(repository.recordCheckpoint(7)).toEqual({ version: 1, partidasJogadas: 7 })
    expect(storage.getItem(BACKUP_REMINDER_KEY)).toContain('"partidasJogadas":7')
    expect(repository.isDue(11)).toBe(false)
    expect(repository.reminderDue(12)).toBe(true)
  })

  it('recovers malformed and fractional markers safely', () => {
    const storage = new MemoryStorage()
    const repository = createBackupReminderRepository(storage)!
    storage.setItem(BACKUP_REMINDER_KEY, JSON.stringify({ version: 99, partidasJogadas: 4 }))
    expect(repository.read()).toBeNull()
    expect(repository.isDue(4)).toBe(false)

    storage.setItem(BACKUP_REMINDER_KEY, JSON.stringify({ version: 1, partidasJogadas: 4.9 }))
    expect(repository.read()).toEqual({ version: 1, partidasJogadas: 4 })
    expect(repository.isDue(8)).toBe(false)
    expect(repository.isDue(9)).toBe(true)
  })

  it('keeps the feature disabled without storage', () => {
    expect(createBackupReminderRepository(null)).toBeNull()
    expect(backupReminderDue(50, null, BACKUP_REMINDER_THRESHOLD)).toBe(true)
  })
})
