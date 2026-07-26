import type { ContentManifest } from '../content/schema'
import { MATCH_CITY_COUNT } from './rules'
import type { GameRng } from './types'

export function selectUniqueCityIds(content: ContentManifest, rng: GameRng, count = MATCH_CITY_COUNT): readonly string[] {
  if (count > content.cities.length) throw new Error(`Cannot select ${count} cities from ${content.cities.length}`)

  const cityIds = content.cities.map((city) => city.id)
  for (let index = cityIds.length - 1; index > 0; index -= 1) {
    const swapIndex = randomIndex(index + 1, rng)
    const current = cityIds[index]
    const selected = cityIds[swapIndex]
    if (!current || !selected) throw new Error('City selection index is out of bounds')
    cityIds[index] = selected
    cityIds[swapIndex] = current
  }
  return cityIds.slice(0, count)
}

function randomIndex(length: number, rng: GameRng): number {
  const value = rng.next()
  if (!Number.isFinite(value) || value < 0 || value >= 1) throw new Error('Injected RNG must return a finite value in [0, 1)')
  return Math.floor(value * length)
}
