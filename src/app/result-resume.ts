import type { ContentManifest } from '../content/schema'
import type { GameResult } from '../game-core'
import { isValidMatchRules } from '../game-core/rules'
import type { ResultState } from './routes'

const RESULT_HISTORY_KEY = 'minasguessResult'
const RESULT_HISTORY_VERSION = 1

export type ResumableResult = Readonly<{
  state: ResultState
  resultId: string | null
}>

export function readResumableResult(
  search: string,
  historyState: unknown,
  content: ContentManifest,
): ResumableResult | null {
  if (new URLSearchParams(search).get('screen') !== 'result') return null
  if (!historyState || typeof historyState !== 'object' || Array.isArray(historyState)) return null
  const raw = (historyState as Record<string, unknown>)[RESULT_HISTORY_KEY]
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const snapshot = raw as Record<string, unknown>
  if (snapshot.version !== RESULT_HISTORY_VERSION) return null
  const result = normaliseResult(snapshot.result, content)
  if (!result) return null
  const resultId = typeof snapshot.resultId === 'string' && snapshot.resultId
    ? snapshot.resultId
    : null
  return {
    state: {
      phase: result.status === 'timeout' ? 'result-timeout' : 'result-completed',
      result,
    },
    resultId,
  }
}

export function writeResumableResult(state: ResultState, resultId: string | null): void {
  window.history.replaceState({
    [RESULT_HISTORY_KEY]: {
      version: RESULT_HISTORY_VERSION,
      result: state.result,
      resultId,
    },
  }, '', '?screen=result')
}

function normaliseResult(value: unknown, content: ContentManifest): GameResult | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const raw = value as Record<string, unknown>
  const mode = raw.mode === 'classic' || raw.mode === 'challenge' ? raw.mode : null
  const status = raw.status === 'completed' || raw.status === 'timeout' ? raw.status : null
  if (!mode || !status || !validRules(raw.rules)) return null

  const rules = raw.rules
  const validCityIds = new Set(content.cities.map((city) => city.id))
  const cityOrder = Array.isArray(raw.cityOrder)
    ? raw.cityOrder.filter((cityId): cityId is string => typeof cityId === 'string' && validCityIds.has(cityId))
    : []
  if (cityOrder.length !== rules.cityCount || new Set(cityOrder).size !== cityOrder.length) return null
  const cityPool = optionalCityPool(raw.cityPool, validCityIds, rules.cityCount)
  if (cityPool === false) return null
  if (cityPool !== undefined && !cityOrder.every((cityId, index) => cityPool[index] === cityId)) return null

  if (!Array.isArray(raw.history) || raw.history.length > cityOrder.length) return null
  const history = raw.history.map((outcome) => outcome === true ? true : outcome === false ? false : outcome === null ? null : undefined)
  if (history.some((outcome) => outcome === undefined)) return null
  if (status === 'completed' && history.length !== cityOrder.length) return null
  if (!nonNegativeNumber(raw.score)
    || !nonNegativeInteger(raw.hits)
    || raw.hits > cityOrder.length
    || raw.hits !== history.filter((outcome) => outcome === true).length
    || !nonNegativeNumber(raw.elapsedMs)
    || !(raw.remainingMs === null || nonNegativeNumber(raw.remainingMs))
    || !nonNegativeNumber(raw.speedBonus)) return null

  const roundsSeen = optionalInteger(raw.roundsSeen, cityOrder.length)
  const initialImageIndices = optionalIndexList(raw.initialImageIndices, cityOrder.length)
  const viewedImageIndices = optionalNestedIndexList(raw.viewedImageIndices, cityOrder.length)
  if (roundsSeen === false || initialImageIndices === false || viewedImageIndices === false) return null

  return {
    mode,
    rules: { ...rules },
    ...(cityPool === undefined ? {} : { cityPool }),
    status,
    cityOrder: [...cityOrder],
    score: raw.score,
    hits: raw.hits,
    elapsedMs: raw.elapsedMs,
    remainingMs: raw.remainingMs,
    speedBonus: raw.speedBonus,
    history: history as GameResult['history'],
    ...(roundsSeen === undefined ? {} : { roundsSeen }),
    ...(initialImageIndices === undefined ? {} : { initialImageIndices }),
    ...(viewedImageIndices === undefined ? {} : { viewedImageIndices }),
  }
}

function optionalCityPool(
  value: unknown,
  validCityIds: ReadonlySet<string>,
  cityCount: number,
): readonly string[] | undefined | false {
  if (value === undefined) return undefined
  if (!Array.isArray(value)
    || value.length < cityCount
    || !value.every((cityId): cityId is string => typeof cityId === 'string' && validCityIds.has(cityId))
    || new Set(value).size !== value.length) return false
  return [...value]
}

function validRules(value: unknown): value is GameResult['rules'] {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value)
    && isValidMatchRules(value as GameResult['rules']))
}

function nonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function nonNegativeInteger(value: unknown): value is number {
  return nonNegativeNumber(value) && Number.isInteger(value)
}

function optionalInteger(value: unknown, limit: number): number | undefined | false {
  if (value === undefined) return undefined
  return nonNegativeInteger(value) && value <= limit ? value : false
}

function optionalIndexList(value: unknown, limit: number): readonly number[] | undefined | false {
  if (value === undefined) return undefined
  if (!Array.isArray(value) || value.length > limit || !value.every(nonNegativeInteger)) return false
  return [...value]
}

function optionalNestedIndexList(value: unknown, limit: number): readonly (readonly number[])[] | undefined | false {
  if (value === undefined) return undefined
  if (!Array.isArray(value) || value.length > limit) return false
  const lists = value.map((entry) => optionalIndexList(entry, Number.POSITIVE_INFINITY))
  if (lists.some((entry) => entry === false || entry === undefined)) return false
  return lists as readonly (readonly number[])[]
}
