import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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
})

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
