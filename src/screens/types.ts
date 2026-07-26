import type { AnsweredFeedbackState, ActiveRoundState, GameState } from '../game-core'

export type ScreenName = 'home' | 'modes' | 'instructions' | 'quiz' | 'result' | 'credits' | 'collection'
export type RoundState = ActiveRoundState | AnsweredFeedbackState
export type ResultState = Extract<GameState, { phase: 'result-completed' | 'result-timeout' }>
