import type { ContentManifest } from '../content/schema'
import { currentCity } from '../game-core/reducer'
import { createGameCore, type GameCore } from '../game-core/api'
import type { ReplayHistory } from '../game-core/selection'
import type { GameClock, GameEvent, GameMode, GameRng, GameState, MatchRules } from '../game-core/types'

export type GameSession = Readonly<{
  core: GameCore
  getState(): GameState
  dispatch(event: GameEvent): GameState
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
    start: (mode, rules, cityPool) => core.start(mode, rules, cityPool),
    startIndependent: (mode, rules, cityPool) => core.startIndependent(mode, rules, cityPool),
    replay: () => core.replay(),
    home: () => dispatch({ type: 'home' }),
  }
}

export function createReviewResult(session: GameSession, content: ContentManifest): GameState {
  const existing = session.getState()
  if (existing.phase === 'result-completed' || existing.phase === 'result-timeout') return existing
  let state = session.start('classic')

  for (let index = 0; index < 6; index += 1) {
    if (state.phase !== 'active-round') throw new Error(`Review session expected active round, got ${state.phase}`)
    const city = currentCity(state, content)
    state = session.dispatch({ type: 'answer', optionIndex: city.correctOptionIndex, atMs: state.nowMs })
    if (state.phase !== 'answered-feedback') throw new Error(`Review session expected feedback, got ${state.phase}`)
    state = session.dispatch({ type: index === 5 ? 'finish' : 'continue', atMs: state.continueAvailableAtMs })
  }

  return state
}
