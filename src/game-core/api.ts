import type { ContentManifest } from '../content/schema'
import { reduceGame, createGameState } from './reducer'
import { buildRoundPlans } from './round-plan'
import { rulesForMode } from './rules'
import { EMPTY_REPLAY_HISTORY, selectAdaptiveCityIds, selectOrderedCityIds, type ReplayHistory } from './selection'
import type { GameClock, GameEvent, GameMode, GameRng, GameState, MatchPlan, MatchRules } from './types'

export type GameCore = Readonly<{
  getState(): GameState
  dispatch(event: GameEvent): GameState
  plan(mode: GameMode, rules?: MatchRules, cityPool?: readonly string[]): MatchPlan
  planIndependent(mode: GameMode, rules?: MatchRules, cityPool?: readonly string[]): MatchPlan
  startPlanned(plan: MatchPlan): GameState
  start(mode: GameMode, rules?: MatchRules, cityPool?: readonly string[]): GameState
  /** Plan a shared-device competition leg without reading solo learning history. */
  startIndependent(mode: GameMode, rules?: MatchRules, cityPool?: readonly string[]): GameState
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

  const planMatch = (
    mode: GameMode,
    rules: MatchRules,
    history: ReplayHistory = dependencies.replayHistory?.() ?? EMPTY_REPLAY_HISTORY,
    cityPool?: readonly string[],
  ) => {
    const cityOrder = cityPool === undefined
      ? selectAdaptiveCityIds(content, dependencies.rng, history, rules.cityCount)
      : selectOrderedCityIds(content, cityPool, rules.cityCount)
    const roundPlans = buildRoundPlans(content, cityOrder, rules, dependencies.rng, history)
    return {
      mode,
      rules,
      cityOrder,
      roundPlans,
      ...(cityPool === undefined ? {} : { cityPool }),
    }
  }

  const startPlanned = (plan: MatchPlan) => dispatch({
    type: 'start',
    mode: plan.mode,
    rules: plan.rules,
    cityOrder: plan.cityOrder,
    roundPlans: plan.roundPlans,
    atMs: dependencies.clock.nowMs(),
    ...(plan.cityPool === undefined ? {} : { cityPool: plan.cityPool }),
  })

  return {
    getState: () => state,
    dispatch,
    plan: (mode, rules, cityPool) => {
      const matchRules = rules ?? rulesForMode(mode)
      return planMatch(mode, matchRules, undefined, cityPool)
    },
    planIndependent: (mode, rules, cityPool) => {
      const matchRules = rules ?? rulesForMode(mode)
      return planMatch(mode, matchRules, EMPTY_REPLAY_HISTORY, cityPool)
    },
    startPlanned,
    start: (mode, rules, cityPool) => {
      const matchRules = rules ?? rulesForMode(mode)
      return startPlanned(planMatch(mode, matchRules, undefined, cityPool))
    },
    startIndependent: (mode, rules, cityPool) => {
      const matchRules = rules ?? rulesForMode(mode)
      return startPlanned(planMatch(mode, matchRules, EMPTY_REPLAY_HISTORY, cityPool))
    },
    replay: () => {
      const current = state
      const rules = (current.phase === 'result-completed' || current.phase === 'result-timeout')
        ? current.result.rules
        : rulesForMode('classic')
      const cityPool = (current.phase === 'result-completed' || current.phase === 'result-timeout')
        ? current.result.cityPool
        : undefined
      return dispatch({
        type: 'replay',
        ...planMatch(current.phase === 'result-completed' || current.phase === 'result-timeout' ? current.result.mode : 'classic', rules, undefined, cityPool),
        atMs: dependencies.clock.nowMs(),
        rules,
        ...(cityPool === undefined
          ? {}
          : { cityPool })
      })
    },
  }
}
