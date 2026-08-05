import type { ContentManifest } from '../content/schema'
import { reduceGame, createGameState } from './reducer'
import { rulesForMode } from './rules'
import { selectUniqueCityIds } from './selection'
import type { GameClock, GameEvent, GameMode, GameRng, GameState, MatchRules } from './types'

export type GameCore = Readonly<{
  getState(): GameState
  dispatch(event: GameEvent): GameState
  start(mode: GameMode, rules?: MatchRules): GameState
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
    start: (mode, rules) => {
      const matchRules = rules ?? rulesForMode(mode)
      return dispatch({
        type: 'start',
        mode,
        rules: matchRules,
        cityOrder: selectUniqueCityIds(content, dependencies.rng, matchRules.cityCount),
        atMs: dependencies.clock.nowMs(),
      })
    },
    replay: () => {
      const current = state
      const cityCount = (current.phase === 'result-completed' || current.phase === 'result-timeout')
        ? current.result.rules.cityCount
        : rulesForMode('classic').cityCount
      const rules = (current.phase === 'result-completed' || current.phase === 'result-timeout')
        ? current.result.rules
        : undefined
      return dispatch({
        type: 'replay',
        cityOrder: selectUniqueCityIds(content, dependencies.rng, cityCount),
        atMs: dependencies.clock.nowMs(),
        rules,
      })
    },
  }
}
