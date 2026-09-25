import type { GameState } from '../game-core'

export type TechnicalScreen = 'home' | 'modes' | 'quiz' | 'result' | 'credits' | 'collection' | 'santa-rita' | 'historia'
export type InitialRoute = TechnicalScreen | 'instructions'
export type RoundState = Extract<GameState, { phase: 'active-round' | 'answered-feedback' }>
export type ResultState = Extract<GameState, { phase: 'result-completed' | 'result-timeout' }>

export function screenFromSearch(search: string): InitialRoute {
  const screen = new URLSearchParams(search).get('screen')
  if (screen === 'instructions') return 'instructions'
  return screen === 'modes' || screen === 'quiz' || screen === 'result' || screen === 'credits' || screen === 'collection' || screen === 'santa-rita' || screen === 'historia'
    ? screen
    : 'home'
}

export function screenForGameState(state: GameState): TechnicalScreen {
  return state.phase === 'mode-selection'
    ? 'modes'
    : state.phase === 'active-round' || state.phase === 'answered-feedback'
      ? 'quiz'
      : isResultState(state) ? 'result' : 'home'
}

export function isRoundState(state: GameState): state is RoundState {
  return state.phase === 'active-round' || state.phase === 'answered-feedback'
}

export function isResultState(state: GameState): state is ResultState {
  return state.phase === 'result-completed' || state.phase === 'result-timeout'
}
