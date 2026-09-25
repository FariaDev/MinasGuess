import type { AnsweredFeedbackState, ActiveRoundState, GameState } from '../game-core'

export type ScreenName = 'home' | 'modes' | 'quiz' | 'result' | 'credits' | 'collection' | 'santa-rita' | 'historia'
export type RoundState = ActiveRoundState | AnsweredFeedbackState
export type ResultState = Extract<GameState, { phase: 'result-completed' | 'result-timeout' }>
