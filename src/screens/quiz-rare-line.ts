import { getCityRareLine } from '../content/city-rare-lines'

/** Roughly one in five feedbacks shows the rare line (stable per seed). */
export const RARE_LINE_CHANCE_PERCENT = 22

function stableBucket(seed: string): number {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = Math.imul(hash, 31) + seed.charCodeAt(index) | 0
  }
  return Math.abs(hash) % 100
}

export function pickRareLineReveal(input: Readonly<{
  cityId: string
  roundIndex: number
  outcome: 'correct' | 'wrong' | 'timeout'
}>): string | null {
  const line = getCityRareLine(input.cityId)
  if (!line) return null
  const seed = `${input.cityId}:${input.roundIndex}:${input.outcome}`
  if (stableBucket(seed) >= RARE_LINE_CHANCE_PERCENT) return null
  return line
}
