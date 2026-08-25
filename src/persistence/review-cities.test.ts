import { describe, expect, it } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import type { ReplayProfile } from './replay-profile'
import { selectReviewCities } from './review-cities'
import type { TravelProgress } from './travel-stamp'

const content = contentManifestSchema.parse(manifestJson)

function profile(cities: ReplayProfile['cities'], matchesPlayed = 12): ReplayProfile {
  return { version: 2, matchesPlayed, cities, processedResultIds: [] }
}

function stats(overrides: Partial<ReplayProfile['cities'][string]> = {}) {
  return {
    seen: 10,
    correct: 6,
    missed: 4,
    lastMatch: 8,
    imageViewCounts: [8, 2],
    lastInitialImageIndex: 0,
    ...overrides,
  }
}

function travel(ids: readonly string[]): TravelProgress {
  return {
    version: 1,
    partidasJogadas: 12,
    discoveredCities: Object.fromEntries(ids.map((id) => [id, content.cities.find((city) => city.id === id)?.name ?? id])),
    processedResultIds: [],
  }
}

describe('selectReviewCities', () => {
  it('only returns discovered cities with replay errors', () => {
    const first = content.cities[0]!
    const second = content.cities[1]!
    const third = content.cities[2]!
    const result = selectReviewCities(
      profile({
        [first.id]: stats({ missed: 3 }),
        [second.id]: stats({ missed: 4 }),
        [third.id]: stats({ missed: 8 }),
      }),
      travel([first.id, third.id]),
      content,
      3,
    )

    expect(result.map((city) => city.id)).toEqual([third.id, first.id])
    expect(result[0]).toMatchObject({ cityId: third.id, stats: { missed: 8 }, errorRate: 0.8 })
  })

  it('orders by error rate, missed answers, age, then editorial order', () => {
    const [first, second, third, fourth] = content.cities.slice(0, 4)
    const result = selectReviewCities(
      profile({
        [first!.id]: stats({ seen: 10, missed: 5, lastMatch: 11 }),
        [second!.id]: stats({ seen: 10, missed: 5, lastMatch: 5 }),
        [third!.id]: stats({ seen: 20, missed: 10, lastMatch: 10 }),
        [fourth!.id]: stats({ seen: 20, missed: 10, lastMatch: 10 }),
      }),
      travel([first!.id, second!.id, third!.id, fourth!.id]),
      content,
      4,
    )

    // Third and fourth tie through replay metadata; editorial order keeps third first.
    expect(result.map((city) => city.id)).toEqual([third!.id, fourth!.id, second!.id, first!.id])
  })

  it('caps output and returns no cards for an empty or non-positive limit', () => {
    const first = content.cities[0]!
    const replay = profile({ [first.id]: stats({ missed: 1 }) })
    const discovered = travel([first.id])

    expect(selectReviewCities(replay, discovered, content, 0)).toEqual([])
    expect(selectReviewCities(replay, discovered, content, -1)).toEqual([])
    expect(selectReviewCities(replay, discovered, content, 1)).toHaveLength(1)
  })
})
