import type { BackupFile, BackupImportResult, EnumerableStorage } from '../../persistence/backup-types'
import type { StorageLike } from '../../persistence/storage'

const BACKUP_FORMAT_VERSION = 1
const MAX_BACKUP_BYTES = 5 * 1024 * 1024
const MINASGUESS_KEY_PREFIX = 'minasguess_'

export type ProgressBackupCommands = Readonly<{
  available: boolean
  downloadBackup: () => boolean
  restoreFromFile: (file: File) => Promise<BackupImportResult>
}>

export function createProgressBackupCommands(
  storage: StorageLike | null | undefined,
  exportStorage?: () => EnumerableStorage,
): ProgressBackupCommands {
  const port = createBackupPort(storage)
  return {
    available: port !== null,
    downloadBackup: () => {
      try {
        const exportPort = exportStorage ? createBackupPort(exportStorage()) : port
        if (!exportPort) return false
        const payload = exportPort.exportJson(new Date().toISOString())
        const fileName = exportPort.exportFileName(new Date())
        const blob = new Blob([payload], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = fileName
        document.body.append(anchor)
        anchor.click()
        anchor.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
        return true
      } catch (error) {
        reportFailure(error)
        return false
      }
    },
    restoreFromFile: async (file: File) => {
      try {
        if (!port) return { ok: false, restoredKeys: 0, error: 'Este navegador não permite restaurar dados.' }
        if (file.size > MAX_BACKUP_BYTES) return { ok: false, restoredKeys: 0, error: 'A cópia excede o limite de 5 MiB.' }
        const { createBackupPort: createRestorePort } = await import('../../persistence/backup')
        const restorePort = createRestorePort(storage)
        if (!restorePort) return { ok: false, restoredKeys: 0, error: 'Este navegador não permite restaurar dados.' }
        return restorePort.importJson(await file.text())
      } catch (error) {
        reportFailure(error)
        return { ok: false, restoredKeys: 0, error: 'Não foi possível ler a cópia selecionada.' }
      }
    },
  }
}

function reportFailure(error: unknown): void {
  console.error('MinasGuess backup failed', error)
}

/** Keep gesture initiated exports synchronous and inside the initial app chunk. */
function createBackupPort(storage: StorageLike | null | undefined) {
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
    exportFileName(now: Date): string {
      const day = String(now.getDate()).padStart(2, '0')
      const month = String(now.getMonth() + 1).padStart(2, '0')
      return `minasguess-backup-${now.getFullYear()}-${month}-${day}.json`
    },
  }
}

function isEnumerableStorage(storage: StorageLike | null | undefined): storage is EnumerableStorage {
  try {
    return Boolean(storage)
      && typeof (storage as EnumerableStorage).length === 'number'
      && typeof (storage as EnumerableStorage).key === 'function'
      && typeof (storage as EnumerableStorage).removeItem === 'function'
  } catch {
    return false
  }
}
