import type { ContentManifest } from '../content/schema'
import { reduceGame, createGameState } from './reducer'
import { selectUniqueCityIds } from './selection'
import type { GameClock, GameEvent, GameMode, GameRng, GameState } from './types'

export type GameCore = Readonly<{
  getState(): GameState
  dispatch(event: GameEvent): GameState
  start(mode: GameMode): GameState
  replay(): GameState
}>

export function createGameCore(content: ContentManifest, dependencies: Readonly<{ clock: GameClock; rng: GameRng }>): GameCore {
  let state = createGameState()

  const dispatch = (event: GameEvent): GameState => {
    state = reduceGame(state, event, content)
    return state
  }

  return {
    getState: () => state,
    dispatch,
    start: (mode) => {
      dispatch({ type: 'open-mode-selection' })
      dispatch({ type: 'select-mode', mode })
      return dispatch({ type: 'start', cityOrder: selectUniqueCityIds(content, dependencies.rng), atMs: dependencies.clock.nowMs() })
    },
    replay: () => dispatch({ type: 'replay', cityOrder: selectUniqueCityIds(content, dependencies.rng), atMs: dependencies.clock.nowMs() }),
  }
}
