import { describe, expect, it } from 'vitest'
import manifestJson from '../../content/generated/content-manifest.json'
import { contentManifestSchema } from '../../content/schema'
import { createAchievementRepository } from '../../persistence/achievements'
import { createBackupPort } from '../../persistence/backup'
import { createJokerCardRepository, JOKER_CARD_KEY, type JokerCardLocks } from '../../persistence/joker-card'
import { createSecretsRepository } from '../../persistence/secrets'
import { createSessionStorage } from '../../persistence/session-storage'
import { createPersistedReader, type PendingDiscard, type PersistedReader, type StorageLike } from '../../persistence/storage'
import { createTravelStampRepository, TRAVEL_PROGRESS_KEY } from '../../persistence/travel-stamp'
import { createJokerCardCommands } from './joker-card'

const content = contentManifestSchema.parse(manifestJson)
const NOW = '2026-09-24T15:00:00.000Z'

describe('Carta Coringa command', () => {
  it('stamps a locked city without registering a match, hit, score or achievement', async () => {
    const storage = memory()
    const commands = commandFor(storage)

    const result = await commands.use('caxambu')

    expect(result.status).toBe('used')
    expect(result.cityName).toBe('Caxambu')
    expect(result.travel.discoveredCities).toEqual({ caxambu: 'Caxambu' })
    expect(result.travel.partidasJogadas).toBe(0)
    expect(result.travel.processedResultIds).toEqual([])
    // Result achievements stay empty: the card is not a match result.
    expect(createAchievementRepository(storage).read().unlockedIds).toEqual([])
  })

  it('counts the discovery in the city secrets of the Collection', async () => {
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

    const result = await commands.use(content.cities[9]!.id)

    expect(result.status).toBe('used')
    expect(result.unlockedSecretTitles).toEqual(['Dez carimbos no bolso'])
    expect(result.secrets.unlockedIds).toEqual(['passport-ten'])
    expect(result.travel.partidasJogadas).toBe(9)
  })

  it('never spends the card on an already discovered city', async () => {
    const storage = memory({
      [TRAVEL_PROGRESS_KEY]: JSON.stringify({
        version: 1,
        partidasJogadas: 1,
        discoveredCities: { caxambu: 'Caxambu' },
        processedResultIds: ['older'],
      }),
    })
    const commands = commandFor(storage)

    expect(await commands.use('caxambu')).toMatchObject({ status: 'already-discovered', cityName: null })
    // Untouched card: nothing is written until it is really spent.
    expect(storage.getItem(JOKER_CARD_KEY)).toBeNull()
    expect(JSON.parse(storage.getItem(TRAVEL_PROGRESS_KEY)!).discoveredCities).toEqual({ caxambu: 'Caxambu' })
  })

  it('refuses an id that is not in the catalog in force', async () => {
    const storage = memory({
      [TRAVEL_PROGRESS_KEY]: JSON.stringify({
        version: 1,
        partidasJogadas: 1,
        discoveredCities: { 'cidade-antiga': 'Cidade Antiga' },
        processedResultIds: [],
      }),
    })

    const result = await commandFor(storage).use('cidade-antiga')

    expect(result.status).toBe('already-discovered')
    expect(result.cityName).toBeNull()
    expect(storage.getItem(JOKER_CARD_KEY)).toBeNull()
    expect(Object.keys(result.travel.discoveredCities)).toEqual(['cidade-antiga'])
  })

  it('still stamps the last locked city when an older copy carries a stale id', async () => {
    // 49 of the 50 cities: the stale id must not fake a complete passport.
    const allButLast = Object.fromEntries(content.cities.slice(0, -1).map((city) => [city.id, city.name]))
    const storage = memory({
      [TRAVEL_PROGRESS_KEY]: JSON.stringify({
        version: 1,
        partidasJogadas: 3,
        discoveredCities: { ...allButLast, 'cidade-antiga': 'Cidade Antiga' },
        processedResultIds: [],
      }),
    })

    const result = await commandFor(storage).use(content.cities.at(-1)!.id)

    expect(result.status).toBe('used')
    expect(result.travel.discoveredCities).toHaveProperty(content.cities.at(-1)!.id)
  })

  it('lets only the first tab stamp a city with the same card', async () => {
    const storage = memory()
    const tabA = commandFor(storage)
    const tabB = commandFor(storage)

    expect((await tabA.use('caxambu')).status).toBe('used')
    const secondTab = await tabB.use(content.cities[1]!.id)
    expect(secondTab.status).toBe('already-used')
    expect(secondTab.cityName).toBeNull()
    expect(Object.keys(JSON.parse(storage.getItem(TRAVEL_PROGRESS_KEY)!).discoveredCities)).toEqual(['caxambu'])
    expect(JSON.parse(storage.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('caxambu')
  })

  it('serializes simultaneous attempts so that exactly one of them wins', async () => {
    const storage = memory()
    const locks = sequentialLocks()
    const tabA = commandFor(storage, createPersistedReader(storage), locks)
    const tabB = commandFor(storage, createPersistedReader(storage), locks)

    const [first, second] = await Promise.all([tabA.use('caxambu'), tabB.use('baependi')])
    const statuses = [first.status, second.status].sort()

    expect(statuses).toEqual(['already-used', 'used'])
    // The lock never let two attempts read before either write landed.
    expect(locks.maxConcurrent).toBe(1)
    expect(Object.keys(JSON.parse(storage.getItem(TRAVEL_PROGRESS_KEY)!).discoveredCities)).toHaveLength(1)
  })

  it('refuses to spend when the browser has no cross-tab lock', async () => {
    const storage = memory()
    const result = await commandFor(storage, createPersistedReader(storage), null).use('caxambu')

    expect(result.status).toBe('unsupported')
    expect(result.cityName).toBeNull()
    expect(storage.getItem(JOKER_CARD_KEY)).toBeNull()
    expect(storage.getItem(TRAVEL_PROGRESS_KEY)).toBeNull()
  })

  it('releases the card when the browser refuses to save the discovery', async () => {
    // The card is charged, but the stamp cannot be saved: the player must not
    // lose the card for a discovery that never happened.
    const storage = failingOn(TRAVEL_PROGRESS_KEY)
    const commands = commandFor(storage)

    const result = await commands.use('caxambu')

    expect(result.status).toBe('storage-failed')
    expect(result.cityName).toBeNull()
    expect(result.joker.usedCityId).toBeNull()
    expect(JSON.parse(storage.getItem(JOKER_CARD_KEY)!).usedCityId).toBeNull()
    expect(storage.getItem(TRAVEL_PROGRESS_KEY)).toBeNull()
  })

  it('never charges the card when the card itself cannot be saved', async () => {
    const storage = failingOn(JOKER_CARD_KEY)

    const result = await commandFor(storage).use('caxambu')

    expect(result.status).toBe('storage-failed')
    expect(result.joker.usedCityId).toBeNull()
    expect(storage.getItem(JOKER_CARD_KEY)).toBeNull()
    expect(storage.getItem(TRAVEL_PROGRESS_KEY)).toBeNull()
  })

  it('keeps no spent card in the pending queue when the browser refuses the card key', async () => {
    // The browser has no record at all: response, reads, screen and export must
    // say the same thing, so the memory-only card never looks confirmed.
    const backing = new SessionBacking()
    backing.rejectCard = true
    const persistence = createSessionStorage(backing)
    const commands = commandFor(persistence.storage, persistence.readPersisted, undefined, persistence.discardPending)

    const result = await commands.use('caxambu')

    // Response: nothing was spent and nothing was stamped.
    expect(result.status).toBe('storage-failed')
    expect(result.cityName).toBeNull()
    expect(result.joker.usedCityId).toBeNull()
    expect(result.travel.discoveredCities).toEqual({})
    // Read: the browser holds no card and no passport.
    expect(persistence.storage.getItem(JOKER_CARD_KEY)).toBeNull()
    expect(createJokerCardRepository(persistence.storage, { persisted: persistence.readPersisted }).read().usedCityId).toBeNull()
    // Displayed state: the Collection publishes `result.joker` in its port and
    // shows “Disponível” whenever `usedCityId` is null (see CollectionJokerCard).
    expect(result.joker).toEqual({ version: 1, usedCityId: null, usedAt: null, usedToken: null })
    // Export: the copy carries the same picture as the screen.
    const exported = JSON.parse(createBackupPort(persistence.exportStorage())!.exportJson(NOW)).data
    expect(exported[JOKER_CARD_KEY] ?? null).toBeNull()
    expect(exported[TRAVEL_PROGRESS_KEY] ?? null).toBeNull()
  })

  it('adopts the passport another tab moved when the stamp is refused', async () => {
    // The browser holds Baependi; the Caxambu stamp of this tab is refused, and
    // another tab (a restored copy) replaces the passport in the same instant,
    // before the command writes the snapshot back.
    const browser = memory({ [TRAVEL_PROGRESS_KEY]: travelJson({ baependi: 'Baependi' }) })
    const racing: StorageLike = {
      getItem: (key) => browser.getItem(key),
      setItem: (key, value) => {
        if (key !== TRAVEL_PROGRESS_KEY) {
          browser.setItem(key, value)
          return
        }
        browser.setItem(TRAVEL_PROGRESS_KEY, travelJson({ 'ouro-fino': 'Ouro Fino' }))
        throw new Error('quota')
      },
    }
    const persistence = createSessionStorage(racing)
    const commands = commandFor(persistence.storage, persistence.readPersisted, undefined, persistence.discardPending)

    const result = await commands.use('caxambu')

    // Response: the refused stamp is gone and the other passport was adopted.
    expect(result.status).toBe('storage-failed')
    expect(result.joker.usedCityId).toBeNull()
    expect(result.travel.discoveredCities).toEqual({ 'ouro-fino': 'Ouro Fino' })
    // Read: neither the refused Caxambu nor the old snapshot comes back.
    expect(createTravelStampRepository(persistence.storage, content.cities.length, persistence.readPersisted)
      .read().discoveredCities).toEqual({ 'ouro-fino': 'Ouro Fino' })
    // Export: the copy carries the same picture as the screen.
    const exported = JSON.parse(createBackupPort(persistence.exportStorage())!.exportJson(NOW)).data
    expect(exported[TRAVEL_PROGRESS_KEY].discoveredCities).toEqual({ 'ouro-fino': 'Ouro Fino' })
    // The other tab's write is still the persisted one.
    expect(browser.getItem(TRAVEL_PROGRESS_KEY)).toContain('ouro-fino')
  })

  it('keeps the card and the city coherent in a session storage that refused the stamp', async () => {
    const backing = new SessionBacking()
    const persistence = createSessionStorage(backing)
    const commands = commandFor(persistence.storage, persistence.readPersisted)
    backing.rejectTravel = true

    const result = await commands.use('caxambu')

    expect(result.status).toBe('storage-failed')
    expect(result.joker.usedCityId).toBeNull()
    expect(result.travel.discoveredCities).toEqual({})
    // Screen and reads: the refused stamp must not survive in the pending queue.
    expect(persistence.getSnapshot()).toBe('failed')
    expect(createTravelStampRepository(persistence.storage, content.cities.length, persistence.readPersisted)
      .read().discoveredCities).toEqual({})
    expect(JSON.parse(persistence.storage.getItem(JOKER_CARD_KEY)!).usedCityId).toBeNull()
    // Export: the copy carries the same picture as the screen.
    const exported = JSON.parse(createBackupPort(persistence.exportStorage())!.exportJson(NOW)).data
    expect(exported[JOKER_CARD_KEY]).toMatchObject({ usedCityId: null })
    expect(exported[TRAVEL_PROGRESS_KEY]?.discoveredCities ?? {}).toEqual({})

    // Once the browser accepts writes again, the same card stamps for real.
    backing.rejectTravel = false
    const retry = await commands.use('caxambu')
    expect(retry.status).toBe('used')
    expect(retry.travel.discoveredCities).toEqual({ caxambu: 'Caxambu' })
    expect(JSON.parse(backing.getItem(TRAVEL_PROGRESS_KEY)!).discoveredCities).toEqual({ caxambu: 'Caxambu' })
  })

  it('keeps the card in this tab when the browser has no storage at all', async () => {
    const persistence = createSessionStorage(null)
    const commands = commandFor(persistence.storage, persistence.readPersisted)

    const result = await commands.use('caxambu')

    expect(result.status).toBe('storage-failed')
    expect(result.joker.usedCityId).toBeNull()
    expect(result.travel.discoveredCities).toEqual({})
  })

  it('adopts a card stamped by another writer instead of undoing it', async () => {
    const storage = memory()
    const racing: StorageLike = {
      getItem: (key) => storage.getItem(key),
      setItem: (key, value) => {
        if (key !== TRAVEL_PROGRESS_KEY) {
          storage.setItem(key, value)
          return
        }
        // The stamp is refused while another writer (a restored copy) replaces
        // the card record with a use that is not ours.
        storage.setItem(JOKER_CARD_KEY, JSON.stringify({
          version: 1, usedCityId: 'baependi', usedAt: NOW, usedToken: 'token-b',
        }))
        throw new Error('quota')
      },
    }

    const result = await commandFor(racing).use('caxambu')

    expect(result.status).toBe('already-used')
    expect(result.cityName).toBeNull()
    expect(JSON.parse(storage.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('baependi')
    expect(storage.getItem(TRAVEL_PROGRESS_KEY)).toBeNull()
  })
})

function commandFor(
  storage: StorageLike,
  persisted: PersistedReader = createPersistedReader(storage),
  locks: JokerCardLocks | null = sequentialLocks(),
  discardPending: PendingDiscard = () => undefined,
) {
  let tokens = 0
  return createJokerCardCommands({
    content,
    jokerCards: createJokerCardRepository(storage, {
      now: () => NOW,
      persisted,
      nextToken: () => `token-${++tokens}`,
      discardPending,
    }),
    travel: createTravelStampRepository(storage, content.cities.length, persisted, discardPending),
    secrets: createSecretsRepository(storage),
    fetimonCount: () => 0,
    locks,
  })
}

/** Queues every section, like the browser does, and records concurrency. */
function sequentialLocks(): JokerCardLocks & { maxConcurrent: number } {
  let queue: Promise<unknown> = Promise.resolve()
  let active = 0
  const locks = {
    maxConcurrent: 0,
    runExclusive<T>(task: () => Promise<T>): Promise<T> {
      const run = queue.then(async () => {
        active += 1
        locks.maxConcurrent = Math.max(locks.maxConcurrent, active)
        try {
          return await task()
        } finally {
          active -= 1
        }
      })
      queue = run.then(() => undefined, () => undefined)
      return run
    },
  }
  return locks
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

/** Backing storage that can refuse writes to the passport, like an exhausted quota. */
class SessionBacking implements StorageLike {
  values = new Map<string, string>()
  rejectTravel = false
  rejectCard = false
  getItem(key: string) { return this.values.get(key) ?? null }
  setItem(key: string, value: string) {
    if (this.rejectTravel && key === TRAVEL_PROGRESS_KEY) throw new Error('quota')
    if (this.rejectCard && key === JOKER_CARD_KEY) throw new Error('quota')
    this.values.set(key, value)
  }
}

function travelJson(discoveredCities: Record<string, string>): string {
  return JSON.stringify({ version: 1, partidasJogadas: 0, discoveredCities, processedResultIds: [] })
}
