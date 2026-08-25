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

      let previous: ReadonlyMap<string, string>
      try {
        previous = readNamespace(storage)
      } catch {
        return { ok: false, restoredKeys: 0, error: 'Não foi possível acessar os dados deste navegador.' }
      }

      const serialized = entries.map(([key, value]) => [key, JSON.stringify(value)] as const)
      const incomingKeys = new Set(serialized.map(([key]) => key))
      try {
        // Write every incoming value before removing stale keys. If quota is
        // exhausted halfway through, the snapshot below can still restore the
        // overwritten values without having discarded unrelated progress.
        for (const [key, value] of serialized) storage.setItem(key, value)
        for (const key of previous.keys()) {
          if (!incomingKeys.has(key)) storage.removeItem(key)
        }
        return { ok: true, restoredKeys: entries.length, error: null }
      } catch {
        const rolledBack = restoreNamespace(storage, previous)
        return {
          ok: false,
          restoredKeys: 0,
          error: rolledBack
            ? 'Não foi possível restaurar a cópia. Seu progresso anterior foi mantido.'
            : 'Não foi possível restaurar a cópia nem recuperar todo o progresso anterior.',
        }
      }
    },
    exportFileName(now: Date): string {
      const day = String(now.getDate()).padStart(2, '0')
      const month = String(now.getMonth() + 1).padStart(2, '0')
      return `minasguess-backup-${now.getFullYear()}-${month}-${day}.json`
    },
  }
}

export type BackupPort = NonNullable<ReturnType<typeof createBackupPort>>

function readNamespace(storage: EnumerableStorage): ReadonlyMap<string, string> {
  const snapshot = new Map<string, string>()
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index)
    if (!key?.startsWith(MINASGUESS_KEY_PREFIX)) continue
    const value = storage.getItem(key)
    if (value !== null) snapshot.set(key, value)
  }
  return snapshot
}

function restoreNamespace(storage: EnumerableStorage, snapshot: ReadonlyMap<string, string>): boolean {
  try {
    const currentKeys = [...readNamespace(storage).keys()]
    // Removing only newly introduced keys first releases quota while leaving
    // untouched snapshot keys available until their original values return.
    for (const key of currentKeys) {
      if (!snapshot.has(key)) storage.removeItem(key)
    }
    for (const [key, value] of snapshot) storage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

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
