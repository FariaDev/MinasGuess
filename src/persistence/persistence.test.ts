import { describe, expect, it } from 'vitest'
import { createRankingRepository, customRankingStorageKey, type RankingAttempt } from './ranking'
import { createTravelStampRepository } from './travel-stamp'
import type { StorageLike } from './storage'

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
