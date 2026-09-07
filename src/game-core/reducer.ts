import type { ContentCity, ContentManifest } from '../content/schema'
import {
  CONTINUE_GUARD_MS,
  HINT_PENALTY_POINTS,
  IMAGE_NAV_GUARD_MS,
  ROUND_MAX_POINTS,
  canApplyFetimonFreeHint,
  isValidMatchRules,
  rulesForMode,
  speedBonus,
} from './rules'
import { legacyRoundPlans, validRoundPlans } from './round-plan'
import type { AnsweredFeedbackState, ActiveRoundState, GameEvent, GameResult, GameState, MatchRules, RoundOutcome, RoundPlan } from './types'

export function createGameState(): GameState {
  return { phase: 'menu' }
}

export function reduceGame(state: GameState, event: GameEvent, content: ContentManifest): GameState {
  switch (event.type) {
    case 'open-mode-selection':
      return state.phase === 'menu' || state.phase === 'mode-selection' || isResult(state)
        ? { phase: 'mode-selection' }
        : state
    case 'start': {
      // Allow from result so multi-leg flows (competition) can boot the next match
      // without an intermediate home — mid-round start stays rejected.
      const rules = resolveStartRules(event.mode, event.rules)
      const cityPool = resolveCityPool(event.cityPool, content, rules?.cityCount ?? 0)
      if (!canStartMatch(state)
        || (event.mode !== 'classic' && event.mode !== 'challenge')
        || rules === null
        || (event.cityPool !== undefined && cityPool === null)
        || (cityPool !== undefined && cityPool !== null && !event.cityOrder.every((cityId, index) => cityPool[index] === cityId))
        || !validCityOrder(event.cityOrder, content, rules.cityCount)) return state
      const roundPlans = resolveRoundPlans(event.roundPlans, content, event.cityOrder, rules)
      return roundPlans ? activeRound(event.mode, rules, event.cityOrder, roundPlans, event.atMs, cityPool ?? undefined) : state
    }
    case 'tick':
      return state.phase === 'active-round' || state.phase === 'answered-feedback' ? tick(state, event.deltaMs, event.atMs) : state
    case 'answer':
      return state.phase === 'active-round' ? answer(state, event.optionIndex, event.atMs, content) : state
    case 'hint':
      return state.phase === 'active-round' ? applyHint(state, content) : state
    case 'fetimon-free-hint':
      return state.phase === 'active-round' ? applyFetimonFreeHint(state, content) : state
    case 'navigate-image':
      return state.phase === 'active-round' ? navigateImage(state, event.direction, event.atMs, content) : state
    case 'continue':
      return state.phase === 'answered-feedback' ? continueRound(state, event.atMs) : state
    case 'finish':
      return state.phase === 'answered-feedback' ? finish(state, event.atMs) : state
    case 'replay': {
      if (!isResult(state)) return state
      const rules = event.rules && isValidMatchRules(event.rules) ? event.rules : state.result.rules
      const cityPool = resolveCityPool(event.cityPool, content, rules.cityCount)
      if (!validCityOrder(event.cityOrder, content, rules.cityCount)
        || (event.cityPool !== undefined && cityPool === null)
        || (cityPool !== undefined && cityPool !== null && !event.cityOrder.every((cityId, index) => cityPool[index] === cityId))) return state
      const roundPlans = resolveRoundPlans(event.roundPlans, content, event.cityOrder, rules)
      return roundPlans ? activeRound(state.result.mode, rules, event.cityOrder, roundPlans, event.atMs, cityPool ?? undefined) : state
    }
    case 'home':
      return { phase: 'menu' }
  }
}

export function currentCity(state: ActiveRoundState | AnsweredFeedbackState, content: ContentManifest): ContentCity {
  const cityId = state.cityOrder[state.roundIndex]
  const city = content.cities.find((candidate) => candidate.id === cityId)
  if (!city) throw new Error(`Selected city is missing from content: ${cityId ?? 'unknown'}`)
  const plan = state.roundPlans[state.roundIndex]
  if (!plan) return city
  const correctOptionIndex = plan.options.indexOf(city.name) + 1
  return { ...city, options: [...plan.options], correctOptionIndex }
}

function resolveStartRules(mode: ActiveRoundState['mode'], override: MatchRules | undefined): MatchRules | null {
  if (override === undefined) return rulesForMode(mode)
  return isValidMatchRules(override) ? override : null
}

