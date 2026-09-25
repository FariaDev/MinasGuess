import { describe, expect, it } from 'vitest'
import { createPersistedReader, readJson, writeJson, type PersistedReader, type StorageLike } from './storage'
import { createSessionStorage } from './session-storage'
import { createJokerCardRepository, JOKER_CARD_KEY } from './joker-card'

const NOW = '2026-09-24T12:00:00.000Z'
const CATALOG = ['caxambu', 'baependi', 'varginha'] as const
const CONTEXT = {
  discoveredCities: { varginha: 'Varginha' },
  catalogCityIds: CATALOG,
} as const

describe('Joker Card persistence', () => {
  it('is available from the first visit and spends only once', () => {
    const storage = memory()
    const repository = createJokerCardRepository(storage, { now: () => NOW, nextToken: () => 'token-a' })

    expect(repository.read()).toEqual({ version: 1, usedCityId: null, usedAt: null, usedToken: null })
    expect(repository.use('caxambu', CONTEXT)).toEqual({
      status: 'used',
      progress: { version: 1, usedCityId: 'caxambu', usedAt: NOW, usedToken: 'token-a' },
      token: 'token-a',
    })
    expect(repository.read().usedCityId).toBe('caxambu')

    // A second repository over the same storage still sees a spent card.
    const reopened = createJokerCardRepository(storage, { now: () => NOW, nextToken: () => 'token-b' })
    expect(reopened.use('baependi', CONTEXT)).toMatchObject({ status: 'already-used', token: null })
    expect(reopened.read().usedCityId).toBe('caxambu')
  })

  it('refuses a city that is already discovered without spending the card', () => {
    const repository = createJokerCardRepository(memory(), { now: () => NOW, nextToken: () => 'token-a' })

    expect(repository.use('varginha', CONTEXT)).toEqual({
      status: 'already-discovered',
      progress: { version: 1, usedCityId: null, usedAt: null, usedToken: null },
      token: null,
    })
    expect(repository.read().usedCityId).toBeNull()
  })

  it('counts only the cities of the catalog in force', () => {
    const withStaleId = {
      discoveredCities: { caxambu: 'Caxambu', varginha: 'Varginha', 'cidade-antiga': 'Cidade Antiga' },
      catalogCityIds: CATALOG,
    }
    // One city of the catalog is still locked: the stale id does not fill it.
    expect(createJokerCardRepository(memory(), { now: () => NOW }).use('baependi', withStaleId))
      .toMatchObject({ status: 'used' })

    // Only the ids of the catalog in force fill the passport: a request for an
    // id that is not in it reports the complete passport instead of spending.
    const complete = {
      discoveredCities: { caxambu: 'Caxambu', baependi: 'Baependi', varginha: 'Varginha' },
      catalogCityIds: CATALOG,
    }
    const repository = createJokerCardRepository(memory(), { now: () => NOW })
    expect(repository.use('cidade-antiga', complete)).toMatchObject({ status: 'all-discovered', token: null })
    expect(repository.read().usedCityId).toBeNull()
  })

  it('decides from the persisted value, never from the unsaved changes of this tab', () => {
    // A refused write leaves the card looking spent in this tab, while the
    // browser never received that record.
    const backing = new RefusingBacking()
    const persistence = createSessionStorage(backing)
    writeJson(persistence.storage, JOKER_CARD_KEY, {
      version: 1, usedCityId: 'caxambu', usedAt: NOW, usedToken: 'refused',
    })
    expect(JSON.parse(persistence.storage.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('caxambu')
    expect(persistence.readPersisted(JOKER_CARD_KEY).value).toBeNull()

    // With the browser accepting writes again, the shared truth decides.
    backing.rejectWrites = false
    const repository = createJokerCardRepository(persistence.storage, {
      now: () => NOW,
      nextToken: () => 'token-a',
      persisted: persistence.readPersisted,
    })

    expect(repository.read().usedCityId).toBe('caxambu')
    expect(repository.use('baependi', CONTEXT)).toMatchObject({ status: 'used' })
    expect(JSON.parse(backing.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('baependi')
  })

  it('releases only the spend that carries its own token', () => {
    const storage = memory()
    const repository = createJokerCardRepository(storage, { now: () => NOW, nextToken: () => 'token-a' })
    expect(repository.use('caxambu', CONTEXT).status).toBe('used')

    // Another tab (or a restored copy) replaces the record: the undo of our
    // attempt must adopt it instead of erasing a confirmed use.
    writeJson(storage, JOKER_CARD_KEY, { version: 1, usedCityId: 'baependi', usedAt: NOW, usedToken: 'token-b' })

    const released = repository.release('token-a')
    expect(released.outcome).toBe('not-ours')
    expect(released.progress.usedCityId).toBe('baependi')
    expect(JSON.parse(storage.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('baependi')
  })

  it('keeps a record written before the token existed out of the undo path', () => {
    const storage = memory({
      [JOKER_CARD_KEY]: JSON.stringify({ version: 1, usedCityId: 'caxambu', usedAt: NOW }),
    })
    const repository = createJokerCardRepository(storage, { now: () => NOW })

    const released = repository.release('token-a')
    expect(released.outcome).toBe('not-ours')
    expect(JSON.parse(storage.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('caxambu')
  })

  it('clears its own spend and normalizes a card that is already available', () => {
    const storage = memory()
    const repository = createJokerCardRepository(storage, { now: () => NOW, nextToken: () => 'token-a' })
    expect(repository.use('caxambu', CONTEXT).token).toBe('token-a')

    expect(repository.release('token-a')).toEqual({
      outcome: 'released',
      progress: { version: 1, usedCityId: null, usedAt: null, usedToken: null },
    })
    expect(repository.use('baependi', CONTEXT).status).toBe('used')

    // A card that is already available only needs the tab overlay normalized.
    writeJson(storage, JOKER_CARD_KEY, { version: 1, usedCityId: null, usedAt: null, usedToken: null })
    expect(repository.release('token-a')).toMatchObject({ outcome: 'released' })
  })

  it('reports a blocked write and keeps the card available', () => {
    const storage: StorageLike = {
      getItem: () => null,
      setItem: () => { throw new Error('quota') },
    }
    const repository = createJokerCardRepository(storage, { now: () => NOW })

    expect(repository.use('caxambu', CONTEXT)).toEqual({
      status: 'storage-failed',
      progress: { version: 1, usedCityId: null, usedAt: null, usedToken: null },
      token: null,
    })
    expect(repository.read().usedCityId).toBeNull()
  })

  it('keeps a refused spend out of the pending queue of the tab', () => {
    // The browser refuses the card key: nothing was spent anywhere, and the
    // overlay of this tab cannot show (nor export) a used card.
    const backing = new QuotaBacking()
    backing.rejectCards = true
    const persistence = createSessionStorage(backing)
    const repository = createJokerCardRepository(persistence.storage, {
      now: () => NOW,
      nextToken: () => 'token-a',
      persisted: persistence.readPersisted,
      discardPending: persistence.discardPending,
    })

    expect(repository.use('caxambu', CONTEXT)).toEqual({
      status: 'storage-failed',
      progress: { version: 1, usedCityId: null, usedAt: null, usedToken: null },
      token: null,
    })
    expect(repository.read().usedCityId).toBeNull()
    expect(persistence.storage.getItem(JOKER_CARD_KEY)).toBeNull()
    expect(readJson(persistence.exportStorage(), JOKER_CARD_KEY)).toBeNull()
  })

  it('does not claim the card came back when the browser refuses the undo', () => {
    const backing = new QuotaBacking()
    const persistence = createSessionStorage(backing)
    const repository = createJokerCardRepository(persistence.storage, {
      now: () => NOW,
      nextToken: () => 'token-a',
      persisted: persistence.readPersisted,
      discardPending: persistence.discardPending,
    })
    expect(repository.use('caxambu', CONTEXT).status).toBe('used')

    backing.rejectCards = true
    const released = repository.release('token-a')

    // The browser still holds the spend: the tab shows and exports "usada",
    // never a return that was not written.
    expect(released).toMatchObject({ outcome: 'unconfirmed' })
    expect(released.progress.usedCityId).toBe('caxambu')
    expect(repository.read().usedCityId).toBe('caxambu')
    expect(readJson(persistence.exportStorage(), JOKER_CARD_KEY)).toMatchObject({ usedCityId: 'caxambu' })
  })

  it('never claims a spend the browser did not confirm', () => {
    const dropped = memory()
    const repository = createJokerCardRepository(dropped, {
      now: () => NOW,
      nextToken: () => 'token-a',
      // The write is accepted by the caller but the shared record stays empty.
      persisted: createPersistedReader(memory()),
    })

    expect(repository.use('caxambu', CONTEXT)).toMatchObject({ status: 'storage-failed', token: null })
  })

  it('does not claim the card is back when the undo cannot be confirmed', () => {
    const backing = memory()
    const repository = createJokerCardRepository(backing, { now: () => NOW, nextToken: () => 'token-a' })
    expect(repository.use('caxambu', CONTEXT).status).toBe('used')

    let readsAllowed = true
    const guarded: PersistedReader = (key) => (readsAllowed
      ? createPersistedReader(backing)(key)
      : { ok: false, value: null })
    readsAllowed = false
    const guardedRepository = createJokerCardRepository(backing, { now: () => NOW, persisted: guarded })

    expect(guardedRepository.release('token-a')).toMatchObject({ outcome: 'unconfirmed' })
    expect(JSON.parse(backing.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('caxambu')
  })

  it('ignores corrupt snapshots and reads a restored copy', () => {
    const corrupt = memory({ [JOKER_CARD_KEY]: '{not-json' })
    expect(createJokerCardRepository(corrupt).read().usedCityId).toBeNull()

    const restored = memory({
      [JOKER_CARD_KEY]: JSON.stringify({ version: 1, usedCityId: 'varginha', usedAt: NOW }),
    })
    const repository = createJokerCardRepository(restored, { now: () => NOW })
    expect(repository.read()).toMatchObject({ usedCityId: 'varginha', usedAt: NOW, usedToken: null })
    repository.reset()
    expect(repository.read().usedCityId).toBe('varginha')
  })

  it('completes the spend when a transient read failure follows the accepted write', () => {
    // The browser accepts the card and then refuses the immediate read. The
    // card really is spent, so the confirmation is retried instead of answered
    // with a refusal the tab cannot back.
    const backing = new FlakyCardReadBacking()
    backing.failReadsAfterCardWrite = 1
    const persistence = createSessionStorage(backing)
    const repository = createJokerCardRepository(persistence.storage, {
      now: () => NOW,
      nextToken: () => 'token-a',
      persisted: persistence.readPersisted,
      discardPending: persistence.discardPending,
    })

    const result = repository.use('caxambu', CONTEXT)

    expect(result).toEqual({
      status: 'used',
      progress: { version: 1, usedCityId: 'caxambu', usedAt: NOW, usedToken: 'token-a' },
      token: 'token-a',
    })
    expect(JSON.parse(backing.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('caxambu')
  })

  it('never answers with a refused spend when the accepted write cannot be confirmed', () => {
    const backing = new FlakyCardReadBacking()
    backing.failReadsAfterCardWrite = Number.POSITIVE_INFINITY
    const persistence = createSessionStorage(backing)
    const repository = createJokerCardRepository(persistence.storage, {
      now: () => NOW,
      nextToken: () => 'token-a',
      persisted: persistence.readPersisted,
      discardPending: persistence.discardPending,
    })

    const result = repository.use('caxambu', CONTEXT)

    // Not `storage-failed`, which claims the card is still available for a new
    // attempt, and not `used`, which the browser never confirmed: unknown.
    expect(result.status).toBe('unconfirmed')
    expect(result.token).toBeNull()
    // What this tab shows and exports is the record the browser accepted.
    expect(result.progress.usedCityId).toBe('caxambu')
    expect(readJson(persistence.exportStorage(), JOKER_CARD_KEY)).toMatchObject({
      usedCityId: 'caxambu',
      usedToken: 'token-a',
    })
    backing.allowReads()
    expect(JSON.parse(backing.getItem(JOKER_CARD_KEY)!).usedCityId).toBe('caxambu')
  })

  it('adopts the use another tab confirmed when this refused write is dropped', () => {
    // The browser refuses our card write, and the record it really holds is a
    // use another tab confirmed in the meantime. The answer must follow the
    // persisted value, not the record this tab read before trying to write.
    const shared = { version: 1, usedCityId: 'baependi', usedAt: NOW, usedToken: 'token-b' }
    const backing = new RacingCardBacking(JSON.stringify(shared))
    const persistence = createSessionStorage(backing)
    const repository = createJokerCardRepository(persistence.storage, {
      now: () => NOW,
      nextToken: () => 'token-a',
      persisted: persistence.readPersisted,
      discardPending: persistence.discardPending,
    })

    const result = repository.use('caxambu', CONTEXT)

    expect(result).toEqual({ status: 'already-used', progress: shared, token: null })
    // Reads and the export adopt the same record: no Caxambu anywhere.
    expect(repository.read().usedCityId).toBe('baependi')
    expect(persistence.storage.getItem(JOKER_CARD_KEY)).toBe(JSON.stringify(shared))
    expect(readJson(persistence.exportStorage(), JOKER_CARD_KEY)).toEqual(shared)
  })

  it('reports an unknown card state when this refused write cannot be read again', () => {
    // The write is refused and the browser also refuses to show what it holds:
    // claiming the card is available would be a guess.
    const backing = new CardWriteThenReadRefusing()
    const persistence = createSessionStorage(backing)
    const repository = createJokerCardRepository(persistence.storage, {
      now: () => NOW,
      nextToken: () => 'token-a',
      persisted: persistence.readPersisted,
      discardPending: persistence.discardPending,
    })

    const result = repository.use('caxambu', CONTEXT)

    expect(result.status).toBe('unconfirmed')
    expect(result.token).toBeNull()
    // The refused record left the queue: the export carries no card at all.
    expect(readJson(persistence.exportStorage(), JOKER_CARD_KEY)).toBeNull()
  })
})

function memory(initial: Readonly<Record<string, string>> = {}): StorageLike {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }
}

/** Backing storage that can refuse writes, like an exhausted quota. */
class RefusingBacking implements StorageLike {
  values = new Map<string, string>()
  rejectWrites = true
  getItem(key: string) { return this.values.get(key) ?? null }
  setItem(key: string, value: string) {
    if (this.rejectWrites) throw new Error('quota')
    this.values.set(key, value)
  }
}

/** Backing storage that refuses writes to the card alone. */
class QuotaBacking implements StorageLike {
  values = new Map<string, string>()
  rejectCards = false
  getItem(key: string) { return this.values.get(key) ?? null }
  setItem(key: string, value: string) {
    if (this.rejectCards && key === JOKER_CARD_KEY) throw new Error('quota')
    this.values.set(key, value)
  }
}

/** Backing storage that fails the reads of the card right after a card write. */
class FlakyCardReadBacking implements StorageLike {
  values = new Map<string, string>()
  /** Reads to fail after the next accepted card write; `Infinity` keeps failing. */
  failReadsAfterCardWrite = 0
  failReads = 0
  /** The browser accepts reads again. */
  allowReads() {
    this.failReadsAfterCardWrite = 0
    this.failReads = 0
  }
  getItem(key: string) {
    if (key === JOKER_CARD_KEY && this.failReads > 0) {
      this.failReads -= 1
      throw new Error('temporary refusal')
    }
    return this.values.get(key) ?? null
  }
  setItem(key: string, value: string) {
    this.values.set(key, value)
    if (key === JOKER_CARD_KEY) this.failReads = this.failReadsAfterCardWrite
  }
}

/** Backing storage that holds another tab's record and refuses our card write. */
class RacingCardBacking implements StorageLike {
  values = new Map<string, string>()
  private readonly sharedRecord: string
  constructor(sharedRecord: string) {
    this.sharedRecord = sharedRecord
  }
  getItem(key: string) { return this.values.get(key) ?? null }
  setItem(key: string, value: string) {
    if (key === JOKER_CARD_KEY) {
      this.values.set(key, this.sharedRecord)
      throw new Error('quota')
    }
    this.values.set(key, value)
  }
}

/** Backing storage that refuses the card write and every later read of the card. */
class CardWriteThenReadRefusing implements StorageLike {
  values = new Map<string, string>()
  failReads = false
  getItem(key: string) {
    if (key === JOKER_CARD_KEY && this.failReads) throw new Error('blocked')
    return this.values.get(key) ?? null
  }
  setItem(key: string, value: string) {
    if (key === JOKER_CARD_KEY) {
      this.failReads = true
      throw new Error('quota')
    }
    this.values.set(key, value)
  }
}
