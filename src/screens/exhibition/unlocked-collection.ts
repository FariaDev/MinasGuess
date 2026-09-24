import { FETIMON_IDS } from '../../collectibles/catalog'
import type { ContentManifest } from '../../content/schema'
import { ACHIEVEMENT_CATALOG, type AchievementProgress } from '../../persistence/achievements'
import type { FetimonCollectionProgress } from '../../persistence/fetimon-collection'
import { SECRET_CATALOG, type SecretsProgress } from '../../persistence/secrets'
import type { TravelProgress } from '../../persistence/travel-stamp'

export type UnlockedCollectionProgress = Readonly<{
  travel: TravelProgress
  fetimons: FetimonCollectionProgress
  achievements: AchievementProgress
  secrets: SecretsProgress
}>

const PREVIEW_RESULT_ID = 'exhibition-unlocked'

/** Synthetic album with every city, Fetimon, secret and achievement already open. */
export function fullyUnlockedCollection(content: ContentManifest): UnlockedCollectionProgress {
  return {
    travel: {
      version: 1,
      partidasJogadas: content.cities.length,
      discoveredCities: Object.fromEntries(content.cities.map((city) => [city.id, city.name])),
      processedResultIds: [PREVIEW_RESULT_ID],
    },
    fetimons: { version: 1, foundIds: FETIMON_IDS },
    achievements: {
      version: 1,
      unlockedIds: ACHIEVEMENT_CATALOG.map((item) => item.id),
      processedResultIds: [PREVIEW_RESULT_ID],
    },
    secrets: {
      version: 1,
      unlockedIds: SECRET_CATALOG.map((item) => item.id),
      rareLineCityIds: content.cities.map((city) => city.id),
      modesCompleted: { classic: true, challenge: true },
      processedResultIds: [PREVIEW_RESULT_ID],
    },
  }
}
