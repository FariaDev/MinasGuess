import { readJson, type StorageLike, writeJson } from './storage'

export const BACKUP_REMINDER_KEY = 'minasguess_backup_reminder_v1'
export const BACKUP_REMINDER_VERSION = 1
export const BACKUP_REMINDER_THRESHOLD = 5

export type BackupReminder = Readonly<{
  version: typeof BACKUP_REMINDER_VERSION
  partidasJogadas: number
}>

export type BackupReminderRepository = Readonly<{
  read: () => BackupReminder | null
  /** Set the new baseline after a successful export or restore. */
  recordCheckpoint: (partidasJogadas: number) => BackupReminder | null
  /** True once five persisted partidas have happened since the baseline. */
  isDue: (partidasJogadas: number) => boolean
  /** Alias useful at UI boundaries where the state reads like a noun. */
  reminderDue: (partidasJogadas: number) => boolean
}>

/** Pure threshold rule kept separate so UI and persistence tests share one seam. */
export function backupReminderDue(
  partidasJogadas: number,
  checkpoint: BackupReminder | null,
  threshold = BACKUP_REMINDER_THRESHOLD,
): boolean {
  if (!Number.isFinite(partidasJogadas) || threshold <= 0) return false
  const current = Math.max(0, Math.floor(partidasJogadas))
  const baseline = checkpoint?.partidasJogadas ?? 0
  return current - baseline >= threshold
}

/**
 * Browser-local marker for the last successful backup operation.
 *
 * A missing storage is deliberately inert: the game can still render and play,
 * but neither the backup panel nor its recommendation should be inferred from
 * an unavailable persistence surface.
 */
export function createBackupReminderRepository(
  storage: StorageLike | null | undefined,
): BackupReminderRepository | null {
  if (!storage) return null

  const read = (): BackupReminder | null => normaliseReminder(readJson(storage, BACKUP_REMINDER_KEY))
  const recordCheckpoint = (partidasJogadas: number): BackupReminder | null => {
    const reminder: BackupReminder = {
      version: BACKUP_REMINDER_VERSION,
      partidasJogadas: normaliseCount(partidasJogadas),
    }
    writeJson(storage, BACKUP_REMINDER_KEY, reminder)
    // StorageLike intentionally has no read-after-write guarantee, so return
    // the value we just attempted to persist for callers that need immediate UI.
    return reminder
  }
  const isDue = (partidasJogadas: number): boolean => backupReminderDue(partidasJogadas, read())

  return { read, recordCheckpoint, isDue, reminderDue: isDue }
}

function normaliseReminder(value: unknown): BackupReminder | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const item = value as Record<string, unknown>
  if (item.version !== BACKUP_REMINDER_VERSION) return null
  if (typeof item.partidasJogadas !== 'number' || !Number.isFinite(item.partidasJogadas)) return null
  return {
    version: BACKUP_REMINDER_VERSION,
    partidasJogadas: normaliseCount(item.partidasJogadas),
  }
}

function normaliseCount(value: number): number {
  return Math.max(0, Math.floor(Number.isFinite(value) ? value : 0))
}
