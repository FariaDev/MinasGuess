import { createBackupPort, type BackupImportResult } from '../../persistence/backup'
import type { StorageLike } from '../../persistence/storage'

export type ProgressBackupCommands = Readonly<{
  available: boolean
  downloadBackup: () => void
  restoreFromFile: (file: File) => Promise<BackupImportResult>
}>

export function createProgressBackupCommands(storage: StorageLike | null | undefined): ProgressBackupCommands {
  const port = createBackupPort(storage)
  if (!port) return { available: false, downloadBackup: () => undefined, restoreFromFile: async () => ({ ok: false, restoredKeys: 0, error: 'Este navegador não permite cópia de dados.' }) }
  return {
    available: true,
    downloadBackup: () => {
      let payload: string
      let fileName: string
      try {
        payload = port.exportJson(new Date().toISOString())
        fileName = port.exportFileName(new Date())
      } catch (error) {
        reportFailure(error)
        return
      }
      const blob = new Blob([payload], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = fileName
      document.body.append(anchor)
      anchor.click()
      anchor.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1_000)
    },
    restoreFromFile: async (file: File) => {
      try {
        return port.importJson(await file.text())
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
