import type { StorageLike } from './storage'

export const BACKUP_FORMAT_VERSION = 1
export const MINASGUESS_KEY_PREFIX = 'minasguess_'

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

function isEnumerableStorage(storage: StorageLike | null | undefined): storage is EnumerableStorage {
  return Boolean(storage)
    && typeof (storage as EnumerableStorage).length === 'number'
    && typeof (storage as EnumerableStorage).key === 'function'
    && typeof (storage as EnumerableStorage).removeItem === 'function'
}

export function createBackupPort(storage: StorageLike | null | undefined) {
  if (!isEnumerableStorage(storage)) return null
  return {
    exportJson(exportedAt: string): string {
      const data: Record<string, unknown> = {}
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index)
        if (!key || !key.startsWith(MINASGUESS_KEY_PREFIX)) continue
        const value = storage.getItem(key)
        if (value === null) continue
        try {
          data[key] = JSON.parse(value)
        } catch {
          throw new Error(`Entrada corrompida no navegador: ${key}`)
        }
      }
      const file: BackupFile = { app: 'minasguess', format: BACKUP_FORMAT_VERSION, exportedAt, data }
      return JSON.stringify(file)
    },
    importJson(text: string): BackupImportResult {
      let parsed: unknown
      try {
        parsed = JSON.parse(text)
      } catch {
        return { ok: false, restoredKeys: 0, error: 'O arquivo não é um JSON válido.' }
      }
      const validation = validateBackupFile(parsed)
      if (!validation.ok) return { ok: false, restoredKeys: 0, error: validation.error }

      const entries = Object.entries(validation.file.data)
      for (const [key] of entries) {
        if (!key.startsWith(MINASGUESS_KEY_PREFIX)) {
          return { ok: false, restoredKeys: 0, error: `Chave inesperada no arquivo: ${key}` }
        }
      }
      const staleKeys: string[] = []
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index)
        if (key?.startsWith(MINASGUESS_KEY_PREFIX)) staleKeys.push(key)
      }
      for (const key of staleKeys) storage.removeItem(key)
      for (const [key, value] of entries) storage.setItem(key, JSON.stringify(value))
      return { ok: true, restoredKeys: entries.length, error: null }
    },
    exportFileName(now: Date): string {
      const day = String(now.getDate()).padStart(2, '0')
      const month = String(now.getMonth() + 1).padStart(2, '0')
      return `minasguess-backup-${now.getFullYear()}-${month}-${day}.json`
    },
  }
}

export type BackupPort = NonNullable<ReturnType<typeof createBackupPort>>

function validateBackupFile(parsed: unknown): { ok: true; file: BackupFile } | { ok: false; error: string } {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'O arquivo não é uma cópia do MinasGuess.' }
  }
  const item = parsed as Record<string, unknown>
  if (item.app !== 'minasguess') {
    return { ok: false, error: 'Este arquivo não foi gerado pelo MinasGuess.' }
  }
  if (item.format !== BACKUP_FORMAT_VERSION) {
    return { ok: false, error: `Formato de cópia desconhecido (${String(item.format)}). Atualize o jogo.` }
  }
  if (typeof item.exportedAt !== 'string') {
    return { ok: false, error: 'A cópia não tem data de exportação válida.' }
  }
  const data = item.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'A cópia não tem dados de progresso válidos.' }
  }
  return { ok: true, file: { app: 'minasguess', format: BACKUP_FORMAT_VERSION, exportedAt: item.exportedAt, data: data as Record<string, unknown> } }
}
