import { describe, expect, it } from 'vitest'
import manifestJson from '../../content/generated/content-manifest.json'
import { contentManifestSchema } from '../../content/schema'
import { createAchievementRepository } from '../../persistence/achievements'
import { createJokerCardRepository, JOKER_CARD_KEY } from '../../persistence/joker-card'
import { createSecretsRepository } from '../../persistence/secrets'
import type { StorageLike } from '../../persistence/storage'
import { createTravelStampRepository, TRAVEL_PROGRESS_KEY } from '../../persistence/travel-stamp'
import { createJokerCardCommands } from './joker-card'

const content = contentManifestSchema.parse(manifestJson)
const NOW = '2026-09-24T15:00:00.000Z'

describe('Carta Coringa command', () => {
  it('stamps a locked city without registering a match, hit, score or achievement', () => {
    const storage = memory()
    const commands = commandFor(storage)

    const result = commands.use('caxambu')

    expect(result.status).toBe('used')
    expect(result.cityName).toBe('Caxambu')
    expect(result.travel.discoveredCities).toEqual({ caxambu: 'Caxambu' })
    expect(result.travel.partidasJogadas).toBe(0)
    expect(result.travel.processedResultIds).toEqual([])
    // Result achievements stay empty: the card is not a match result.
    expect(createAchievementRepository(storage).read().unlockedIds).toEqual([])
  })

  it('counts the discovery in the city secrets of the Collection', () => {
    const discoverNine = Object.fromEntries(content.cities.slice(0, 9).map((city) => [city.id, city.name]))
    const storage = memory({
      [TRAVEL_PROGRESS_KEY]: JSON.stringify({
        version: 1,
        partidasJogadas: 9,
        discoveredCities: discoverNine,
        processedResultIds: ['older'],
      }),
    })
    const commands = commandFor(storage)

    const result = commands.use(content.cities[9]!.id)

    expect(result.status).toBe('used')
    expect(result.unlockedSecretTitles).toEqual(['Dez carimbos no bolso'])
    expect(result.secrets.unlockedIds).toEqual(['passport-ten'])
    expect(result.travel.partidasJogadas).toBe(9)
  })

  it('never spends the card on an already discovered city', () => {
    const storage = memory({
      [TRAVEL_PROGRESS_KEY]: JSON.stringify({
        version: 1,
        partidasJogadas: 1,
        discoveredCities: { caxambu: 'Caxambu' },
        processedResultIds: ['older'],
      }),
    })
    const commands = commandFor(storage)

    expect(commands.use('caxambu')).toMatchObject({ status: 'already-discovered', cityName: null })
    // Untouched card: nothing is written until it is really spent.
    expect(storage.getItem(JOKER_CARD_KEY)).toBeNull()
    expect(JSON.parse(storage.getItem(TRAVEL_PROGRESS_KEY)!).discoveredCities).toEqual({ caxambu: 'Caxambu' })
  })

  it('reports a full passport without spending the card', () => {
    // Every city already stamped, plus one id from an older catalog: the last
    // locked name can still be inspected even though the passport is full.
    const almostAll = Object.fromEntries(content.cities.slice(1).map((city) => [city.id, city.name]))
    const storage = memory({
      [TRAVEL_PROGRESS_KEY]: JSON.stringify({
        version: 1,
        partidasJogadas: 3,
        discoveredCities: { ...almostAll, 'cidade-antiga': 'Cidade Antiga' },
        processedResultIds: [],
      }),
    })

    const result = commandFor(storage).use(content.cities[0]!.id)
    expect(result.status).toBe('all-discovered')
    expect(result.cityName).toBeNull()
    expect(storage.getItem(JOKER_CARD_KEY)).toBeNull()
  })

  it('lets only the first tab stamp a city with the same card', () => {
    const storage = memory()
    const tabA = commandFor(storage)
    const tabB = commandFor(storage)

    expect(tabA.use('caxambu').status).toBe('used')
    const secondTab = tabB.use(content.cities[1]!.id)
    expect(secondTab.status).toBe('already-used')
    expect(secondTab.cityName).toBeNull()
    expect(Object.keys(JSON.parse(storage.getItem(TRAVEL_PROGRESS_KEY)!).discoveredCities)).toEqual(['caxambu'])
    expect(JSON.parse(storage.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('caxambu')
  })

  it('releases the card when the browser refuses to save the discovery', () => {
    // The card is charged, but the stamp cannot be saved: the player must not
    // lose the card for a discovery that never happened.
    const storage = failingOn(TRAVEL_PROGRESS_KEY)
    const commands = commandFor(storage)

    const result = commands.use('caxambu')

    expect(result.status).toBe('storage-failed')
    expect(result.cityName).toBeNull()
    expect(result.joker.usedCityId).toBeNull()
    expect(JSON.parse(storage.getItem(JOKER_CARD_KEY)!).usedCityId).toBeNull()
    expect(storage.getItem(TRAVEL_PROGRESS_KEY)).toBeNull()
  })

  it('never charges the card when the card itself cannot be saved', () => {
    const storage = failingOn(JOKER_CARD_KEY)

    const result = commandFor(storage).use('caxambu')

    expect(result.status).toBe('storage-failed')
    expect(result.joker.usedCityId).toBeNull()
    expect(storage.getItem(JOKER_CARD_KEY)).toBeNull()
    expect(storage.getItem(TRAVEL_PROGRESS_KEY)).toBeNull()
  })
})

function commandFor(storage: StorageLike) {
  return createJokerCardCommands({
    content,
    jokerCards: createJokerCardRepository(storage, () => NOW),
    travel: createTravelStampRepository(storage, content.cities.length),
    secrets: createSecretsRepository(storage),
    fetimonCount: () => 0,
  })
}

function memory(initial: Readonly<Record<string, string>> = {}): StorageLike {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }
}

/** Storage that reads normally but refuses writes to one key. */
function failingOn(blockedKey: string): StorageLike {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      if (key === blockedKey) throw new Error('quota')
      values.set(key, value)
    },
  }
}
