import type { ContentCity, ContentManifest } from '../content/schema'
import {
  CONTINUE_GUARD_MS,
  HINT_PENALTY_POINTS,
  IMAGE_NAV_GUARD_MS,
  ROUND_MAX_POINTS,
  roundDurationMs,
  speedBonus,
  totalDurationMs,
} from './rules'
import type { AnsweredFeedbackState, ActiveRoundState, GameEvent, GameResult, GameState, RoundOutcome } from './types'

export function createGameState(): GameState {
  return { phase: 'menu' }
}

export function reduceGame(state: GameState, event: GameEvent, content: ContentManifest): GameState {
  switch (event.type) {
    case 'open-mode-selection':
      return state.phase === 'menu' || state.phase === 'instructions' ? { phase: 'mode-selection' } : state
    case 'select-mode':
      return state.phase === 'mode-selection' ? { phase: 'instructions', mode: event.mode } : state
    case 'start':
      return state.phase === 'instructions' && validCityOrder(event.cityOrder, content)
        ? activeRound(state.mode, event.cityOrder, event.atMs)
        : state
    case 'tick':
      return state.phase === 'active-round' || state.phase === 'answered-feedback' ? tick(state, event.deltaMs) : state
    case 'answer':
      return state.phase === 'active-round' ? answer(state, event.optionIndex, event.atMs, content) : state
    case 'hint':
      return state.phase === 'active-round' ? applyHint(state, content) : state
    case 'navigate-image':
      return state.phase === 'active-round' ? navigateImage(state, event.direction, event.atMs, content) : state
    case 'continue':
      return state.phase === 'answered-feedback' ? continueRound(state, event.atMs) : state
    case 'finish':
      return state.phase === 'answered-feedback' ? finish(state, event.atMs) : state
    case 'replay':
      return isResult(state) && validCityOrder(event.cityOrder, content)
        ? activeRound(state.result.mode, event.cityOrder, event.atMs)
        : state
    case 'home':
      return { phase: 'menu' }
  }
}

export function currentCity(state: ActiveRoundState | AnsweredFeedbackState, content: ContentManifest): ContentCity {
  const cityId = state.cityOrder[state.roundIndex]
  const city = content.cities.find((candidate) => candidate.id === cityId)
  if (!city) throw new Error(`Selected city is missing from content: ${cityId ?? 'unknown'}`)
  return city
}

function activeRound(mode: ActiveRoundState['mode'], cityOrder: readonly string[], nowMs: number): ActiveRoundState {
  return {
    phase: 'active-round',
    mode,
    cityOrder: [...cityOrder],
    roundIndex: 0,
    score: 0,
    hits: 0,
    elapsedMs: 0,
    totalRemainingMs: totalDurationMs(mode),
    roundRemainingMs: roundDurationMs(mode),
    history: [],
    hintIndex: 0,
    roundPenalty: 0,
    imageIndex: 0,
    nowMs,
    lastImageNavAtMs: null,
  }
}

function tick(state: ActiveRoundState | AnsweredFeedbackState, deltaMs: number): GameState {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return state
  const elapsedMs = state.elapsedMs + deltaMs
  const freezeChallengeTotal = state.phase === 'answered-feedback' && state.roundIndex === state.cityOrder.length - 1
  const totalRemainingMs = state.totalRemainingMs === null || freezeChallengeTotal
    ? state.totalRemainingMs
    : Math.max(0, state.totalRemainingMs - deltaMs)
  const roundRemainingMs = state.phase === 'active-round'
    ? Math.max(0, state.roundRemainingMs - deltaMs)
    : state.roundRemainingMs
  const progressed = { ...state, elapsedMs, totalRemainingMs, roundRemainingMs, nowMs: state.nowMs + deltaMs }

  if (totalRemainingMs === 0) return result(progressed, 'timeout')
  if (progressed.phase === 'active-round' && roundRemainingMs === 0) return feedback(progressed, null, null)
  return progressed
}

