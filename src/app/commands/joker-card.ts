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
 * reads and the exported copy coherent.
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

  return { use }
}
