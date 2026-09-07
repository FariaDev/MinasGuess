import type { StorageLike } from './storage'

export const BACKUP_FORMAT_VERSION = 1
export const MINASGUESS_KEY_PREFIX = 'minasguess_'
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024

/** Storage that can enumerate its keys (real localStorage qualifies). */
export type EnumerableStorage = StorageLike & Readonly<{
  readonly length: number
  key(index: number): string | null
  removeItem(key: string): void
}>

export type BackupFile = Readonly<{
  app: 'minasguess'
  format: typeof BACKUP_FORMAT_VERSION
  exportedAt: string
  data: Readonly<Record<string, unknown>>
}>

export type BackupImportResult = Readonly<{
  ok: boolean
  restoredKeys: number
  error: string | null
}>

export type BackupSummary = Readonly<{
  exportedAt: string
  matches: number
  discoveredCities: number
}>

export type BackupInspectionResult = Readonly<
  | { ok: true; summary: BackupSummary }
  | { ok: false; error: string }
>
