import { describe, expect, it } from 'vitest'
import {
  createTravelIntentRepository,
  TRAVEL_INTENT_KEY,
  type TravelIntentProgress,
} from './travel-intent'
import { createBackupPort, MINASGUESS_KEY_PREFIX } from './backup'
import type { StorageLike } from './storage'

class MemoryStorage implements StorageLike {
  readonly values = new Map<string, string>()

  get length(): number {
    return this.values.size
  }

  key(index: number): string | null {
    return [...this.values.keys()][index] ?? null
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null
  }

  setItem(key: string, value: string): void {
    this.values.set(key, value)
  }

  removeItem(key: string): void {
    this.values.delete(key)
  }
}

describe('createTravelIntentRepository', () => {
  it('starts empty', () => {
    const repository = createTravelIntentRepository(null)

    expect(repository.read()).toEqual(emptyProgress())
  })

  it('tolerates corrupt JSON and drops malformed entries', () => {
    const storage = new MemoryStorage()
    storage.setItem(TRAVEL_INTENT_KEY, '{not-json')
    const repository = createTravelIntentRepository(storage)

    expect(repository.read()).toEqual(emptyProgress())

    storage.setItem(TRAVEL_INTENT_KEY, JSON.stringify({
      version: 99,
      intents: {
        '  z-city  ': 'visited',
        'a-city': 'want-to-visit',
        'unknown-state': 'maybe',
        empty: null,
        '': 'visited',
      },
    }))
    expect(repository.read()).toEqual({
      version: 1,
      intents: { 'a-city': 'want-to-visit', 'z-city': 'visited' },
    })
  })

  it('updates idempotently and persists the sparse snapshot deterministically', () => {
    const storage = new MemoryStorage()
    const repository = createTravelIntentRepository(storage)

    const first = repository.set('  z-city ', 'visited')
    expect(first).toEqual({ version: 1, intents: { 'z-city': 'visited' } })
    expect(repository.set('z-city', 'visited')).toEqual(first)
    expect(repository.set('a-city', 'want-to-visit')).toEqual({
      version: 1,
      intents: { 'a-city': 'want-to-visit', 'z-city': 'visited' },
    })
    expect(repository.read().intents).toEqual({ 'a-city': 'want-to-visit', 'z-city': 'visited' })
    expect(JSON.parse(storage.getItem(TRAVEL_INTENT_KEY) ?? '')).toEqual(repository.read())
  })

  it('removes markers idempotently and treats invalid updates as no-ops', () => {
    const storage = new MemoryStorage()
    const repository = createTravelIntentRepository(storage)
    repository.set('a-city', 'visited')

    expect(repository.set('a-city', null)).toEqual(emptyProgress())
    expect(repository.set('a-city', null)).toEqual(emptyProgress())
    expect(repository.set('  ', 'visited')).toEqual(emptyProgress())
    expect(repository.set('b-city', 'invalid' as never)).toEqual(emptyProgress())
  })

  it('retains in-memory updates when storage is unavailable', () => {
    const broken: StorageLike = {
      getItem: () => { throw new Error('blocked') },
      setItem: () => { throw new Error('blocked') },
    }
    const repository = createTravelIntentRepository(broken)

    repository.set('a-city', 'want-to-visit')
    repository.set('b-city', 'visited')

    expect(repository.read()).toEqual({
      version: 1,
      intents: { 'a-city': 'want-to-visit', 'b-city': 'visited' },
    })
    expect(Object.keys(repository.read().intents)).toEqual(['a-city', 'b-city'])
  })

  it('retains in-memory updates when reads work but writes are blocked', () => {
    const blocked: StorageLike = {
      getItem: () => null,
      setItem: () => { throw new Error('quota') },
    }
    const repository = createTravelIntentRepository(blocked)

    repository.set('a-city', 'visited')

    expect(repository.read().intents).toEqual({ 'a-city': 'visited' })
    expect(repository.read().intents['a-city']).toBe('visited')
  })

  it('does not lose an unrelated update when two repositories share storage', () => {
    const storage = new MemoryStorage()
    const first = createTravelIntentRepository(storage)
    const second = createTravelIntentRepository(storage)

    first.set('first-city', 'visited')
    second.set('second-city', 'want-to-visit')

    expect(first.read().intents).toEqual({
      'first-city': 'visited',
      'second-city': 'want-to-visit',
    })
  })

  it('uses the MinasGuess namespace consumed by the backup port', () => {
    const storage = new MemoryStorage()
    createTravelIntentRepository(storage).set('a-city', 'visited')

    expect(TRAVEL_INTENT_KEY.startsWith(MINASGUESS_KEY_PREFIX)).toBe(true)
    const backup = createBackupPort(storage)
    expect(backup).not.toBeNull()
    const file = JSON.parse(backup!.exportJson('2026-08-25T00:00:00.000Z'))
    expect(file.data[TRAVEL_INTENT_KEY]).toEqual({
      version: 1,
      intents: { 'a-city': 'visited' },
    })
  })
})

function emptyProgress(): TravelIntentProgress {
  return { version: 1, intents: {} }
}
