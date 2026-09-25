import { describe, expect, it } from 'vitest'
import { createRankingRepository, customRankingStorageKey, type RankingAttempt } from './ranking'
import { createSessionStorage } from './session-storage'
import { createTravelStampRepository } from './travel-stamp'
import { readJson, type StorageLike } from './storage'

describe('local persistence adapters', () => {
  it('safely handles missing, malformed, and legacy ranking storage', () => {
    expect(createRankingRepository(null).read('classic')).toEqual([])
    const storage = memory({ minasguess_ranking_classic_6r: '{broken' })
    expect(createRankingRepository(storage).read('classic')).toEqual([])
    storage.setItem('minasguess_ranking_classic_6r', JSON.stringify([{ id: 'old', score: '20', hits: '1', elapsed: '7' }]))
    expect(createRankingRepository(storage).read('classic')[0]).toMatchObject({ id: 'old', mode: 'classic', score: 20, hits: 1, elapsed: 7 })
  })

  it('upserts idempotently, preserves date, sorts, trims, and keeps current attempt visible', () => {
    const storage = memory()
    const repository = createRankingRepository(storage)
    for (let index = 0; index < 11; index += 1) repository.record(attempt(`high-${index}`, 100 - index, 6 - (index % 2), index))
    const result = repository.record(attempt('current', 0, 0, 99, 'new-date'))

    expect(result.entries).toHaveLength(10)
    expect(result.position).toBe(11)
    expect(result.label).toBe('Rank local')
    expect(result.displayEntries).toHaveLength(5)
    expect(result.displayEntries.at(-1)?.id).toBe('current')
    repository.record(attempt('high-0', 200, 6, 1, 'replacement-date'))
    expect(repository.read('classic').find((entry) => entry.id === 'high-0')?.date).toBe('2026-07-10T00:00:00.000Z')
  })

  it('isolates Personalizado rankings from standard and from other rule combinations', () => {
    const storage = memory()
    const repository = createRankingRepository(storage)
    const threeRoundKey = customRankingStorageKey('classic', {
      roundDurationMs: 30_000,
      totalDurationMs: null,
      cityCount: 3,
      maxHints: 2,
      maxImages: 2,
    })
    const nineRoundKey = customRankingStorageKey('classic', {
      roundDurationMs: 30_000,
      totalDurationMs: null,
      cityCount: 9,
      maxHints: 2,
      maxImages: 2,
    })
    const watersKey = customRankingStorageKey('classic', {
      roundDurationMs: 30_000,
      totalDurationMs: null,
      cityCount: 3,
      maxHints: 2,
      maxImages: 2,
    }, 'aguas')

    repository.record({ ...attempt('custom-three', 200, 2, 10), total: 3 }, threeRoundKey)

    expect(repository.read('classic', threeRoundKey)).toHaveLength(1)
    expect(repository.read('classic', nineRoundKey)).toEqual([])
    expect(repository.read('classic', watersKey)).toEqual([])
    expect(repository.read('classic')).toEqual([])
  })

  it('discovers unique correct cities, supports suppression, legacy data, and reload idempotence', () => {
    const storage = memory({ minasguess_travel_progress_v1: JSON.stringify({ version: 1, partidasJogadas: 2, discoveredCities: { old: 'Antiga' } }) })
    const repository = createTravelStampRepository(storage, 30)
    const first = repository.apply(attempt('result-1', 0, 0, 0, undefined, [true, false, true], ['a', 'b', 'a']), { a: 'Cidade A', b: 'Cidade B' })
    expect(first.newCityIds).toEqual(['a'])
    expect(repository.read()).toMatchObject({ partidasJogadas: 3, discoveredCities: { old: 'Antiga', a: 'Cidade A' } })
    const reloaded = createTravelStampRepository(storage, 30)
    expect(reloaded.apply(attempt('result-1', 0, 0, 0, undefined, [true], ['a']), { a: 'Cidade A' }).newCityIds).toEqual([])
    expect(reloaded.read().partidasJogadas).toBe(3)
    reloaded.apply(attempt('preview', 0, 0, 0, undefined, [true], ['b']), { b: 'Cidade B' }, true)
    expect(reloaded.read().discoveredCities.b).toBeUndefined()
  })

  it('grants a Joker Card stamp without registering a match', () => {
    const storage = memory({ minasguess_travel_progress_v1: JSON.stringify({ version: 1, partidasJogadas: 4, discoveredCities: { old: 'Antiga' } }) })
    const repository = createTravelStampRepository(storage, 30)

    const granted = repository.discoverCity('caxambu', 'Caxambu')
    expect(granted).toMatchObject({ isNew: true, persisted: true })
    expect(granted.progress).toMatchObject({
      partidasJogadas: 4,
      discoveredCities: { old: 'Antiga', caxambu: 'Caxambu' },
    })
    expect(repository.read().partidasJogadas).toBe(4)
    // Repeating the same discovery is idempotent and reports no new stamp.
    expect(repository.discoverCity('caxambu', 'Caxambu')).toMatchObject({ isNew: false })
    expect(createTravelStampRepository(storage, 30).read().discoveredCities.caxambu).toBe('Caxambu')
  })

  it('reports a refused Joker Card stamp when the browser blocks the write', () => {
    const broken: StorageLike = { getItem: () => null, setItem: () => { throw new Error('quota') } }
    expect(createTravelStampRepository(broken, 30).discoverCity('caxambu', 'Caxambu')).toMatchObject({
      isNew: true,
      persisted: false,
    })
  })

  it('writes a refused attempt back so the passport keeps matching the browser', () => {
    // The browser refuses the stamp: the tab keeps the discovery in its pending
    // queue, and the undo is what makes screen, reads and export agree.
    const backing = new RefusingTravelBacking()
    const persistence = createSessionStorage(backing)
    const repository = createTravelStampRepository(persistence.storage, 30, persistence.readPersisted)
    const before = repository.read()
    const granted = repository.discoverCity('caxambu', 'Caxambu')
    expect(granted).toMatchObject({ isNew: true, persisted: false })
    expect(repository.read().discoveredCities).toEqual({ caxambu: 'Caxambu' })
    expect(backing.getItem('minasguess_travel_progress_v1')).toBeNull()

    expect(repository.restore(before)).toEqual({ progress: before, persisted: false })
    expect(repository.read().discoveredCities).toEqual({})
    const exported = readJson(persistence.exportStorage(), 'minasguess_travel_progress_v1') as
      | { discoveredCities: Record<string, string> }
      | null
    expect(exported?.discoveredCities).toEqual({})

    // A later refusal is not a lost passport: the snapshot of the tab is the
    // reference, and the write is retried by the next attempt.
    expect(repository.discoverCity('caxambu', 'Caxambu')).toMatchObject({ isNew: true, persisted: false })
  })

  it('adopts a moved passport without resurrecting the refused attempt or the snapshot', () => {
    // The browser holds Baependi, the Caxambu stamp of this tab is refused and
    // another tab (a restored copy) replaces the passport with Ouro Fino before
    // the undo runs.
    const backing = new RefusingTravelBacking(travelJson({ baependi: 'Baependi' }))
    const persistence = createSessionStorage(backing)
    const repository = createTravelStampRepository(
      persistence.storage,
      30,
      persistence.readPersisted,
      persistence.discardPending,
    )
    const before = repository.read()
    expect(before.discoveredCities).toEqual({ baependi: 'Baependi' })
    expect(repository.discoverCity('caxambu', 'Caxambu')).toMatchObject({ isNew: true, persisted: false })
    expect(repository.read().discoveredCities).toEqual({ baependi: 'Baependi', caxambu: 'Caxambu' })
    backing.values.set('minasguess_travel_progress_v1', travelJson({ 'ouro-fino': 'Ouro Fino' }))

    const restored = repository.restore(before)

    // The passport another tab moved is adopted whole: neither the refused
    // stamp nor the snapshot of this tab comes back.
    expect(restored.persisted).toBe(false)
    expect(restored.progress.discoveredCities).toEqual({ 'ouro-fino': 'Ouro Fino' })
    expect(repository.read().discoveredCities).toEqual({ 'ouro-fino': 'Ouro Fino' })
    const exported = readJson(persistence.exportStorage(), 'minasguess_travel_progress_v1') as
      | { discoveredCities: Record<string, string> }
      | null
    expect(exported?.discoveredCities).toEqual({ 'ouro-fino': 'Ouro Fino' })
    // The write of the other tab is still the persisted one.
    expect(backing.values.get('minasguess_travel_progress_v1')).toContain('ouro-fino')
  })

  it('adopts a passport another tab moved instead of overwriting it', () => {
    const storage = memory()
    const repository = createTravelStampRepository(storage, 30)
    const before = repository.read()
    storage.setItem('minasguess_travel_progress_v1', JSON.stringify({
      version: 1, partidasJogadas: 2, discoveredCities: { caxambu: 'Caxambu' }, processedResultIds: [],
    }))

    const restored = repository.restore(before)

    expect(restored.persisted).toBe(false)
    expect(restored.progress.discoveredCities).toEqual({ caxambu: 'Caxambu' })
    expect(repository.read().partidasJogadas).toBe(2)
    expect(JSON.parse(storage.getItem('minasguess_travel_progress_v1')!).discoveredCities).toEqual({ caxambu: 'Caxambu' })
  })

  it('reports an unconfirmed undo when the browser refuses the write', () => {
    const values = new Map<string, string>()
    const blocking: StorageLike = {
      getItem: (key) => values.get(key) ?? null,
      setItem: () => { throw new Error('quota') },
    }
    const repository = createTravelStampRepository(blocking, 30)

    expect(repository.restore(repository.read())).toEqual({ progress: repository.read(), persisted: false })
  })

  it('does not fail when storage access throws', () => {
    const broken: StorageLike = { getItem: () => { throw new Error('no storage') }, setItem: () => { throw new Error('no storage') } }
    expect(createRankingRepository(broken).record(attempt('safe', 1, 1, 1)).entries[0]?.id).toBe('safe')
    const safeTravel = createTravelStampRepository(broken, 30)
    expect(safeTravel.apply(attempt('safe-travel', 0, 0, 0, undefined, [true], ['a']), { a: 'A' }).newCityIds).toEqual(['a'])
    expect(safeTravel.read().discoveredCities).toEqual({ a: 'A' })
  })
})

function attempt(id: string, score: number, hits: number, elapsed: number, date = '2026-07-10T00:00:00.000Z', history: readonly (true | false | null)[] = [], cityOrder: readonly string[] = []): RankingAttempt {
  return { id, mode: 'classic', score, hits, total: Math.max(6, history.length), elapsed, remaining: 0, bonus: 0, status: 'completed', history, cityOrder, date }
}

function memory(seed: Record<string, string> = {}): StorageLike {
  const values = new Map(Object.entries(seed))
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) } }
}

/** Backing storage that refuses writes to the passport, like a full quota. */
class RefusingTravelBacking implements StorageLike {
  values = new Map<string, string>()
  constructor(seed: string | null = null) {
    if (seed) this.values.set('minasguess_travel_progress_v1', seed)
  }
  getItem(key: string) { return this.values.get(key) ?? null }
  setItem(key: string, value: string) {
    if (key === 'minasguess_travel_progress_v1') throw new Error('quota')
    this.values.set(key, value)
  }
}

function travelJson(discoveredCities: Record<string, string>): string {
  return JSON.stringify({ version: 1, partidasJogadas: 0, discoveredCities, processedResultIds: [] })
}
