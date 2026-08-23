import { FETIMONS, type FetimonId } from '../../collectibles/catalog'
import type { ContentManifest } from '../../content/schema'
import type { AchievementId, AchievementProgress } from '../../persistence/achievements'
import type { FetimonCollectionProgress } from '../../persistence/fetimon-collection'
import type { SecretId, SecretsProgress } from '../../persistence/secrets'
import type { TravelProgress } from '../../persistence/travel-stamp'

export const COLLECTION_VARIANTS = ['album', 'destaque', 'ritmos'] as const
export const COLLECTION_STATES = ['em-rota', 'vazio', 'avancado', 'real'] as const

export type CollectionPrototypeVariant = (typeof COLLECTION_VARIANTS)[number]
export type CollectionPrototypeState = (typeof COLLECTION_STATES)[number]

export type CollectionPrototypeRoute = Readonly<{
  variant: CollectionPrototypeVariant
  state: CollectionPrototypeState
}>

export const COLLECTION_VARIANT_LABELS: Readonly<Record<CollectionPrototypeVariant, string>> = {
  album: 'Álbum',
  destaque: 'Destaque',
  ritmos: 'Dois ritmos',
}

export const COLLECTION_STATE_LABELS: Readonly<Record<CollectionPrototypeState, string>> = {
  'em-rota': 'Em rota',
  vazio: 'Vazio',
  avancado: 'Avançado',
  real: 'Deste navegador',
}

export type CollectionPreview = Readonly<{
  travel: TravelProgress
  fetimons: FetimonCollectionProgress
  achievements: AchievementProgress
  secrets: SecretsProgress
}>

export function collectionPrototypeHref(
  variant: CollectionPrototypeVariant,
  state: CollectionPrototypeState,
): string {
  return `?screen=collection&prototype=page&variant=${variant}&state=${state}`
}

export function previewCollection(
  content: ContentManifest,
  state: CollectionPrototypeState,
  real: CollectionPreview,
): CollectionPreview {
  if (state === 'real') return real
  if (state === 'vazio') {
    return {
      travel: emptyTravel(),
      fetimons: { version: 1, foundIds: [] },
      achievements: { version: 1, unlockedIds: [], processedResultIds: [] },
      secrets: emptySecrets(),
    }
  }

  const cityCount = state === 'avancado' ? 42 : 15
  const discoveredCities = Object.fromEntries(
    content.cities.slice(0, cityCount).map((city) => [city.id, city.name]),
  )
  const foundIds: readonly FetimonId[] = state === 'avancado'
    ? FETIMONS.map((item) => item.id)
    : ['lobino']
  const unlockedAchievements: readonly AchievementId[] = state === 'avancado'
    ? ['first-trip', 'challenge-once', 'three-hits', 'five-matches', 'perfect-run']
    : ['first-trip']
  const unlockedSecrets: readonly SecretId[] = state === 'avancado'
    ? ['rare-first', 'rare-five', 'rare-ten', 'passport-ten', 'passport-thirty', 'all-fetimons']
    : ['rare-first']

  return {
    travel: {
      version: 1,
      partidasJogadas: cityCount > 15 ? 12 : 4,
      discoveredCities,
      processedResultIds: ['preview'],
    },
    fetimons: { version: 1, foundIds },
    achievements: { version: 1, unlockedIds: unlockedAchievements, processedResultIds: ['preview'] },
    secrets: {
      version: 1,
      unlockedIds: unlockedSecrets,
      rareLineCityIds: content.cities.slice(0, state === 'avancado' ? 10 : 1).map((city) => city.id),
      modesCompleted: state === 'avancado' ? { classic: true, challenge: true } : { classic: true },
      processedResultIds: ['preview'],
    },
  }
}

function emptyTravel(): TravelProgress {
  return { version: 1, partidasJogadas: 0, discoveredCities: {}, processedResultIds: [] }
}

function emptySecrets(): SecretsProgress {
  return {
    version: 1,
    unlockedIds: [],
    rareLineCityIds: [],
    modesCompleted: {},
    processedResultIds: [],
  }
}
