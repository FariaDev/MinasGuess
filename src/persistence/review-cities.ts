import type { ContentCity, ContentManifest } from '../content/schema'
import type { ReplayCityStats } from '../game-core/selection'
import type { ReplayProfile } from './replay-profile'
import type { TravelProgress } from './travel-stamp'

/** A discovered city with enough replay history to make a useful review card. */
export type ReviewCity = Readonly<ContentCity & {
  /** Alias kept explicit for consumers that do not want to depend on ContentCity.id. */
  cityId: string
  stats: ReplayCityStats
  errorRate: number
}>

/**
 * Pick the small set of discovered cities that most need another look.
 *
 * Editorial order is the final tie-breaker. That keeps the rail deterministic
 * when two cities have identical replay statistics, while the first three
 * sort keys keep the cards focused on actual mistakes and stale practice.
 */
export function selectReviewCities(
  profile: ReplayProfile,
  travel: TravelProgress,
  content: ContentManifest,
  limit = 3,
): readonly ReviewCity[] {
  if (limit <= 0) return []

  return content.cities
    .map((city, editorialIndex) => {
      if (!travel.discoveredCities[city.id]) return null
      const stats = profile.cities[city.id]
      if (!stats || stats.seen <= 0 || stats.missed <= 0) return null
      const errorRate = stats.missed / stats.seen
      return { city, stats, errorRate, editorialIndex }
    })
    .filter((candidate): candidate is Readonly<{
      city: ContentCity
      stats: ReplayCityStats
      errorRate: number
      editorialIndex: number
    }> => candidate !== null)
    .sort((first, second) => second.errorRate - first.errorRate
      || second.stats.missed - first.stats.missed
      || reviewAge(profile.matchesPlayed, second.stats) - reviewAge(profile.matchesPlayed, first.stats)
      || first.editorialIndex - second.editorialIndex)
    .slice(0, limit)
    .map(({ city, stats, errorRate }) => ({
      ...city,
      cityId: city.id,
      stats,
      errorRate,
    }))
}

function reviewAge(matchesPlayed: number, stats: ReplayCityStats): number {
  return Math.max(0, matchesPlayed - stats.lastMatch)
}
