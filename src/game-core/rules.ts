import type { GameMode, GamePhase, MatchRules } from './types'

export const MATCH_CITY_COUNT = 6
export const CONTINUE_GUARD_MS = 200
export const IMAGE_NAV_GUARD_MS = 120
export const HINT_PENALTY_POINTS = 25
export const ROUND_MAX_POINTS = 100

export const MIN_CITY_COUNT = 1
/** Personalizado clamp. Catalog size is independent; the UI offers 3/6/9. */
export const MAX_CITY_COUNT = 40
export const MIN_MAX_HINTS = 0
export const MAX_MAX_HINTS = 2
export const MIN_MAX_IMAGES = 1
export const MAX_MAX_IMAGES = 4

/** Beta presets — classic and challenge remain bit-identical when started without overrides. */
export function rulesForMode(mode: GameMode): MatchRules {
  if (mode === 'challenge') {
    return {
      roundDurationMs: 15_000,
      totalDurationMs: 90_000,
      cityCount: MATCH_CITY_COUNT,
      maxHints: 0,
      maxImages: 1,
    }
  }
  return {
    roundDurationMs: 30_000,
    totalDurationMs: null,
    cityCount: MATCH_CITY_COUNT,
    maxHints: 2,
    maxImages: 2,
  }
}

export function roundDurationMs(mode: GameMode): number {
  return rulesForMode(mode).roundDurationMs
}

export function totalDurationMs(mode: GameMode): number | null {
  return rulesForMode(mode).totalDurationMs
}

export function speedBonus(remainingMs: number | null): number {
  return remainingMs === null ? 0 : Math.ceil(remainingMs / 1_000) * 5
}

/** Build rules for Personalizado: total clock is either off or `cityCount × roundDurationMs`. */
export function buildMatchRules(input: Readonly<{
  roundDurationMs: number
  cityCount: number
  maxHints: number
  maxImages: number
  totalClock: boolean
}>): MatchRules {
  const cityCount = clampInt(input.cityCount, MIN_CITY_COUNT, MAX_CITY_COUNT)
  const maxHints = clampInt(input.maxHints, MIN_MAX_HINTS, MAX_MAX_HINTS)
  const maxImages = clampInt(input.maxImages, MIN_MAX_IMAGES, MAX_MAX_IMAGES)
  const roundMs = Math.max(1_000, Math.floor(input.roundDurationMs))
  return {
    roundDurationMs: roundMs,
    totalDurationMs: input.totalClock ? cityCount * roundMs : null,
    cityCount,
    maxHints,
    maxImages,
  }
}

export function isValidMatchRules(rules: MatchRules): boolean {
  const totalOk = rules.totalDurationMs === null
    || (
      Number.isFinite(rules.totalDurationMs)
      && rules.totalDurationMs > 0
      && rules.totalDurationMs === rules.roundDurationMs * rules.cityCount
    )
  return Number.isFinite(rules.roundDurationMs)
    && rules.roundDurationMs >= 1_000
    && totalOk
    && Number.isInteger(rules.cityCount)
    && rules.cityCount >= MIN_CITY_COUNT
    && rules.cityCount <= MAX_CITY_COUNT
    && Number.isInteger(rules.maxHints)
    && rules.maxHints >= MIN_MAX_HINTS
    && rules.maxHints <= MAX_MAX_HINTS
    && Number.isInteger(rules.maxImages)
    && rules.maxImages >= MIN_MAX_IMAGES
    && rules.maxImages <= MAX_MAX_IMAGES
}

/** Shared victory band used by SFX, Result board, and mascot. Timeouts never win. */
export function isVictoryResult(result: Readonly<{
  status: 'completed' | 'timeout'
  hits: number
  cityOrder: readonly string[]
}>): boolean {
  if (result.status === 'timeout') return false
  return result.hits >= Math.ceil(result.cityOrder.length / 2)
}

/** Single source of truth: may a Fetimon free hint be applied right now? */
export function canApplyFetimonFreeHint(input: Readonly<{
  maxHints: number
  phase: GamePhase | string
  fetimonFreeHintUsed: boolean
  hintIndex: number
  hintsLength: number
}>): boolean {
  const cap = Math.min(input.maxHints, input.hintsLength)
  return cap > 0
    && input.phase === 'active-round'
    && !input.fetimonFreeHintUsed
    && input.hintIndex < cap
}

/** @deprecated Prefer rules.maxHints; kept for call sites that only know GameMode. */
export function canApplyFetimonFreeHintForMode(input: Readonly<{
  mode: GameMode
  phase: GamePhase | string
  fetimonFreeHintUsed: boolean
  hintIndex: number
  hintsLength: number
}>): boolean {
  return canApplyFetimonFreeHint({
    maxHints: rulesForMode(input.mode).maxHints,
    phase: input.phase,
    fetimonFreeHintUsed: input.fetimonFreeHintUsed,
    hintIndex: input.hintIndex,
    hintsLength: input.hintsLength,
  })
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, Math.floor(value)))
}