function answer(state: ActiveRoundState, optionIndex: number, atMs: number, content: ContentManifest): GameState {
  const city = currentCity(state, content)
  if (!Number.isInteger(optionIndex) || optionIndex < 1 || optionIndex > city.options.length) return state
  const isCorrect = optionIndex === city.correctOptionIndex
  const score = state.score + (isCorrect ? Math.max(0, ROUND_MAX_POINTS - state.roundPenalty) : 0)
  const hits = state.hits + (isCorrect ? 1 : 0)
  return feedback({ ...state, score, hits, nowMs: Math.max(state.nowMs, atMs) }, isCorrect, optionIndex)
}

function applyHint(state: ActiveRoundState, content: ContentManifest): ActiveRoundState {
  const city = currentCity(state, content)
  if (state.mode !== 'classic' || state.hintIndex >= city.hints.length) return state
  return { ...state, hintIndex: state.hintIndex + 1, roundPenalty: Math.min(ROUND_MAX_POINTS, state.roundPenalty + HINT_PENALTY_POINTS) }
}

function navigateImage(state: ActiveRoundState, direction: -1 | 1, atMs: number, content: ContentManifest): ActiveRoundState {
  const city = currentCity(state, content)
  if (state.mode !== 'classic' || city.imageIds.length < 2) return state
  if (state.lastImageNavAtMs !== null && atMs - state.lastImageNavAtMs < IMAGE_NAV_GUARD_MS) return state
  const imageIndex = (state.imageIndex + direction + city.imageIds.length) % city.imageIds.length
  return { ...state, imageIndex, nowMs: Math.max(state.nowMs, atMs), lastImageNavAtMs: atMs }
}

function feedback(state: ActiveRoundState, outcome: RoundOutcome, selectedOptionIndex: number | null): AnsweredFeedbackState {
  return {
    ...state,
    phase: 'answered-feedback',
    history: [...state.history, outcome],
    outcome,
    selectedOptionIndex,
    continueAvailableAtMs: state.nowMs + CONTINUE_GUARD_MS,
  }
}

function continueRound(state: AnsweredFeedbackState, atMs: number): GameState {
  if (atMs < state.continueAvailableAtMs) return state
  const nowMs = Math.max(state.nowMs, atMs)
  if (state.roundIndex === state.cityOrder.length - 1) return result({ ...state, nowMs }, 'completed')
  return {
    ...state,
    phase: 'active-round',
    roundIndex: state.roundIndex + 1,
    roundRemainingMs: roundDurationMs(state.mode),
    hintIndex: 0,
    roundPenalty: 0,
    imageIndex: 0,
    nowMs,
    lastImageNavAtMs: null,
  }
}

function finish(state: AnsweredFeedbackState, atMs: number): GameState {
  if (state.roundIndex !== state.cityOrder.length - 1) return state
  return continueRound(state, atMs)
}

function result(state: ActiveRoundState | AnsweredFeedbackState, status: GameResult['status']): GameState {
  const bonus = status === 'completed' ? speedBonus(state.totalRemainingMs) : 0
  const gameResult: GameResult = {
    mode: state.mode,
    status,
    cityOrder: [...state.cityOrder],
    score: state.score + bonus,
    hits: state.hits,
    elapsedMs: state.elapsedMs,
    remainingMs: state.totalRemainingMs,
    speedBonus: bonus,
    history: [...state.history],
  }
  return status === 'completed' ? { phase: 'result-completed', result: gameResult } : { phase: 'result-timeout', result: gameResult }
}

function validCityOrder(cityOrder: readonly string[], content: ContentManifest): boolean {
  return cityOrder.length === 6
    && new Set(cityOrder).size === 6
    && cityOrder.every((cityId) => content.cities.some((city) => city.id === cityId))
}

function isResult(state: GameState): state is Extract<GameState, { result: GameResult }> {
  return state.phase === 'result-completed' || state.phase === 'result-timeout'
}
