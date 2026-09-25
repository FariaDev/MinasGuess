import type { ContentManifest } from '../../content/schema'
import type { JokerCardProgress, JokerCardRepository, JokerCardUseStatus } from '../../persistence/joker-card'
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
 * Order matters: the card is consumed first (deferred by a synchronous
 * compare-and-set inside the repository) and only then the stamp is written,
 * so two tabs can never share one card. When the stamp cannot be saved the
 * card is released instead of charging the player for nothing.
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
}>) {
  const use = (cityId: string): JokerCardCommandResult => {
    const city = deps.content.cities.find((candidate) => candidate.id === cityId) ?? null
    const travelBefore = deps.travel.read()
    const attempt = deps.jokerCards.use(city?.id ?? '', {
      discoveredCities: travelBefore.discoveredCities,
      totalCities: deps.content.cities.length,
    })
    if (attempt.status !== 'used' || !city) {
      return {
        status: attempt.status,
        cityName: null,
        unlockedSecretTitles: [],
        joker: attempt.progress,
        travel: travelBefore,
        secrets: deps.secrets.read(),
      }
    }

    const discovery = deps.travel.discoverCity(city.id, city.name)
    if (!discovery.persisted) {
      return {
        status: 'storage-failed',
        cityName: null,
        unlockedSecretTitles: [],
        joker: deps.jokerCards.release(),
        travel: travelBefore,
        secrets: deps.secrets.read(),
      }
    }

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

  return { use }
}
