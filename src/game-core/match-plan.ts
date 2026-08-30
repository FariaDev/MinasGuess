import type { ContentManifest } from '../content/schema'
import { validRoundPlans } from './round-plan'
import { isValidMatchRules } from './rules'
import type { GameMode, MatchPlan, MatchRules } from './types'

/**
 * Decode a persisted match plan at the game-core seam.
 *
 * Persisted data is untrusted even when it was originally produced by this
 * application: an older build, a partial write or DevTools can all change it.
 */
export function decodeMatchPlan(value: unknown, content: ContentManifest): MatchPlan | null {
  if (!isRecord(value) || !isGameMode(value.mode) || !isMatchRules(value.rules)) return null
  if (!isStringArray(value.cityOrder) || value.cityOrder.length !== value.rules.cityCount) return null
  if (new Set(value.cityOrder).size !== value.cityOrder.length) return null

  const catalogIds = new Set(content.cities.map((city) => city.id))
  if (!value.cityOrder.every((cityId) => catalogIds.has(cityId))) return null

  const cityPool = value.cityPool
  if (cityPool !== undefined) {
    if (!isStringArray(cityPool) || cityPool.length < value.rules.cityCount) return null
    if (new Set(cityPool).size !== cityPool.length || !cityPool.every((cityId) => catalogIds.has(cityId))) return null
    if (!value.cityOrder.every((cityId, index) => cityPool[index] === cityId)) return null
  }

  if (!Array.isArray(value.roundPlans)
    || !validRoundPlans(value.roundPlans as MatchPlan['roundPlans'], content, value.cityOrder, value.rules)) return null

  return {
    mode: value.mode,
    rules: value.rules,
    cityOrder: value.cityOrder,
    roundPlans: value.roundPlans as MatchPlan['roundPlans'],
    ...(cityPool === undefined ? {} : { cityPool }),
  }
}

function isMatchRules(value: unknown): value is MatchRules {
  if (!isRecord(value)) return false
  const candidate = value as Partial<MatchRules>
  return typeof candidate.roundDurationMs === 'number'
    && (candidate.totalDurationMs === null || typeof candidate.totalDurationMs === 'number')
    && typeof candidate.cityCount === 'number'
    && typeof candidate.maxHints === 'number'
    && typeof candidate.maxImages === 'number'
    && isValidMatchRules(candidate as MatchRules)
}

function isGameMode(value: unknown): value is GameMode {
  return value === 'classic' || value === 'challenge'
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}
