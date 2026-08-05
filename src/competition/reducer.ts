import type { GameResult } from '../game-core/types'
import {
  isTournamentOver,
  matchWinnerFromResults,
  resolveChampion,
} from './rules'
import type { CompetitionSetup, CompetitionState } from './types'

export function createCompetition(setup: CompetitionSetup): CompetitionState {
  return {
    setup,
    phase: 'handoff',
    currentMatch: 0,
    currentPlayer: 'p1',
    wins: { p1: 0, p2: 0 },
    legs: [],
    lastMatchWinner: null,
    champion: null,
  }
}

export function beginPlaying(state: CompetitionState): CompetitionState {
  if (state.phase !== 'handoff') return state
  return { ...state, phase: 'playing' }
}

/** Record a finished core match for the current player. */
export function recordLeg(state: CompetitionState, result: GameResult): CompetitionState {
  if (state.phase !== 'playing') return state

  // Idempotent: reject a second leg for the same player in the same match.
  if (state.legs.some(
    (entry) => entry.matchIndex === state.currentMatch && entry.playerId === state.currentPlayer,
  )) {
    return state
  }

  // Orphan P2: no matching P1 leg for this match — reject without mutating.
  if (state.currentPlayer === 'p2') {
    const p1Leg = state.legs.find(
      (entry) => entry.matchIndex === state.currentMatch && entry.playerId === 'p1',
    )
    if (!p1Leg) return state
  }

  const leg = {
    matchIndex: state.currentMatch,
    playerId: state.currentPlayer,
    result,
  }
  const legs = [...state.legs, leg]

  if (state.currentPlayer === 'p1') {
    return {
      ...state,
      legs,
      phase: 'leg-summary',
    }
  }

  const p1Leg = state.legs.find(
    (entry) => entry.matchIndex === state.currentMatch && entry.playerId === 'p1',
  )
  if (!p1Leg) return state

  const winner = matchWinnerFromResults(p1Leg.result, result)
  const wins = {
    p1: state.wins.p1 + (winner === 'p1' ? 1 : 0),
    p2: state.wins.p2 + (winner === 'p2' ? 1 : 0),
  }
  const matchesCompleted = state.currentMatch + 1
  const over = isTournamentOver(wins, state.setup.format, matchesCompleted)

  return {
    ...state,
    legs,
    wins,
    lastMatchWinner: winner,
    phase: over ? 'final' : 'match-summary',
    champion: over ? resolveChampion(wins) : null,
  }
}

/** After P1 leg summary → handoff to P2. */
export function advanceFromLegSummary(state: CompetitionState): CompetitionState {
  if (state.phase !== 'leg-summary') return state
  return {
    ...state,
    phase: 'handoff',
    currentPlayer: 'p2',
  }
}

/** After match summary (Bo3 continues) → next match, P1 handoff. */
export function advanceFromMatchSummary(state: CompetitionState): CompetitionState {
  if (state.phase !== 'match-summary') return state
  return {
    ...state,
    phase: 'handoff',
    currentMatch: state.currentMatch + 1,
    currentPlayer: 'p1',
    lastMatchWinner: null,
  }
}

export function playerById(state: CompetitionState, id: 'p1' | 'p2') {
  return state.setup.players.find((player) => player.id === id) ?? state.setup.players[0]
}
