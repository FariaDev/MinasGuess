import type { FetimonId } from '../collectibles/catalog'
import type { GameMode, GameResult, MatchRules } from '../game-core/types'
import type { ThematicRouteId } from '../game-core/thematic-routes'

export type CompetitionAvatarId = 'mascote' | FetimonId
export type CompetitionPlayerId = 'p1' | 'p2'
export type CompetitionFormat = 'single' | 'best-of-3' | 'best-of-5' | 'best-of-7'

export type CompetitionPlayer = Readonly<{
  id: CompetitionPlayerId
  displayName: string
  avatarId: CompetitionAvatarId
}>

export type CompetitionSetup = Readonly<{
  format: CompetitionFormat
  /** Preset label for copy / result mode field. */
  rulesMode: GameMode
  /** Effective per-match rules (preset or personalizado). */
  rules: MatchRules
  /** Optional Personalizado route shared by every leg of the duel. */
  thematicRouteId?: ThematicRouteId
  cityPool?: readonly string[]
  players: readonly [CompetitionPlayer, CompetitionPlayer]
}>

export type CompetitionLeg = Readonly<{
  matchIndex: number
  playerId: CompetitionPlayerId
  result: GameResult
}>

/** UI phase after setup is confirmed. Setup itself lives in App, not here. */
export type CompetitionPhase =
  | 'handoff'
  | 'playing'
  | 'leg-summary'
  | 'match-summary'
  | 'final'

export type CompetitionState = Readonly<{
  setup: CompetitionSetup
  phase: CompetitionPhase
  /** 0-based match index (0..N-1 in best-of-N). */
  currentMatch: number
  currentPlayer: CompetitionPlayerId
  wins: Readonly<{ p1: number; p2: number }>
  legs: readonly CompetitionLeg[]
  /** Winner of the match that just finished (both legs). */
  lastMatchWinner: CompetitionPlayerId | 'draw' | null
  champion: CompetitionPlayerId | 'draw' | null
}>
