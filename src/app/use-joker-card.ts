import { useCallback, useMemo, useState } from 'react'
import type { CollectionJokerCardPort, JokerCardUseOutcome } from '../screens/CollectionJokerCard'
import { createJokerCardCommands, type JokerCardCommandResult } from './commands/joker-card'
import type { AppRuntime } from './runtime'

/**
 * Owns the single-use Carta Coringa for the whole app.
 *
 * The card belongs to the progress saved in this browser (or to the copy the
 * player restores) — the game has no accounts, so it cannot follow a person
 * across devices. `refresh` re-reads storage for the cases where another tab
 * or a restored copy changed the card behind our back.
 */
export function useJokerCard(runtime: AppRuntime, options: Readonly<{
  suppressPersistence: boolean
  /** Publishes the stamp and secret side effects the Collection must show. */
  onDiscovery: (result: JokerCardCommandResult) => void
}>): Readonly<{
  port: CollectionJokerCardPort
  refresh: () => void
}> {
  const { onDiscovery, suppressPersistence } = options
  const [progress, setProgress] = useState(() => runtime.jokerCards.read())
  const [commands] = useState(() => createJokerCardCommands({
    content: runtime.content,
    jokerCards: runtime.jokerCards,
    travel: runtime.travel,
    secrets: runtime.secrets,
    fetimonCount: () => runtime.fetimons.read().foundIds.length,
  }))

  const onUse = useCallback((cityId: string): JokerCardUseOutcome => {
    // An explicit preview never writes: the card stays untouched there too.
    if (suppressPersistence) return { status: 'already-used', cityName: null, unlockedSecretTitles: [] }
    const result = commands.use(cityId)
    setProgress(result.joker)
    onDiscovery(result)
    return {
      status: result.status,
      cityName: result.cityName,
      unlockedSecretTitles: result.unlockedSecretTitles,
    }
  }, [commands, onDiscovery, suppressPersistence])

  const refresh = useCallback(() => setProgress(runtime.jokerCards.read()), [runtime])

  return useMemo(() => ({
    port: { progress, onUse },
    refresh,
  }), [onUse, progress, refresh])
}

export type AppJokerCard = ReturnType<typeof useJokerCard>
