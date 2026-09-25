import { describe, expect, it } from 'vitest'
import { createJokerCardRepository, JOKER_CARD_KEY } from './joker-card'
import type { StorageLike } from './storage'

const NOW = '2026-09-24T12:00:00.000Z'
const CONTEXT = { discoveredCities: { varginha: 'Varginha' }, totalCities: 50 }

describe('Joker Card persistence', () => {
  it('is available from the first visit and spends only once', () => {
    const storage = memory()
    const repository = createJokerCardRepository(storage, () => NOW)

    expect(repository.read()).toEqual({ version: 1, usedCityId: null, usedAt: null })
    expect(repository.use('caxambu', CONTEXT)).toEqual({
      status: 'used',
      progress: { version: 1, usedCityId: 'caxambu', usedAt: NOW },
    })
    expect(repository.read().usedCityId).toBe('caxambu')

    // A second repository over the same storage still sees a spent card.
    const reopened = createJokerCardRepository(storage, () => NOW)
    expect(reopened.use('baependi', CONTEXT).status).toBe('already-used')
    expect(reopened.read().usedCityId).toBe('caxambu')
  })

  it('refuses a city that is already discovered without spending the card', () => {
    const repository = createJokerCardRepository(memory(), () => NOW)

    expect(repository.use('varginha', CONTEXT)).toEqual({
      status: 'already-discovered',
      progress: { version: 1, usedCityId: null, usedAt: null },
    })
    expect(repository.read().usedCityId).toBeNull()
  })

  it('informs a complete passport without spending the card', () => {
    const repository = createJokerCardRepository(memory(), () => NOW)

    const discovered = repository.use('caxambu', { discoveredCities: { caxambu: 'Caxambu' }, totalCities: 1 })
    expect(discovered.status).toBe('already-discovered')

    // Every city of the catalog is already stamped (the stale id keeps the
    // count at the total), so the last locked name must not be spendable.
    const allDiscovered = repository.use('pouso-alegre', {
      discoveredCities: { caxambu: 'Caxambu', 'cidade-antiga': 'Cidade Antiga' },
      totalCities: 2,
    })
    expect(allDiscovered.status).toBe('all-discovered')
    expect(allDiscovered.progress.usedCityId).toBeNull()
    expect(repository.read().usedCityId).toBeNull()
  })

  it('lets the first tab win when two tabs spend the same card', () => {
    const storage = memory()
    const tabA = createJokerCardRepository(storage, () => NOW)
    const tabB = createJokerCardRepository(storage, () => NOW)

    expect(tabA.use('caxambu', CONTEXT).status).toBe('used')
    // Tab B still holds its own snapshot; the compare-and-set re-reads storage.
    expect(tabB.use('baependi', CONTEXT).status).toBe('already-used')
    expect(JSON.parse(storage.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('caxambu')
  })

  it('reports a blocked write and keeps the card available', () => {
    const storage: StorageLike = {
      getItem: () => null,
      setItem: () => { throw new Error('quota') },
    }
    const repository = createJokerCardRepository(storage, () => NOW)

    expect(repository.use('caxambu', CONTEXT)).toEqual({
      status: 'storage-failed',
      progress: { version: 1, usedCityId: null, usedAt: null },
    })
    expect(repository.read().usedCityId).toBeNull()
  })

  it('releases a spent card when the discovery cannot be saved', () => {
    const storage = memory()
    const repository = createJokerCardRepository(storage, () => NOW)

    expect(repository.use('caxambu', CONTEXT).status).toBe('used')
    expect(repository.release()).toEqual({ version: 1, usedCityId: null, usedAt: null })
    expect(repository.use('baependi', CONTEXT).status).toBe('used')
  })

  it('ignores corrupt snapshots and reads a restored copy', () => {
    const corrupt = memory({ [JOKER_CARD_KEY]: '{not-json' })
    expect(createJokerCardRepository(corrupt).read().usedCityId).toBeNull()

    const restored = memory({
      [JOKER_CARD_KEY]: JSON.stringify({ version: 1, usedCityId: 'varginha', usedAt: NOW }),
    })
    const repository = createJokerCardRepository(restored, () => NOW)
    expect(repository.read()).toMatchObject({ usedCityId: 'varginha', usedAt: NOW })
    repository.reset()
    expect(repository.read().usedCityId).toBe('varginha')
  })
})

function memory(initial: Readonly<Record<string, string>> = {}): StorageLike {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }
}
