import type { ContentManifest } from '../content/schema'
import { currentCity } from '../game-core/reducer'
import { createGameCore, type GameCore } from '../game-core/api'
import type { GameClock, GameEvent, GameMode, GameRng, GameState } from '../game-core/types'

export type GameSession = Readonly<{
  core: GameCore
  getState(): GameState
  dispatch(event: GameEvent): GameState
  selectMode(mode: GameMode): GameState
  start(mode: GameMode): GameState
  replay(): GameState
  home(): GameState
}>

export function createGameSession(content: ContentManifest, dependencies: Readonly<{ clock: GameClock; rng: GameRng }>): GameSession {
  const core = createGameCore(content, dependencies)

  const dispatch = (event: GameEvent): GameState => core.dispatch(event)

  return {
    core,
    getState: () => core.getState(),
    dispatch,
    selectMode: (mode) => {
      dispatch({ type: 'open-mode-selection' })
      return dispatch({ type: 'select-mode', mode })
    },
    start: (mode) => core.start(mode),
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
