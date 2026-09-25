import type { ContentManifest } from '../../content/schema'
import type {
  JokerCardLocks,
  JokerCardProgress,
  JokerCardRepository,
  JokerCardUseStatus,
} from '../../persistence/joker-card'
import type { SecretsProgress, createSecretsRepository } from '../../persistence/secrets'
import type { TravelProgress, createTravelStampRepository } from '../../persistence/travel-stamp'

export type JokerCardCommandResult = Readonly<{
  status: JokerCardUseStatus
  /** City stamped by this command, when the card was really spent here. */
  cityName: string | null
  unlockedSecretTitles: readonly string[]
  joker: JokerCardProgress
  travel: TravelProgress
  secrets: SecretsProgress
}>

/**
 * Spends the single Joker Card on a locked city.
 *
 * The whole attempt — read, decide, spend the card, write the stamp — runs
 * inside one exclusive section of the Web Locks API, so two tabs (or two clicks)
 * can never interleave a read-then-write. Without that lock the command refuses
 * with `unsupported`: a read followed by a write in `localStorage` looks like a
 * compare-and-set but both tabs can pass the read before either write lands.
 *
 * Order matters: the card is consumed first and only then the stamp is written,
 * so one card can never become two discoveries. When the stamp cannot be saved
 * the card is released and the passport snapshot is written back, keeping screen,
 * reads and the exported copy coherent. An attempt the browser never confirmed
 * stays recoverable: `reconcile` finishes the discovery from the persisted card
 * record as soon as the shared value can be read again.
 *
 * The command never touches ranking, hits, score, partidasJogadas or the
 * achievement catalog: a Joker Card discovery is not a match result.
 */
export function createJokerCardCommands(deps: Readonly<{
  content: ContentManifest
  jokerCards: JokerCardRepository
  travel: ReturnType<typeof createTravelStampRepository>
  secrets: ReturnType<typeof createSecretsRepository>
  fetimonCount: () => number
  /** Cross-tab lock; `null` when the browser does not offer one. */
  locks: JokerCardLocks | null
}>) {
  const use = async (cityId: string): Promise<JokerCardCommandResult> => {
    if (!deps.locks) {
      return {
        status: 'unsupported',
        cityName: null,
        unlockedSecretTitles: [],
        joker: deps.jokerCards.read(),
        travel: deps.travel.read(),
        secrets: deps.secrets.read(),
      }
    }
    return deps.locks.runExclusive(async () => spend(cityId))
  }

  /**
   * Completes a spend whose stamp never reached the browser: an accepted card
   * write whose confirmation read failed, or an undo the browser refused.
   *
   * The persisted card record is the proof of the spend and it names the city,
   * so the next confirmed read finishes the discovery instead of leaving the
   * card and the passport contradicting each other. It runs inside the same
   * exclusive section as a spend, is idempotent, and never invents a stamp for
   * an id outside the catalog or for a card that was really returned.
   *
   * Returns `null` when there is nothing to complete (or when the browser
   * offers no lock to serialize the repair).
   */
  const reconcile = async (): Promise<JokerCardCommandResult | null> => {
    if (!deps.locks) return null
    return deps.locks.runExclusive(async () => completeInterruptedSpend())
  }

  const completeInterruptedSpend = (): JokerCardCommandResult | null => {
    const card = deps.jokerCards.readPersisted()
    if (!card.ok) return null
    const usedCityId = card.progress.usedCityId
    if (!usedCityId) return null
    const passport = deps.travel.readPersisted()
    if (!passport.ok || passport.progress.discoveredCities[usedCityId]) return null
    const city = deps.content.cities.find((candidate) => candidate.id === usedCityId) ?? null
    if (!city) return null

    const discovery = deps.travel.reconcileStamp(city.id, city.name)
    if (!discovery.persisted) return null
    const synced = deps.secrets.syncCollections({
      discoveredCount: Object.keys(discovery.progress.discoveredCities).length,
      fetimonCount: deps.fetimonCount(),
    })
    return {
      status: 'used',
      cityName: city.name,
      unlockedSecretTitles: synced.newlyUnlocked.map((secret) => secret.title),
      joker: card.progress,
      travel: discovery.progress,
      secrets: synced.progress,
    }
  }

  const spend = (cityId: string): JokerCardCommandResult => {
    const city = deps.content.cities.find((candidate) => candidate.id === cityId) ?? null
    const travelBefore = deps.travel.read()
    // The Collection only offers ids of the catalog in force, so an unknown id
    // (an old copy, a handcrafted URL) is refused without touching the card.
    if (!city) return refused('already-discovered', travelBefore, deps.jokerCards.read())
    const attempt = deps.jokerCards.use(city.id, {
      discoveredCities: travelBefore.discoveredCities,
      catalogCityIds: deps.content.cities.map((candidate) => candidate.id),
    })
    if (attempt.status !== 'used') return refused(attempt.status, travelBefore, attempt.progress)

    const discovery = deps.travel.discoverCity(city.id, city.name)
    if (discovery.persisted) {
      const synced = deps.secrets.syncCollections({
        discoveredCount: Object.keys(discovery.progress.discoveredCities).length,
        fetimonCount: deps.fetimonCount(),
      })
      return {
        status: 'used',
        cityName: city.name,
        unlockedSecretTitles: synced.newlyUnlocked.map((secret) => secret.title),
        joker: attempt.progress,
        travel: discovery.progress,
        secrets: synced.progress,
      }
    }

    // The stamp could not be saved: undo the attempt instead of charging the
    // player for a discovery that never happened. The travel snapshot goes back
    // first so the screen, the reads and the exported copy agree with the card.
    const rolledBackTravel = deps.travel.restore(travelBefore)
    const released = deps.jokerCards.release(attempt.token)
    return {
      status: released.outcome === 'released'
        ? 'storage-failed'
        : released.outcome === 'not-ours' ? 'already-used' : 'undo-failed',
      cityName: null,
      unlockedSecretTitles: [],
      joker: released.progress,
      travel: rolledBackTravel.progress,
      secrets: deps.secrets.read(),
    }
  }

  const refused = (
    status: JokerCardUseStatus,
    travel: TravelProgress,
    joker: JokerCardProgress,
  ): JokerCardCommandResult => ({
    status,
    cityName: null,
    unlockedSecretTitles: [],
    joker,
    travel,
    secrets: deps.secrets.read(),
  })

  return { use, reconcile }
}
