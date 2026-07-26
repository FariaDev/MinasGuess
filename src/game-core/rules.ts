import type { GameMode } from './types'

export const MATCH_CITY_COUNT = 6
export const CONTINUE_GUARD_MS = 200
export const IMAGE_NAV_GUARD_MS = 120
export const HINT_PENALTY_POINTS = 25
export const ROUND_MAX_POINTS = 100

export function roundDurationMs(mode: GameMode): number {
  return mode === 'challenge' ? 15_000 : 30_000
}

export function totalDurationMs(mode: GameMode): number | null {
  return mode === 'challenge' ? 90_000 : null
}

export function speedBonus(remainingMs: number | null): number {
  return remainingMs === null ? 0 : Math.ceil(remainingMs / 1_000) * 5
}
