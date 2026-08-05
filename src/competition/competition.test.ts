import { describe, expect, it } from 'vitest'
import {
  advanceFromLegSummary,
  advanceFromMatchSummary,
  beginPlaying,
  compareResults,
  createCompetition,
  isTournamentOver,
  matchWinnerFromResults,
  recordLeg,
  resolveChampion,
  resolvePlayerDisplayName,
  winsNeeded,
} from './index'
import type { CompetitionSetup } from './types'
import { rulesForMode } from '../game-core/rules'
import type { GameResult } from '../game-core/types'

function result(overrides: Partial<GameResult> = {}): GameResult {
  const mode = overrides.mode ?? 'classic'
  return {
    mode,
    rules: overrides.rules ?? rulesForMode(mode),
    status: 'completed',
    cityOrder: ['a', 'b', 'c', 'd', 'e', 'f'],
    score: 300,
    hits: 3,
    elapsedMs: 10_000,
    remainingMs: null,
    speedBonus: 0,
    history: [true, true, true, false, false, false],
    ...overrides,
  }
}

function setup(overrides: Partial<CompetitionSetup> = {}): CompetitionSetup {
  const rulesMode = overrides.rulesMode ?? 'classic'
  return {
    format: overrides.format ?? 'single',
    rulesMode,
    rules: overrides.rules ?? rulesForMode(rulesMode),
    players: overrides.players ?? [
      { id: 'p1', displayName: 'Ana', avatarId: 'mascote' },
      { id: 'p2', displayName: 'Beto', avatarId: 'lobino' },
    ],
  }
}

describe('competition rules', () => {
  it('compares by score, then hits, then faster elapsed', () => {
    expect(compareResults(result({ score: 400 }), result({ score: 300 }))).toBeGreaterThan(0)
    expect(compareResults(result({ score: 300, hits: 4 }), result({ score: 300, hits: 3 }))).toBeGreaterThan(0)
    expect(compareResults(result({ score: 300, hits: 3, elapsedMs: 8_000 }), result({ score: 300, hits: 3, elapsedMs: 12_000 }))).toBeGreaterThan(0)
    expect(compareResults(result(), result())).toBe(0)
  })

  it('resolves match winners including draws', () => {
    expect(matchWinnerFromResults(result({ score: 500 }), result({ score: 100 }))).toBe('p1')
    expect(matchWinnerFromResults(result({ score: 100 }), result({ score: 500 }))).toBe('p2')
    expect(matchWinnerFromResults(result(), result())).toBe('draw')
  })

  it('requires ceil(N/2) wins for best-of-N formats', () => {
    expect(winsNeeded('single')).toBe(1)
    expect(winsNeeded('best-of-3')).toBe(2)
    expect(winsNeeded('best-of-5')).toBe(3)
    expect(winsNeeded('best-of-7')).toBe(4)
  })

  it('ends tournament on wins or max matches', () => {
    expect(isTournamentOver({ p1: 1, p2: 0 }, 'single', 1)).toBe(true)
    expect(isTournamentOver({ p1: 1, p2: 0 }, 'best-of-3', 1)).toBe(false)
    expect(isTournamentOver({ p1: 2, p2: 0 }, 'best-of-3', 2)).toBe(true)
    expect(isTournamentOver({ p1: 1, p2: 1 }, 'best-of-3', 3)).toBe(true)
    expect(isTournamentOver({ p1: 0, p2: 0 }, 'best-of-3', 2)).toBe(false)
    expect(isTournamentOver({ p1: 3, p2: 0 }, 'best-of-5', 3)).toBe(true)
    expect(isTournamentOver({ p1: 2, p2: 2 }, 'best-of-5', 4)).toBe(false)
    expect(isTournamentOver({ p1: 2, p2: 3 }, 'best-of-5', 5)).toBe(true)
  })

  it('resolves champion from wins', () => {
    expect(resolveChampion({ p1: 2, p2: 1 })).toBe('p1')
    expect(resolveChampion({ p1: 0, p2: 2 })).toBe('p2')
    expect(resolveChampion({ p1: 1, p2: 1 })).toBe('draw')
  })

  it('resolves display names with fallbacks', () => {
    expect(resolvePlayerDisplayName('  Maria  ', 'mascote', 'p1')).toBe('Maria')
    expect(resolvePlayerDisplayName('', 'lobino', 'p1')).toBe('Lobino')
    expect(resolvePlayerDisplayName('', 'mascote', 'p2')).toBe('Queijim')
  })
})

