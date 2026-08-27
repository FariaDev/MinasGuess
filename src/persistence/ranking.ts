import type { GameMode, MatchRules, RoundOutcome } from '../game-core/types'
import { readJson, type StorageLike, writeJson } from './storage'

export const RANKING_KEYS: Readonly<Record<GameMode, string>> = {
  classic: 'minasguess_ranking_classic_6r',
  challenge: 'minasguess_ranking_challenge_6r',
}

export function customRankingStorageKey(mode: GameMode, rules: MatchRules, routeId?: string): string {
  const totalClock = rules.totalDurationMs === null ? 'off' : 'on'
  const route = routeId?.match(/^[a-z0-9]+(?:-[a-z0-9]+)*$/) ? `_route-${routeId}` : ''
  return `minasguess_ranking_custom_${mode}_${rules.cityCount}r_${rules.roundDurationMs}ms_${rules.maxHints}h_${rules.maxImages}f_total-${totalClock}${route}`
}

export type RankingAttempt = Readonly<{
  id: string
  mode: GameMode
  score: number
  hits: number
  total: number
  elapsed: number
  remaining: number
  bonus: number
  status: 'completed' | 'timeout'
  history: readonly RoundOutcome[]
  cityOrder: readonly string[]
  date: string
}>

export type RankingProjection = Readonly<{
  label: 'Rank local'
  entries: readonly RankingAttempt[]
  position: number
  displayEntries: readonly RankingAttempt[]
}>

export function createRankingRepository(storage: StorageLike | null | undefined) {
  const read = (mode: GameMode, storageKey = RANKING_KEYS[mode]): readonly RankingAttempt[] => normaliseList(readJson(storage, storageKey), mode)

  const record = (attempt: RankingAttempt, storageKey = RANKING_KEYS[attempt.mode]): RankingProjection => {
    const current = normaliseAttempt(attempt, attempt.mode)
    if (!current) throw new Error('A ranking attempt requires a valid id and mode')
    const ranking = [...read(current.mode, storageKey)]
    const index = ranking.findIndex((entry) => entry.id === current.id)
    if (index >= 0) {
      const prior = ranking[index]
      ranking[index] = { ...current, date: prior?.date || current.date }
    } else ranking.push(current)

    ranking.sort(compareAttempts)
    const position = Math.max(1, ranking.findIndex((entry) => entry.id === current.id) + 1)
    const entries = ranking.slice(0, 10)
    writeJson(storage, storageKey, entries)
    const storedCurrent = entries.find((entry) => entry.id === current.id) ?? current
    const top = entries.slice(0, 5)
    const displayEntries = top.some((entry) => entry.id === current.id)
      ? top
      : [...top.slice(0, 4), storedCurrent]
    return { label: 'Rank local', entries, position, displayEntries }
  }

  return { read, record }
}

function normaliseList(value: unknown, mode: GameMode): RankingAttempt[] {
  if (!Array.isArray(value)) return []
  return value.map((item) => normaliseAttempt(item, mode)).filter((item): item is RankingAttempt => item !== null)
}

function normaliseAttempt(value: unknown, expectedMode: GameMode): RankingAttempt | null {
  if (!value || typeof value !== 'object') return null
  const item = value as Record<string, unknown>
  const mode = item.mode === 'challenge' ? 'challenge' : item.mode === 'classic' ? 'classic' : expectedMode
  const id = string(item.id)
  if (!id) return null
  const total = nonNegativeInt(item.total, 6)
  const history = Array.isArray(item.history)
    ? item.history.slice(0, total).map((hit) => hit === true || hit === 1 ? true : hit === null || hit === undefined ? null : false)
    : []
  return {
    id,
    mode,
    score: number(item.score),
    hits: nonNegativeInt(item.hits, 0),
    total,
    elapsed: number(item.elapsed),
    remaining: number(item.remaining),
    bonus: number(item.bonus),
    status: item.status === 'timeout' ? 'timeout' : 'completed',
    history,
    cityOrder: Array.isArray(item.cityOrder) ? item.cityOrder.filter((cityId): cityId is string => typeof cityId === 'string') : [],
    date: string(item.date) || '',
  }
}

function compareAttempts(left: RankingAttempt, right: RankingAttempt): number {
  return right.score - left.score || right.hits - left.hits || left.elapsed - right.elapsed
}

function number(value: unknown): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function nonNegativeInt(value: unknown, fallback: number): number {
  return Math.max(0, Math.floor(number(value) || fallback))
}

function string(value: unknown): string {
  return typeof value === 'string' ? value : ''
}
