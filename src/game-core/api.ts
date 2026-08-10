import type { ContentManifest } from '../content/schema'
import { reduceGame, createGameState } from './reducer'
import { buildRoundPlans } from './round-plan'
import { rulesForMode } from './rules'
import { EMPTY_REPLAY_HISTORY, selectAdaptiveCityIds, type ReplayHistory } from './selection'
import type { GameClock, GameEvent, GameMode, GameRng, GameState, MatchRules } from './types'

export type GameCore = Readonly<{
  getState(): GameState
  dispatch(event: GameEvent): GameState
  start(mode: GameMode, rules?: MatchRules): GameState
  /** Plan a shared-device competition leg without reading solo learning history. */
  startIndependent(mode: GameMode, rules?: MatchRules): GameState
  replay(): GameState
}>

export function createGameCore(content: ContentManifest, dependencies: Readonly<{
  clock: GameClock
  rng: GameRng
  replayHistory?: () => ReplayHistory
}>): GameCore {
  let state = createGameState()

  const dispatch = (event: GameEvent): GameState => {
    state = reduceGame(state, event, content)
    return state
  }

  const planMatch = (rules: MatchRules, history: ReplayHistory = dependencies.replayHistory?.() ?? EMPTY_REPLAY_HISTORY) => {
    const cityOrder = selectAdaptiveCityIds(content, dependencies.rng, history, rules.cityCount)
    const roundPlans = buildRoundPlans(content, cityOrder, rules, dependencies.rng, history)
    return { cityOrder, roundPlans }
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
        ...planMatch(matchRules),
        atMs: dependencies.clock.nowMs(),
      })
    },
    startIndependent: (mode, rules) => {
      const matchRules = rules ?? rulesForMode(mode)
      return dispatch({
        type: 'start',
        mode,
        rules: matchRules,
        ...planMatch(matchRules, EMPTY_REPLAY_HISTORY),
        atMs: dependencies.clock.nowMs(),
      })
    },
    replay: () => {
      const current = state
      const rules = (current.phase === 'result-completed' || current.phase === 'result-timeout')
        ? current.result.rules
        : rulesForMode('classic')
      return dispatch({
        type: 'replay',
        ...planMatch(rules),
        atMs: dependencies.clock.nowMs(),
        rules,
      })
    },
  }
}
