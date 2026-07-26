import { describe, expect, it } from 'vitest'
import type { FetimonId } from '../collectibles/catalog'
import { createFetimonCollectionRepository, FETIMON_COLLECTION_KEY } from './fetimon-collection'
import type { StorageLike } from './storage'

describe('Fetimon collection persistence', () => {
  it('starts empty and persists a first discovery', () => {
    const storage = memory()
    const repository = createFetimonCollectionRepository(storage)

    expect(repository.read()).toEqual({ version: 1, foundIds: [] })
    expect(repository.discover('lobino')).toEqual({
      isNew: true,
      progress: { version: 1, foundIds: ['lobino'] },
    })
    expect(createFetimonCollectionRepository(storage).read().foundIds).toEqual(['lobino'])
  })

  it('deduplicates discoveries and keeps catalog order', () => {
    const repository = createFetimonCollectionRepository(memory())

    expect(repository.discover('capirina').isNew).toBe(true)
    expect(repository.discover('lobino').progress.foundIds).toEqual(['lobino', 'capirina'])
    expect(repository.discover('capirina').isNew).toBe(false)
    expect(repository.read().foundIds).toEqual(['lobino', 'capirina'])
  })

  it('ignores corrupt values, unknown ids and duplicate persisted ids', () => {
    const storage = memory({
      [FETIMON_COLLECTION_KEY]: JSON.stringify({
        version: 99,
        foundIds: ['tourelo', 'unknown', 'tourelo', null],
      }),
    })
    const repository = createFetimonCollectionRepository(storage)

    expect(repository.read()).toEqual({ version: 1, foundIds: ['tourelo'] })
    expect(repository.discover('invalid' as FetimonId)).toEqual({
      isNew: false,
      progress: { version: 1, foundIds: ['tourelo'] },
    })

    const broken = memory({ [FETIMON_COLLECTION_KEY]: '{not-json' })
    expect(createFetimonCollectionRepository(broken).read().foundIds).toEqual([])
  })

  it('retains session progress when storage is absent or throws', () => {
    const withoutStorage = createFetimonCollectionRepository(null)
    withoutStorage.discover('lobino')
    expect(withoutStorage.read().foundIds).toEqual(['lobino'])

    const broken: StorageLike = {
      getItem: () => { throw new Error('blocked') },
      setItem: () => { throw new Error('blocked') },
    }
    const repository = createFetimonCollectionRepository(broken)
    repository.discover('capirina')
    expect(repository.read().foundIds).toEqual(['capirina'])
  })
})

function memory(initial: Readonly<Record<string, string>> = {}): StorageLike {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }
}
