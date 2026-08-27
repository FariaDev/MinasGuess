import type { ContentManifest } from '../content/schema'
import { MATCH_CITY_COUNT } from './rules'
import type { GameRng } from './types'

export type ReplayCityStats = Readonly<{
  seen: number
  correct: number
  missed: number
  lastMatch: number
  imageViewCounts: readonly number[]
  lastInitialImageIndex: number | null
}>

export type ReplayHistory = Readonly<{
  matchesPlayed: number
  cities: Readonly<Record<string, ReplayCityStats>>
}>

export const EMPTY_REPLAY_HISTORY: ReplayHistory = { matchesPlayed: 0, cities: {} }

const COVERAGE_WEIGHT = 100
const LEARNING_WEIGHT = 100
const IMMEDIATE_MATCH_PENALTY = 1_000
const PREVIOUS_MATCH_PENALTY = 50

export function selectUniqueCityIds(content: ContentManifest, rng: GameRng, count = MATCH_CITY_COUNT): readonly string[] {
  if (count > content.cities.length) throw new Error(`Cannot select ${count} cities from ${content.cities.length}`)

  const cityIds = content.cities.map((city) => city.id)
  shuffle(cityIds, rng)
  return cityIds.slice(0, count)
}

/**
 * Select the first `count` cities from an ordered gameplay pool.
 *
 * The regular match selector is adaptive and intentionally free to reorder
 * the catalog. A thematic route is different: its curated order is part of
 * the player's setup, so the real city order must stay inside that pool and
 * preserve its sequence.
 */
export function selectOrderedCityIds(
  content: ContentManifest,
  cityPool: readonly string[],
  count: number,
): readonly string[] {
  const catalogIds = new Set(content.cities.map((city) => city.id))
  const validPool = cityPool.filter((cityId) => catalogIds.has(cityId))
  if (validPool.length !== cityPool.length
    || new Set(validPool).size !== validPool.length
    || validPool.length < count) {
    throw new Error(`Cannot select ${count} cities from thematic pool of ${validPool.length}`)
  }
  return validPool.slice(0, count)
}

/**
 * Prefer unseen cities, then weak/rarely practised cities, while strongly
 * suppressing the immediately previous match. RNG only breaks equal priorities.
 */
export function selectAdaptiveCityIds(
  content: ContentManifest,
  rng: GameRng,
  history: ReplayHistory = EMPTY_REPLAY_HISTORY,
  count = MATCH_CITY_COUNT,
): readonly string[] {
  if (count > content.cities.length) throw new Error(`Cannot select ${count} cities from ${content.cities.length}`)

  return content.cities
    .map((city) => {
      const stats = history.cities[city.id]
      if (!stats || stats.seen <= 0) return { id: city.id, unseen: true, priority: randomUnit(rng) }
      const errorRate = Math.min(1, Math.max(0, stats.missed / stats.seen))
      const coverageNeed = COVERAGE_WEIGHT / (stats.seen + 1)
      const learningNeed = errorRate * LEARNING_WEIGHT
      const matchDistance = Math.max(0, history.matchesPlayed - stats.lastMatch)
      const recencyPenalty = matchDistance === 0
        ? IMMEDIATE_MATCH_PENALTY
        : matchDistance === 1 ? PREVIOUS_MATCH_PENALTY : 0
      return { id: city.id, unseen: false, priority: coverageNeed + learningNeed - recencyPenalty + randomUnit(rng) }
    })
    .sort((first, second) => Number(second.unseen) - Number(first.unseen)
      || second.priority - first.priority)
    .slice(0, count)
    .map(({ id }) => id)
}

export function shuffle<T>(items: T[], rng: GameRng): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1, rng)
    const current = items[index]
    const selected = items[swapIndex]
    if (current === undefined || selected === undefined) throw new Error('Selection index is out of bounds')
    items[index] = selected
    items[swapIndex] = current
  }
  return items
}

export function randomIndex(length: number, rng: GameRng): number {
  return Math.floor(randomUnit(rng) * length)
}

function randomUnit(rng: GameRng): number {
  const value = rng.next()
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error('Injected RNG must return a finite value in [0, 1)')
  return value
}
