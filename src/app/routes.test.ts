import { describe, expect, it } from 'vitest'
import type { GameState } from '../game-core'
import { isResultState, isRoundState, screenForGameState, screenFromSearch } from './routes'

describe('app routes', () => {
  it('parses supported review routes and falls back to Home', () => {
    expect(screenFromSearch('?screen=collection')).toBe('collection')
    expect(screenFromSearch('?screen=historia')).toBe('historia')
    expect(screenFromSearch('?screen=santa-rita')).toBe('santa-rita')
    expect(screenFromSearch('?screen=instructions')).toBe('instructions')
    expect(screenFromSearch('?screen=unknown')).toBe('home')
    expect(screenFromSearch('')).toBe('home')
  })

  it('maps game phases to their technical screens', () => {
    expect(screenForGameState({ phase: 'menu' })).toBe('home')
    expect(screenForGameState({ phase: 'mode-selection' })).toBe('modes')
    expect(screenForGameState(roundState())).toBe('quiz')
    expect(screenForGameState(resultState())).toBe('result')
  })

  it('narrows round and result states at the shared seam', () => {
    expect(isRoundState(roundState())).toBe(true)
    expect(isResultState(resultState())).toBe(true)
    expect(isRoundState({ phase: 'menu' })).toBe(false)
    expect(isResultState({ phase: 'menu' })).toBe(false)
  })
})

function roundState(): Extract<GameState, { phase: 'active-round' }> {
  return {
    phase: 'active-round',
    mode: 'classic',
    rules: { roundDurationMs: 30_000, totalDurationMs: null, cityCount: 1, maxHints: 2, maxImages: 2 },
    cityOrder: ['varginha'],
    roundPlans: [{ options: ['Varginha'], initialImageIndex: 0 }],
    roundIndex: 0,
    score: 0,
    hits: 0,
    elapsedMs: 0,
    totalRemainingMs: null,
    roundRemainingMs: 30_000,
    history: [],
    hintIndex: 0,
    roundPenalty: 0,
    fetimonFreeHintUsed: false,
    imageIndex: 0,
    viewedImageIndices: [[0]],
    nowMs: 0,
    lastImageNavAtMs: null,
  }
}

function resultState(): Extract<GameState, { phase: 'result-completed' }> {
  return {
    phase: 'result-completed',
    result: {
      mode: 'classic',
      rules: { roundDurationMs: 30_000, totalDurationMs: null, cityCount: 1, maxHints: 2, maxImages: 2 },
      status: 'completed',
      cityOrder: ['varginha'],
      score: 0,
      hits: 0,
      elapsedMs: 0,
      remainingMs: null,
      speedBonus: 0,
      history: [false],
    },
  }
}
