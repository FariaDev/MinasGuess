import type { GameResult } from '../game-core/types'
import type { CompetitionFormat, CompetitionPlayerId } from './types'

/** Positive if `a` beats `b`, negative if `b` beats `a`, zero if draw. */
export function compareResults(a: GameResult, b: GameResult): number {
  if (a.score !== b.score) return a.score > b.score ? 1 : -1
  if (a.hits !== b.hits) return a.hits > b.hits ? 1 : -1
  if (a.elapsedMs !== b.elapsedMs) return a.elapsedMs < b.elapsedMs ? 1 : -1
  return 0
}

export function matchWinnerFromResults(
  p1: GameResult,
  p2: GameResult,
): CompetitionPlayerId | 'draw' {
  const cmp = compareResults(p1, p2)
  if (cmp > 0) return 'p1'
  if (cmp < 0) return 'p2'
  return 'draw'
}

export function seriesLength(format: CompetitionFormat): number {
  switch (format) {
    case 'single':
      return 1
    case 'best-of-3':
      return 3
    case 'best-of-5':
      return 5
    case 'best-of-7':
      return 7
  }
}

export function winsNeeded(format: CompetitionFormat): number {
  return Math.ceil(seriesLength(format) / 2)
}

export function maxMatches(format: CompetitionFormat): number {
  return seriesLength(format)
}

export function isTournamentOver(
  wins: Readonly<{ p1: number; p2: number }>,
  format: CompetitionFormat,
  matchesCompleted: number,
): boolean {
  const need = winsNeeded(format)
  if (wins.p1 >= need || wins.p2 >= need) return true
  return matchesCompleted >= maxMatches(format)
}

export function resolveChampion(
  wins: Readonly<{ p1: number; p2: number }>,
): CompetitionPlayerId | 'draw' {
  if (wins.p1 > wins.p2) return 'p1'
  if (wins.p2 > wins.p1) return 'p2'
  return 'draw'
}

export function otherPlayer(playerId: CompetitionPlayerId): CompetitionPlayerId {
  return playerId === 'p1' ? 'p2' : 'p1'
}

export function playerFromSetup(
  players: readonly [{ id: CompetitionPlayerId }, { id: CompetitionPlayerId }],
  id: CompetitionPlayerId,
) {
  return players.find((player) => player.id === id) ?? players[0]
}
