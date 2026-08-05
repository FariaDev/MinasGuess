import { getCityRareLine } from '../content/city-rare-lines'
import { stableBucket } from '../util/stable-bucket'

/** Roughly one in five feedbacks shows the rare line (stable per seed). */
export const RARE_LINE_CHANCE_PERCENT = 22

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
