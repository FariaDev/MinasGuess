import type { ContentCity, ContentManifest } from '../content/schema'
import type { GameRng, MatchRules, RoundPlan } from './types'
import { randomIndex, shuffle, type ReplayHistory } from './selection'

/** Build all random choices once so renders and reducer transitions stay stable. */
export function buildRoundPlans(
  content: ContentManifest,
  cityOrder: readonly string[],
  rules: MatchRules,
  rng: GameRng,
  history: ReplayHistory,
): readonly RoundPlan[] {
  const distractorUse = new Map<string, number>()
  return cityOrder.map((cityId) => {
    const city = requiredCity(content, cityId)
    const distractors = city.distractorCityIds
      .map((candidateId) => requiredCity(content, candidateId))
      .map((candidate) => ({
        id: candidate.id,
        name: candidate.name,
        uses: distractorUse.get(candidate.id) ?? 0,
        tie: randomIndex(1_000_000, rng),
      }))
      .sort((first, second) => first.uses - second.uses || first.tie - second.tie)
      .slice(0, 3)

    for (const distractor of distractors) distractorUse.set(distractor.id, distractor.uses + 1)
    const options = shuffle([city.name, ...distractors.map(({ name }) => name)], rng)
    return {
      options,
      initialImageIndex: chooseInitialImageIndex(city, rules, rng, history),
    }
  })
}

export function legacyRoundPlans(
  content: ContentManifest,
  cityOrder: readonly string[],
): readonly RoundPlan[] {
  return cityOrder.map((cityId) => {
    const city = requiredCity(content, cityId)
    return { options: [...city.options], initialImageIndex: 0 }
  })
}

export function validRoundPlans(
  plans: readonly RoundPlan[] | undefined,
  content: ContentManifest,
  cityOrder: readonly string[],
  rules: MatchRules,
): plans is readonly RoundPlan[] {
  if (!plans || plans.length !== cityOrder.length) return false
  return plans.every((plan, index) => {
    const city = content.cities.find((candidate) => candidate.id === cityOrder[index])
    if (!city) return false
    const imageCount = Math.min(rules.maxImages, city.imageIds.length)
    const distractorNames = city.distractorCityIds.flatMap((cityId) => {
      const distractor = content.cities.find((candidate) => candidate.id === cityId)
      return distractor ? [distractor.name] : []
    })
    const allowedDistractors = new Set(distractorNames)
    return distractorNames.length === city.distractorCityIds.length
      && plan.options.length === 4
      && new Set(plan.options).size === 4
      && plan.options.includes(city.name)
      && plan.options.every((option) => option === city.name || allowedDistractors.has(option))
      && Number.isInteger(plan.initialImageIndex)
      && plan.initialImageIndex >= 0
      && plan.initialImageIndex < imageCount
  })
}

function chooseInitialImageIndex(
  city: ContentCity,
  rules: MatchRules,
  rng: GameRng,
  history: ReplayHistory,
): number {
  const imageCount = Math.min(rules.maxImages, city.imageIds.length)
  if (imageCount <= 1) return 0
  const stats = history.cities[city.id]
  const counts = Array.from({ length: imageCount }, (_, index) => stats?.imageViewCounts[index] ?? 0)
  const leastSeen = Math.min(...counts)
  let candidates = counts.flatMap((count, index) => count === leastSeen ? [index] : [])
  if (candidates.length > 1 && stats?.lastInitialImageIndex !== null && stats?.lastInitialImageIndex !== undefined) {
    const alternatives = candidates.filter((index) => index !== stats.lastInitialImageIndex)
    if (alternatives.length > 0) candidates = alternatives
  }
  return candidates[randomIndex(candidates.length, rng)] ?? 0
}

function requiredCity(content: ContentManifest, cityId: string): ContentCity {
  const city = content.cities.find((candidate) => candidate.id === cityId)
  if (!city) throw new Error(`Selected city is missing from content: ${cityId}`)
  return city
}
