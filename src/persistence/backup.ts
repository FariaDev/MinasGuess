import type { StorageLike } from './storage'
import {
  BACKUP_FORMAT_VERSION,
  MAX_BACKUP_BYTES,
  MINASGUESS_KEY_PREFIX,
  type BackupFile,
  type BackupImportResult,
  type BackupInspectionResult,
  type BackupSummary,
  type EnumerableStorage,
} from './backup-types'

export {
  BACKUP_FORMAT_VERSION,
  MAX_BACKUP_BYTES,
  MINASGUESS_KEY_PREFIX,
  type BackupFile,
  type BackupImportResult,
  type BackupInspectionResult,
  type BackupSummary,
  type EnumerableStorage,
} from './backup-types'
const TRAVEL_PROGRESS_KEY = `${MINASGUESS_KEY_PREFIX}travel_progress_v1`

export function createBackupPort(storage: StorageLike | null | undefined) {
  const exporter = createBackupExporter(storage)
  if (!exporter) return null
  const enumerable = storage as EnumerableStorage
  return {
    ...exporter,
    importJson(text: string): BackupImportResult {
      const validation = parseBackupText(text)
      if (!validation.ok) return { ok: false, restoredKeys: 0, error: validation.error }

      const entries = Object.entries(validation.file.data)

      let previous: ReadonlyMap<string, string>
      try {
        previous = readNamespace(enumerable)
      } catch {
        return { ok: false, restoredKeys: 0, error: 'Não foi possível acessar os dados deste navegador.' }
      }

      const serialized = entries.map(([key, value]) => [key, JSON.stringify(value)] as const)
      const incomingKeys = new Set(serialized.map(([key]) => key))
      try {
        // Write every incoming value before removing stale keys. If quota is
        // exhausted halfway through, the snapshot below can still restore the
        // overwritten values without having discarded unrelated progress.
        for (const [key, value] of serialized) enumerable.setItem(key, value)
        for (const key of previous.keys()) {
          if (!incomingKeys.has(key)) enumerable.removeItem(key)
        }
        return { ok: true, restoredKeys: entries.length, error: null }
      } catch {
        const rolledBack = restoreNamespace(enumerable, previous)
        return {
          ok: false,
          restoredKeys: 0,
          error: rolledBack
            ? 'Não foi possível restaurar a cópia. Seu progresso anterior foi mantido.'
            : 'Não foi possível restaurar a cópia nem recuperar todo o progresso anterior.',
        }
      }
    },
  }
}

function createBackupExporter(storage: StorageLike | null | undefined) {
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

export type BackupPort = NonNullable<ReturnType<typeof createBackupPort>>

/** Validate and summarize a backup without reading from or writing to browser storage. */
export async function inspectBackupFile(file: File): Promise<BackupInspectionResult> {
  if (file.size > MAX_BACKUP_BYTES) return { ok: false, error: 'A cópia excede o limite de 5 MiB.' }
  let text: string
  try {
    text = await file.text()
  } catch {
    return { ok: false, error: 'Não foi possível ler a cópia selecionada.' }
  }
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'A cópia excede o limite de 5 MiB.' }
  }
  const validation = parseBackupText(text)
  if (!validation.ok) return validation
  return { ok: true, summary: validation.summary }
}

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

function parseBackupText(text: string): ({ ok: true; file: BackupFile; summary: BackupSummary } | { ok: false; error: string }) {
  if (new TextEncoder().encode(text).byteLength > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'A cópia excede o limite de 5 MiB.' }
  }
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { ok: false, error: 'O arquivo não é um JSON válido.' }
  }
  return validateBackupFile(parsed)
}

function validateBackupFile(parsed: unknown): { ok: true; file: BackupFile; summary: BackupSummary } | { ok: false; error: string } {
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
  const data = item.data
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { ok: false, error: 'A cópia não tem dados de progresso válidos.' }
  }
  if (typeof item.exportedAt !== 'string' || !isCanonicalIsoDate(item.exportedAt)) {
    return { ok: false, error: 'A cópia não tem data de exportação válida.' }
  }
  const entries = Object.entries(data as Record<string, unknown>)
  for (const [key] of entries) {
    if (!key.startsWith(MINASGUESS_KEY_PREFIX)) {
      return { ok: false, error: `Chave inesperada no arquivo: ${key}` }
    }
  }
  const travel = (data as Record<string, unknown>)[TRAVEL_PROGRESS_KEY]
  const summary = summarizeTravel(travel)
  if (!summary.ok) return summary
  return {
    ok: true,
    file: { app: 'minasguess', format: BACKUP_FORMAT_VERSION, exportedAt: item.exportedAt, data: data as Record<string, unknown> },
    summary: { exportedAt: item.exportedAt, matches: summary.matches, discoveredCities: summary.discoveredCities },
  }
}

function isCanonicalIsoDate(value: string): boolean {
  const date = new Date(value)
  return Number.isFinite(date.getTime()) && date.toISOString() === value
}

function summarizeTravel(value: unknown): { ok: true; matches: number; discoveredCities: number } | { ok: false; error: string } {
  if (value === undefined) return { ok: true, matches: 0, discoveredCities: 0 }
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalidTravelSummary()
  const item = value as Record<string, unknown>
  const matches = item.partidasJogadas
  const cities = item.discoveredCities
  if (item.version !== 1 || typeof matches !== 'number' || !Number.isSafeInteger(matches) || matches < 0
    || !cities || typeof cities !== 'object' || Array.isArray(cities)) return invalidTravelSummary()
  const discoveredCities = Object.entries(cities as Record<string, unknown>)
    .filter(([cityId, cityName]) => Boolean(cityId) && typeof cityName === 'string' && Boolean(cityName)).length
  if (discoveredCities !== Object.keys(cities as Record<string, unknown>).length) return invalidTravelSummary()
  return { ok: true, matches, discoveredCities }
}

function invalidTravelSummary(): { ok: false; error: string } {
  return { ok: false, error: 'Os dados de viagem da cópia são inválidos.' }
}