function activeRound(
  mode: ActiveRoundState['mode'],
  rules: MatchRules,
  cityOrder: readonly string[],
  roundPlans: readonly RoundPlan[],
  nowMs: number,
  cityPool?: readonly string[],
): ActiveRoundState {
  return {
    phase: 'active-round',
    mode,
    rules,
    ...(cityPool === undefined ? {} : { cityPool: [...cityPool] }),
    cityOrder: [...cityOrder],
    roundPlans: roundPlans.map((plan) => ({ ...plan, options: [...plan.options] })),
    roundIndex: 0,
    score: 0,
    hits: 0,
    elapsedMs: 0,
    totalRemainingMs: rules.totalDurationMs,
    roundRemainingMs: rules.roundDurationMs,
    roundDeadlineAtMs: nowMs + rules.roundDurationMs,
    ...(rules.totalDurationMs === null ? {} : { totalDeadlineAtMs: nowMs + rules.totalDurationMs }),
    history: [],
    hintIndex: 0,
    roundPenalty: 0,
    fetimonFreeHintUsed: false,
    imageIndex: roundPlans[0]?.initialImageIndex ?? 0,
    viewedImageIndices: [[roundPlans[0]?.initialImageIndex ?? 0]],
    nowMs,
    lastImageNavAtMs: null,
  }
}

function tick(state: ActiveRoundState | AnsweredFeedbackState, deltaMs: number, atMs?: number): GameState {
  if (!Number.isFinite(deltaMs) || deltaMs <= 0) return state
  const elapsedMs = state.elapsedMs + deltaMs
  const freezeChallengeTotal = state.phase === 'answered-feedback' && state.roundIndex === state.cityOrder.length - 1
  const totalRemainingMs = state.totalRemainingMs === null || freezeChallengeTotal
    ? state.totalRemainingMs
    : Math.max(0, state.totalRemainingMs - deltaMs)
  const roundRemainingMs = state.phase === 'active-round'
    ? Math.max(0, state.roundRemainingMs - deltaMs)
    : state.roundRemainingMs
  const absoluteNowMs = atMs !== undefined && Number.isFinite(atMs)
    ? Math.max(state.nowMs, atMs)
    : state.nowMs + deltaMs
  const progressed = { ...state, elapsedMs, totalRemainingMs, roundRemainingMs, nowMs: absoluteNowMs }

  if (totalRemainingMs === 0) {
    const closed = progressed.phase === 'active-round'
      ? feedback(progressed, null, null)
      : progressed
    return result(closed, 'timeout')
  }
  if (progressed.phase === 'active-round' && roundRemainingMs === 0) return feedback(progressed, null, null)
  return progressed
}

function answer(state: ActiveRoundState, optionIndex: number, atMs: number, content: ContentManifest): GameState {
  const city = currentCity(state, content)
  if (!Number.isInteger(optionIndex) || optionIndex < 1 || optionIndex > city.options.length) return state
  const answerAtMs = Number.isFinite(atMs) ? Math.max(state.nowMs, atMs) : state.nowMs
  const roundDeadlineAtMs = state.roundDeadlineAtMs ?? state.nowMs + state.roundRemainingMs
  const totalDeadlineAtMs = state.totalDeadlineAtMs
    ?? (state.totalRemainingMs === null ? undefined : state.nowMs + state.totalRemainingMs)
  if (answerAtMs >= roundDeadlineAtMs || (totalDeadlineAtMs !== undefined && answerAtMs >= totalDeadlineAtMs)) {
    const totalExpired = totalDeadlineAtMs !== undefined && answerAtMs >= totalDeadlineAtMs
    const expired = {
      ...state,
      nowMs: answerAtMs,
      roundRemainingMs: 0,
      ...(totalExpired ? { totalRemainingMs: 0, elapsedMs: state.rules.totalDurationMs ?? state.elapsedMs } : {}),
    }
    const closed = feedback(expired, null, null)
    return totalExpired ? result(closed, 'timeout') : closed
  }
  const isCorrect = optionIndex === city.correctOptionIndex
  const score = state.score + (isCorrect ? Math.max(0, ROUND_MAX_POINTS - state.roundPenalty) : 0)
  const hits = state.hits + (isCorrect ? 1 : 0)
  return feedback({ ...state, score, hits, nowMs: answerAtMs }, isCorrect, optionIndex)
}

