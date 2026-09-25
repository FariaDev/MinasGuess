import { useCallback, useEffect, useMemo, useState } from 'react'
import type { CollectionJokerCardPort, JokerCardUseOutcome } from '../screens/CollectionJokerCard'
import { createJokerCardCommands, type JokerCardCommandResult } from './commands/joker-card'
import type { AppRuntime } from './runtime'

/**
 * Owns the single-use Carta Coringa for the whole app.
 *
 * The card belongs to the progress saved in this browser (or to the copy the
 * player restores) — the game has no accounts, so it cannot follow a person
 * across devices. `refresh` re-reads storage for the cases where another tab or
 * a restored copy changed the card behind our back, and every mutation is
 * serialized across tabs (see `createJokerCardCommands`).
 *
 * A spend the browser never confirmed is recoverable: the persisted card record
 * names the city, so the next confirmed read (a reload, or another tab writing)
 * finishes the discovery and publishes the stamp instead of leaving the card and
 * the passport contradicting each other.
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
    locks: runtime.locks,
  }))

  const reconcile = useCallback(async () => {
    const result = await commands.reconcile()
    if (!result) return
    setProgress(result.joker)
    onDiscovery(result)
  }, [commands, onDiscovery])

  const onUse = useCallback(async (cityId: string): Promise<JokerCardUseOutcome> => {
    const result = await commands.use(cityId)
    setProgress(result.joker)
    onDiscovery(result)
    return {
      status: result.status,
      cityName: result.cityName,
      unlockedSecretTitles: result.unlockedSecretTitles,
    }
  }, [commands, onDiscovery])

  const refresh = useCallback(() => {
    setProgress(runtime.jokerCards.read())
    // The card may name a city the passport never received (a spend the browser
    // never confirmed): this read is the moment to finish it.
    if (!suppressPersistence) void reconcile()
  }, [reconcile, runtime, suppressPersistence])

  // A reload is the normal way out of an unconfirmed spend: the persisted card
  // record is the proof, so the app completes the discovery as it opens. The
  // repair waits for the first task, so it never interrupts the opening render.
  useEffect(() => {
    if (suppressPersistence) return
    const timer = window.setTimeout(() => { void reconcile() }, 0)
    return () => window.clearTimeout(timer)
  }, [reconcile, suppressPersistence])

  return useMemo(() => ({
    // A preview route never writes: the chapter shows the card and explains why
    // the spend is not offered, instead of answering with a spend that never was.
    port: suppressPersistence ? { progress } : { progress, onUse },
    refresh,
  }), [onUse, progress, refresh, suppressPersistence])
}

export type AppJokerCard = ReturnType<typeof useJokerCard>
