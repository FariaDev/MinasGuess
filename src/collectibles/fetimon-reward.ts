import { stableBucket } from '../util/stable-bucket'

/** Roughly one in two eligible Fetimon discoveries grants a free hint (stable per seed). */
export const FETIMON_FREE_HINT_CHANCE_PERCENT = 55

/** Chance roll only — eligibility is owned by game-core `canApplyFetimonFreeHint`. */
export function shouldGrantFetimonFreeHint(input: Readonly<{
  cityId: string
  roundIndex: number
  imageId: string
  fetimonId: string
  eligible: boolean
}>): boolean {
  if (!input.eligible) return false
  const seed = `${input.cityId}:${input.roundIndex}:${input.imageId}:${input.fetimonId}`
  return stableBucket(seed) < FETIMON_FREE_HINT_CHANCE_PERCENT
}
