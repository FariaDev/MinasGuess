import { stableBucket } from '../util/stable-bucket'
import { FETIMON_IDS, type FetimonId, type FetimonPlacement } from './catalog'

/**
 * Chance that a Classic clue photo hides a Fetimon.
 * With 6 cities × 2 photos ≈ 12 clues, ~22% yields roughly 2–3 encounters per match.
 */
export const FETIMON_SPAWN_CHANCE_PERCENT = 22

const SAFE_LEFT = { min: 8, max: 82 } as const
const SAFE_TOP = { min: 12, max: 72 } as const
const WIDTH_PERCENT = 11.2
const ART_SCALE_PERCENT = 57

/** e2e / tests may force spawn rate without touching product defaults. */
let spawnChanceOverride: number | null = null

export function setFetimonSpawnChanceOverride(percent: number | null): void {
  if (percent === null) {
    spawnChanceOverride = null
    return
  }
  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new Error(`Fetimon spawn chance override must be 0–100 or null, got ${percent}`)
  }
  spawnChanceOverride = percent
}

function spawnChancePercent(): number {
  if (spawnChanceOverride !== null) return spawnChanceOverride
  // Optional Playwright hook (set in page.addInitScript before load).
  if (typeof window !== 'undefined') {
    const raw = (window as Window & { __MINASGUESS_FETIMON_SPAWN_PERCENT__?: unknown }).__MINASGUESS_FETIMON_SPAWN_PERCENT__
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0 && raw <= 100) return raw
  }
  return FETIMON_SPAWN_CHANCE_PERCENT
}

function mapRange(bucket: number, min: number, max: number): number {
  return min + (bucket / 99) * (max - min)
}

function round1(value: number): number {
  return Math.round(value * 10) / 10
}

/**
 * Deterministic per city/round/image: same photo in Quiz + ImageViewer shares
 * the same mascot, position, and spawn decision for that round.
 */
export function resolveFetimonSpawn(input: Readonly<{
  enabled: boolean
  cityId: string
  roundIndex: number
  imageId: string
}>): FetimonPlacement | null {
  if (!input.enabled) return null

  const base = `${input.cityId}:${input.roundIndex}:${input.imageId}`
  if (stableBucket(base) >= spawnChancePercent()) return null

  const fetimonId = FETIMON_IDS[stableBucket(`${base}:who`) % FETIMON_IDS.length] as FetimonId
  const leftPercent = round1(mapRange(stableBucket(`${base}:left`), SAFE_LEFT.min, SAFE_LEFT.max))
  const topPercent = round1(mapRange(stableBucket(`${base}:top`), SAFE_TOP.min, SAFE_TOP.max))
  const compactLeftPercent = round1(mapRange(stableBucket(`${base}:cleft`), SAFE_LEFT.min, SAFE_LEFT.max))
  const compactTopPercent = round1(mapRange(stableBucket(`${base}:ctop`), SAFE_TOP.min, SAFE_TOP.max))

  return {
    fetimonId,
    imageId: input.imageId,
    topPercent,
    leftPercent,
    compactTopPercent,
    compactLeftPercent,
    widthPercent: WIDTH_PERCENT,
    artScalePercent: ART_SCALE_PERCENT,
  }
}
