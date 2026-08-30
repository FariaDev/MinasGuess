import type { ContentManifest } from '../content/schema'
import { currentCity } from '../game-core/reducer'
import { createGameCore, type GameCore } from '../game-core/api'
import type { ReplayHistory } from '../game-core/selection'
import type { GameClock, GameEvent, GameMode, GameRng, GameState, MatchPlan, MatchRules } from '../game-core/types'

export type GameSession = Readonly<{
  core: GameCore
  getState(): GameState
  dispatch(event: GameEvent): GameState
  plan(mode: GameMode, rules?: MatchRules, cityPool?: readonly string[]): MatchPlan
  planIndependent(mode: GameMode, rules?: MatchRules, cityPool?: readonly string[]): MatchPlan
  startPlanned(plan: MatchPlan): GameState
  start(mode: GameMode, rules?: MatchRules, cityPool?: readonly string[]): GameState
  startIndependent(mode: GameMode, rules?: MatchRules, cityPool?: readonly string[]): GameState
  replay(): GameState
  home(): GameState
}>

export function createGameSession(content: ContentManifest, dependencies: Readonly<{ clock: GameClock; rng: GameRng; replayHistory?: () => ReplayHistory }>): GameSession {
  const core = createGameCore(content, dependencies)

  const dispatch = (event: GameEvent): GameState => core.dispatch(event)

  return {
    core,
    getState: () => core.getState(),
    dispatch,
    plan: (mode, rules, cityPool) => core.plan(mode, rules, cityPool),
    planIndependent: (mode, rules, cityPool) => core.planIndependent(mode, rules, cityPool),
    startPlanned: (plan) => core.startPlanned(plan),
    start: (mode, rules, cityPool) => core.start(mode, rules, cityPool),
    startIndependent: (mode, rules, cityPool) => core.startIndependent(mode, rules, cityPool),
    replay: () => core.replay(),
    home: () => dispatch({ type: 'home' }),
  }
}

export function createReviewResult(session: GameSession, content: ContentManifest): GameState {
  return createReviewResultWithPattern(session, content, () => true)
}

export function createReviewJourneyResult(session: GameSession, content: ContentManifest): GameState {
  return createReviewResultWithPattern(session, content, (index) => index % 2 === 0)
}

function createReviewResultWithPattern(
  session: GameSession,
  content: ContentManifest,
  answerCorrectly: (index: number) => boolean,
): GameState {
  const existing = session.getState()
  if (existing.phase === 'result-completed' || existing.phase === 'result-timeout') return existing
  let state = session.start('classic')

  for (let index = 0; index < 6; index += 1) {
    if (state.phase !== 'active-round') throw new Error(`Review session expected active round, got ${state.phase}`)
    const city = currentCity(state, content)
    const optionIndex = answerCorrectly(index) ? city.correctOptionIndex : city.correctOptionIndex === 1 ? 2 : 1
    state = session.dispatch({ type: 'answer', optionIndex, atMs: state.nowMs })
    if (state.phase !== 'answered-feedback') throw new Error(`Review session expected feedback, got ${state.phase}`)
    state = session.dispatch({ type: index === 5 ? 'finish' : 'continue', atMs: state.continueAvailableAtMs })
  }

  return state
}

export function createReviewQuizFeedback(
  session: GameSession,
  content: ContentManifest,
  cityId = 'carmo-de-minas',
): GameState {
  const existing = session.getState()
  if (existing.phase === 'answered-feedback') return existing
  const reviewCity = content.cities.find((city) => city.id === cityId)
  if (!reviewCity) throw new Error(`Review city not found: ${cityId}`)
  const cityPool = [reviewCity.id, ...content.cities.filter((city) => city.id !== reviewCity.id).slice(0, 5).map((city) => city.id)]
  let state = session.start('classic', undefined, cityPool)
  if (state.phase !== 'active-round') throw new Error(`Review session expected active round, got ${state.phase}`)
  const city = currentCity(state, content)
  state = session.dispatch({ type: 'answer', optionIndex: city.correctOptionIndex, atMs: state.nowMs })
  if (state.phase !== 'answered-feedback') throw new Error(`Review session expected feedback, got ${state.phase}`)
  return state
}