describe('competition reducer', () => {
  it('runs a single match P1 → P2 → final', () => {
    let state = createCompetition(setup())
    expect(state.phase).toBe('handoff')
    expect(state.currentPlayer).toBe('p1')

    state = beginPlaying(state)
    expect(state.phase).toBe('playing')

    state = recordLeg(state, result({ score: 400, hits: 4 }))
    expect(state.phase).toBe('leg-summary')
    expect(state.legs).toHaveLength(1)

    state = advanceFromLegSummary(state)
    expect(state.phase).toBe('handoff')
    expect(state.currentPlayer).toBe('p2')

    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 200, hits: 2 }))
    expect(state.phase).toBe('final')
    expect(state.wins).toEqual({ p1: 1, p2: 0 })
    expect(state.lastMatchWinner).toBe('p1')
    expect(state.champion).toBe('p1')
  })

  it('does not award a win on match draw; still ends single format', () => {
    let state = createCompetition(setup())
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 300 }))
    state = advanceFromLegSummary(state)
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 300 }))
    expect(state.wins).toEqual({ p1: 0, p2: 0 })
    expect(state.lastMatchWinner).toBe('draw')
    expect(state.phase).toBe('final')
    expect(state.champion).toBe('draw')
  })

  it('continues best-of-3 until two wins', () => {
    let state = createCompetition(setup({ format: 'best-of-3' }))

    // Match 0: P1 wins
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 500 }))
    state = advanceFromLegSummary(state)
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 100 }))
    expect(state.phase).toBe('match-summary')
    expect(state.wins).toEqual({ p1: 1, p2: 0 })

    state = advanceFromMatchSummary(state)
    expect(state.currentMatch).toBe(1)
    expect(state.currentPlayer).toBe('p1')
    expect(state.phase).toBe('handoff')

    // Match 1: P2 wins
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 100 }))
    state = advanceFromLegSummary(state)
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 600 }))
    expect(state.phase).toBe('match-summary')
    expect(state.wins).toEqual({ p1: 1, p2: 1 })

    state = advanceFromMatchSummary(state)
    expect(state.currentMatch).toBe(2)

    // Match 2: P1 wins → final
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 400 }))
    state = advanceFromLegSummary(state)
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 50 }))
    expect(state.phase).toBe('final')
    expect(state.wins).toEqual({ p1: 2, p2: 1 })
    expect(state.champion).toBe('p1')
  })

  it('ignores illegal transitions', () => {
    const idle = createCompetition(setup())
    expect(recordLeg(idle, result())).toBe(idle)
    expect(advanceFromLegSummary(idle)).toBe(idle)
    expect(advanceFromMatchSummary(idle)).toBe(idle)
  })

  it('rejects an orphan P2 leg without a matching P1 leg', () => {
    let state = createCompetition(setup())
    state = { ...state, phase: 'playing', currentPlayer: 'p2' }
    const next = recordLeg(state, result({ score: 100 }))
    expect(next).toBe(state)
    expect(next.legs).toHaveLength(0)
    expect(next.phase).toBe('playing')
  })

  it('rejects a second recordLeg for the same player in the same match', () => {
    let state = createCompetition(setup())
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 400 }))
    const again = recordLeg(state, result({ score: 999 }))
    expect(again).toBe(state)
    expect(again.legs).toHaveLength(1)
    expect(again.legs[0]?.result.score).toBe(400)
  })

  it('ends a best-of-3 in a draw when match 3 ties at 1–1', () => {
    let state = createCompetition(setup({ format: 'best-of-3' }))

    // Match 0: P1 wins
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 500 }))
    state = advanceFromLegSummary(state)
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 100 }))
    state = advanceFromMatchSummary(state)

    // Match 1: P2 wins
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 100 }))
    state = advanceFromLegSummary(state)
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 500 }))
    state = advanceFromMatchSummary(state)

    // Match 2: draw → series cap, champion draw
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 300 }))
    state = advanceFromLegSummary(state)
    state = beginPlaying(state)
    state = recordLeg(state, result({ score: 300 }))
    expect(state.phase).toBe('final')
    expect(state.wins).toEqual({ p1: 1, p2: 1 })
    expect(state.champion).toBe('draw')
  })
})
