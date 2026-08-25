import { describe, expect, it } from 'vitest'
import {
  BACKUP_FORMAT_VERSION,
  createBackupPort,
  MINASGUESS_KEY_PREFIX,
} from './backup'
import { writeJson, type StorageLike } from './storage'

class MemoryStorage implements StorageLike {
  readonly map = new Map<string, string>()
  get length(): number { return this.map.size }
  key(index: number): string | null { return [...this.map.keys()][index] ?? null }
  getItem(key: string): string | null { return this.map.get(key) ?? null }
  setItem(key: string, value: string): void { this.map.set(key, value) }
  removeItem(key: string): void { this.map.delete(key) }
}

class OneShotFailingStorage extends MemoryStorage {
  failOnKey: string | null = null

  override setItem(key: string, value: string): void {
    if (key === this.failOnKey) {
      this.failOnKey = null
      throw new Error('quota')
    }
    super.setItem(key, value)
  }
}

const VALID_FILE = {
  app: 'minasguess',
  format: BACKUP_FORMAT_VERSION,
  exportedAt: '2026-08-21T10:00:00.000Z',
  data: {
    minasguess_travel_progress_v1: { version: 1, partidasJogadas: 2, discoveredCities: { andrelania: 'Andrelândia' }, processedResultIds: ['a', 'b'] },
    [`${MINASGUESS_KEY_PREFIX}ranking_classic_6r`]: [],
  },
}

describe('createBackupPort', () => {
  it('returns null when storage cannot enumerate keys', () => {
    const limited: StorageLike = { getItem: () => null, setItem: () => undefined }
    expect(createBackupPort(limited)).toBeNull()
    expect(createBackupPort(null)).toBeNull()
  })

  it('exports every minasguess key and skips foreign keys', () => {
    const storage = new MemoryStorage()
    writeJson(storage, 'minasguess_travel_progress_v1', VALID_FILE.data.minasguess_travel_progress_v1)
    storage.setItem('other_app_key', '{"secret":true}')

    const port = createBackupPort(storage)!
    const file = JSON.parse(port.exportJson('2026-08-21T10:00:00.000Z'))

    expect(file.app).toBe('minasguess')
    expect(file.format).toBe(BACKUP_FORMAT_VERSION)
    expect(file.exportedAt).toBe('2026-08-21T10:00:00.000Z')
    expect(Object.keys(file.data)).toEqual(['minasguess_travel_progress_v1'])
    expect(file.data.minasguess_travel_progress_v1.partidasJogadas).toBe(2)
  })

  it('builds a dated file name', () => {
    const port = createBackupPort(new MemoryStorage())!
    expect(port.exportFileName(new Date(2026, 7, 9))).toBe('minasguess-backup-2026-08-09.json')
  })

  it('restores a valid copy into a fresh browser and replaces stale progress', () => {
    const source = new MemoryStorage()
    writeJson(source, 'minasguess_travel_progress_v1', VALID_FILE.data.minasguess_travel_progress_v1)
    writeJson(source, 'minasguess_fetimon_collection_v1', { version: 1, foundIds: ['lobino'] })
    const exported = createBackupPort(source)!.exportJson('2026-08-21T10:00:00.000Z')

    const target = new MemoryStorage()
    writeJson(target, 'minasguess_travel_progress_v1', { version: 1, partidasJogadas: 99, discoveredCities: {}, processedResultIds: [] })
    target.setItem('minasguess_ranking_challenge_6r', '[]')

    const result = createBackupPort(target)!.importJson(exported)

    expect(result).toEqual({ ok: true, restoredKeys: 2, error: null })
    expect(JSON.parse(target.getItem('minasguess_travel_progress_v1')!)).toEqual(VALID_FILE.data.minasguess_travel_progress_v1)
    expect(target.getItem('minasguess_fetimon_collection_v1')).toContain('lobino')
    expect(target.getItem('minasguess_ranking_challenge_6r')).toBeNull()
  })

  it('rolls back the whole restore when storage fails after a partial write', () => {
    const target = new OneShotFailingStorage()
    const originalTravel = { version: 1, partidasJogadas: 9, discoveredCities: { lavras: 'Lavras' }, processedResultIds: ['old'] }
    writeJson(target, 'minasguess_travel_progress_v1', originalTravel)
    target.setItem('minasguess_ranking_challenge_6r', '[{"id":"old-ranking"}]')
    target.failOnKey = `${MINASGUESS_KEY_PREFIX}ranking_classic_6r`

    const result = createBackupPort(target)!.importJson(JSON.stringify(VALID_FILE))

    expect(result).toEqual({
      ok: false,
      restoredKeys: 0,
      error: 'Não foi possível restaurar a cópia. Seu progresso anterior foi mantido.',
    })
    expect(JSON.parse(target.getItem('minasguess_travel_progress_v1')!)).toEqual(originalTravel)
    expect(target.getItem('minasguess_ranking_challenge_6r')).toBe('[{"id":"old-ranking"}]')
    expect(target.getItem(`${MINASGUESS_KEY_PREFIX}ranking_classic_6r`)).toBeNull()
  })

  it.each([
    ['not json at all', 'O arquivo não é um JSON válido.'],
    ['{"app":"other"}', 'Este arquivo não foi gerado pelo MinasGuess.'],
    [`{"app":"minasguess","format":99,"exportedAt":"x","data":{}}`, 'Formato de cópia desconhecido (99). Atualize o jogo.'],
    [`{"app":"minasguess","format":${BACKUP_FORMAT_VERSION},"data":{}}`, 'A cópia não tem data de exportação válida.'],
    [`{"app":"minasguess","format":${BACKUP_FORMAT_VERSION},"exportedAt":"x"}`, 'A cópia não tem dados de progresso válidos.'],
    ['[]', 'O arquivo não é uma cópia do MinasGuess.'],
  ])('rejects %s', (text, error) => {
    const result = createBackupPort(new MemoryStorage())!.importJson(text)
    expect(result.ok).toBe(false)
    expect(result.restoredKeys).toBe(0)
    expect(result.error).toBe(error)
  })

  it('rejects files carrying keys outside the game namespace without touching storage', () => {
    const storage = new MemoryStorage()
    writeJson(storage, 'minasguess_travel_progress_v1', { version: 1, partidasJogadas: 0, discoveredCities: {}, processedResultIds: [] })
    const foreign = JSON.stringify({
      app: 'minasguess',
      format: BACKUP_FORMAT_VERSION,
      exportedAt: '2026-08-21T10:00:00.000Z',
      data: { evil_key: true },
    })

    const result = createBackupPort(storage)!.importJson(foreign)

    expect(result.ok).toBe(false)
    expect(result.error).toBe('Chave inesperada no arquivo: evil_key')
    expect(storage.getItem('minasguess_travel_progress_v1')).toContain('"partidasJogadas":0')
  })
})
