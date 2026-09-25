import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { createBackupPort } from '../persistence/backup'
import { JOKER_CARD_KEY, type JokerCardLocks } from '../persistence/joker-card'
import type { StorageLike } from '../persistence/storage'
import { TRAVEL_PROGRESS_KEY } from '../persistence/travel-stamp'
import { CollectionJokerCard } from '../screens/CollectionJokerCard'
import { createAppRuntime, type AppRuntime } from './runtime'
import { useJokerCard } from './use-joker-card'

const content = contentManifestSchema.parse(manifestJson)
const NOW = '2026-09-25T12:00:00.000Z'

afterEach(cleanup)

describe('Carta Coringa chapter over the real runtime', () => {
  it('shows, reads and exports the same card when the browser refuses the card key', async () => {
    const backing = new CardRefusingBacking()
    const runtime = createAppRuntime(content, { storage: backing, locks: inlineLocks() })
    const onDiscovery = vi.fn()
    const city = content.cities[0]!

    render(<Chapter runtime={runtime} onDiscovery={onDiscovery} />)

    fireEvent.click(screen.getByText(city.name))
    fireEvent.click(screen.getByTestId('collection-joker-use'))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e carimbar' }))

    // Screen: the card is still available and the refusal is explained.
    await waitFor(() => expect(screen.getByTestId('collection-joker-message')).toHaveAttribute('data-joker-status', 'storage-failed'))
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Disponível')
    expect(screen.getByTestId('collection-joker-message')).toHaveTextContent('continua disponível')
    // Reads: neither the card nor the stamp exists in this browser.
    expect(runtime.jokerCards.read().usedCityId).toBeNull()
    expect(runtime.travel.read().discoveredCities).toEqual({})
    expect(backing.getItem(JOKER_CARD_KEY)).toBeNull()
    // Published progress: what the app hands to the Collection after the answer.
    expect(onDiscovery).toHaveBeenCalledWith(expect.objectContaining({
      status: 'storage-failed',
      travel: expect.objectContaining({ discoveredCities: {} }),
    }))
    // Export: the emergency copy carries the same picture as the screen.
    const exported = JSON.parse(createBackupPort(runtime.persistence.exportStorage())!.exportJson(NOW)).data
    expect(exported[JOKER_CARD_KEY] ?? null).toBeNull()
    expect(exported[TRAVEL_PROGRESS_KEY] ?? null).toBeNull()
  })

  it('stamps the city when the confirmation read recovers in the same attempt', async () => {
    // The browser accepts the card and refuses the read right after. The
    // discovery must not be lost to a temporary refusal.
    const backing = new FlakyCardReadBacking()
    backing.failReadsAfterCardWrite = 1
    const runtime = createAppRuntime(content, { storage: backing, locks: inlineLocks() })
    const city = content.cities[0]!

    render(<Chapter runtime={runtime} onDiscovery={vi.fn()} />)
    await settleMountReconcile()

    await spendInChapter(city)

    await waitFor(() => expect(screen.getByTestId('collection-joker-message')).toHaveAttribute('data-joker-status', 'used'))
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Usada')
    expect(screen.getByTestId('collection-joker-used')).toHaveTextContent(city.name)
    expect(runtime.travel.read().discoveredCities).toEqual({ [city.id]: city.name })
    // Backup: the copy carries the card and the stamp it promised.
    const exported = JSON.parse(createBackupPort(runtime.persistence.exportStorage())!.exportJson(NOW)).data
    expect(exported[JOKER_CARD_KEY]).toMatchObject({ usedCityId: city.id })
    expect(exported[TRAVEL_PROGRESS_KEY].discoveredCities).toEqual({ [city.id]: city.name })
  })

  it('keeps an unconfirmed spend visible and completes the stamp on the next load', async () => {
    const backing = new FlakyCardReadBacking()
    backing.failReadsAfterCardWrite = Number.POSITIVE_INFINITY
    const runtime = createAppRuntime(content, { storage: backing, locks: inlineLocks() })
    const city = content.cities[0]!
    const interruptedView = render(<Chapter runtime={runtime} onDiscovery={vi.fn()} />)
    await settleMountReconcile()

    await spendInChapter(city)

    // Screen: no “Disponível” claim and no hidden error either.
    await waitFor(() => expect(screen.getByTestId('collection-joker-message')).toHaveAttribute('data-joker-status', 'unconfirmed'))
    expect(screen.getByTestId('collection-joker-message')).toHaveTextContent('não confirmou o estado da carta')
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Em conferência')
    expect(screen.queryByTestId('collection-joker-use')).toBeNull()
    expect(screen.queryByTestId('collection-joker-used')).toBeNull()
    // Reads and the backup in the uncertain moment: no stamp, and the card
    // record the browser accepted.
    expect(runtime.travel.read().discoveredCities).toEqual({})
    const interrupted = JSON.parse(createBackupPort(runtime.persistence.exportStorage())!.exportJson(NOW)).data
    expect(interrupted[JOKER_CARD_KEY]).toMatchObject({ usedCityId: city.id })
    expect(interrupted[TRAVEL_PROGRESS_KEY]?.discoveredCities ?? {}).toEqual({})

    // Reload: the browser accepts reads again, and the persisted card is the
    // proof that finishes the discovery.
    interruptedView.unmount()
    backing.allowReads()
    const reloaded = createAppRuntime(content, { storage: backing, locks: inlineLocks() })
    render(<Chapter runtime={reloaded} onDiscovery={vi.fn()} />)

    await waitFor(() => expect(reloaded.travel.read().discoveredCities).toEqual({ [city.id]: city.name }))
    await waitFor(() => expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Usada'))
    expect(screen.getByTestId('collection-joker-used')).toHaveTextContent(city.name)
    expect(screen.queryByTestId('collection-joker-selector')).toBeNull()
    expect(screen.queryByTestId('collection-joker-message')).toBeNull()
    const recovered = JSON.parse(createBackupPort(reloaded.persistence.exportStorage())!.exportJson(NOW)).data
    expect(recovered[JOKER_CARD_KEY]).toMatchObject({ usedCityId: city.id })
    expect(recovered[TRAVEL_PROGRESS_KEY].discoveredCities).toEqual({ [city.id]: city.name })
  })

  it('shows the card another tab spent instead of the old progress when the write is refused', async () => {
    const sharedCity = content.cities[1]!
    const shared = { version: 1, usedCityId: sharedCity.id, usedAt: NOW, usedToken: 'token-b' }
    const backing = new RacingCardBacking(JSON.stringify(shared))
    const runtime = createAppRuntime(content, { storage: backing, locks: inlineLocks() })

    render(<Chapter runtime={runtime} onDiscovery={vi.fn()} />)
    await settleMountReconcile()

    await spendInChapter(content.cities[0]!)

    // Screen: the record the browser holds, never the progress read before the
    // refused write.
    await waitFor(() => expect(screen.getByTestId('collection-joker-message')).toHaveAttribute('data-joker-status', 'already-used'))
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Usada')
    expect(screen.getByTestId('collection-joker-used')).toHaveTextContent(sharedCity.name)
    expect(screen.queryByTestId('collection-joker-selector')).toBeNull()
    // Reads and the backup: the other tab's use, with no refused record anywhere.
    expect(runtime.jokerCards.read().usedCityId).toBe(sharedCity.id)
    const exported = JSON.parse(createBackupPort(runtime.persistence.exportStorage())!.exportJson(NOW)).data
    expect(exported[JOKER_CARD_KEY]).toEqual(shared)
    expect(exported[TRAVEL_PROGRESS_KEY] ?? null).toBeNull()
  })
})

/** One attempt in the chapter, exactly as the player performs it. */
async function spendInChapter(city: { id: string; name: string }) {
  fireEvent.click(screen.getByText(city.name))
  fireEvent.click(screen.getByTestId('collection-joker-use'))
  fireEvent.click(screen.getByRole('button', { name: 'Confirmar e carimbar' }))
}

/**
 * Lets the repair the app runs right after mounting finish (see `useJokerCard`),
 * so the assertions below describe the attempt and not the startup work.
 */
async function settleMountReconcile() {
  await act(async () => { await new Promise((resolve) => { window.setTimeout(resolve, 0) }) })
}

/** The same composition `App.tsx` performs for the chapter. */
function Chapter({ runtime, onDiscovery }: Readonly<{ runtime: AppRuntime; onDiscovery: () => void }>) {
  const jokerCard = useJokerCard(runtime, { suppressPersistence: false, onDiscovery })
  return <CollectionJokerCard
    cities={content.cities.slice(0, 2).map((city) => ({ id: city.id, name: city.name, discovered: false }))}
    port={jokerCard.port}
  />
}
/** One attempt at a time: the chapters of this test never overlap. */
function inlineLocks(): JokerCardLocks {
  return { runExclusive: (task) => task() }
}

/** Backing storage that refuses the Joker Card, like an exhausted quota for that key. */
class CardRefusingBacking implements StorageLike {
  values = new Map<string, string>()
  getItem(key: string) { return this.values.get(key) ?? null }
  setItem(key: string, value: string) {
    if (key === JOKER_CARD_KEY) throw new Error('quota')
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