function applyHint(state: ActiveRoundState, content: ContentManifest): ActiveRoundState {
  const city = currentCity(state, content)
  const cap = Math.min(state.rules.maxHints, city.hints.length)
  if (cap <= 0 || state.hintIndex >= cap) return state
  return { ...state, hintIndex: state.hintIndex + 1, roundPenalty: Math.min(ROUND_MAX_POINTS, state.roundPenalty + HINT_PENALTY_POINTS) }
}

function applyFetimonFreeHint(state: ActiveRoundState, content: ContentManifest): ActiveRoundState {
  const city = currentCity(state, content)
  if (!canApplyFetimonFreeHint({
    maxHints: state.rules.maxHints,
    phase: state.phase,
    fetimonFreeHintUsed: state.fetimonFreeHintUsed,
    hintIndex: state.hintIndex,
    hintsLength: city.hints.length,
  })) return state
  return { ...state, hintIndex: state.hintIndex + 1, fetimonFreeHintUsed: true }
}

function navigateImage(state: ActiveRoundState, direction: -1 | 1, atMs: number, content: ContentManifest): ActiveRoundState {
  const city = currentCity(state, content)
  const imageCount = Math.min(state.rules.maxImages, city.imageIds.length)
  if (imageCount < 2) return state
  if (state.lastImageNavAtMs !== null && Math.abs(atMs - state.lastImageNavAtMs) < IMAGE_NAV_GUARD_MS) return state
  const imageIndex = (state.imageIndex + direction + imageCount) % imageCount
  const viewedImageIndices = state.viewedImageIndices.map((indices, index) => index === state.roundIndex
    ? indices.includes(imageIndex) ? indices : [...indices, imageIndex]
    : indices)
  return { ...state, imageIndex, viewedImageIndices, nowMs: Math.max(state.nowMs, atMs), lastImageNavAtMs: atMs }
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
    roundRemainingMs: state.rules.roundDurationMs,
    roundDeadlineAtMs: nowMs + state.rules.roundDurationMs,
    hintIndex: 0,
    roundPenalty: 0,
    fetimonFreeHintUsed: false,
    imageIndex: state.roundPlans[state.roundIndex + 1]?.initialImageIndex ?? 0,
    viewedImageIndices: [
      ...state.viewedImageIndices,
      [state.roundPlans[state.roundIndex + 1]?.initialImageIndex ?? 0],
    ],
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
    rules: state.rules,
    ...(state.cityPool === undefined ? {} : { cityPool: [...state.cityPool] }),
    status,
    cityOrder: [...state.cityOrder],
    score: state.score + bonus,
    hits: state.hits,
    elapsedMs: state.elapsedMs,
    remainingMs: state.totalRemainingMs,
    speedBonus: bonus,
    history: [...state.history],
    roundsSeen: Math.min(state.cityOrder.length, state.roundIndex + 1),
    initialImageIndices: state.roundPlans.map((plan) => plan.initialImageIndex),
    viewedImageIndices: state.viewedImageIndices.map((indices) => [...indices]),
  }
  return status === 'completed' ? { phase: 'result-completed', result: gameResult } : { phase: 'result-timeout', result: gameResult }
}

function resolveRoundPlans(
  plans: readonly RoundPlan[] | undefined,
  content: ContentManifest,
  cityOrder: readonly string[],
  rules: MatchRules,
): readonly RoundPlan[] | null {
  if (plans === undefined) return legacyRoundPlans(content, cityOrder)
  return validRoundPlans(plans, content, cityOrder, rules) ? plans : null
}

function validCityOrder(cityOrder: readonly string[], content: ContentManifest, cityCount: number): boolean {
  return cityOrder.length === cityCount
    && new Set(cityOrder).size === cityCount
    && cityOrder.every((cityId) => content.cities.some((city) => city.id === cityId))
}

function resolveCityPool(
  cityPool: readonly string[] | undefined,
  content: ContentManifest,
  cityCount: number,
): readonly string[] | null | undefined {
  if (cityPool === undefined) return undefined
  const catalogIds = new Set(content.cities.map((city) => city.id))
  return cityPool.length >= cityCount
    && new Set(cityPool).size === cityPool.length
    && cityPool.every((cityId) => catalogIds.has(cityId))
    ? [...cityPool]
    : null
}

function isResult(state: GameState): state is Extract<GameState, { result: GameResult }> {
  return state.phase === 'result-completed' || state.phase === 'result-timeout'
}

function canStartMatch(state: GameState): boolean {
  return state.phase === 'menu' || state.phase === 'mode-selection' || isResult(state)
}
