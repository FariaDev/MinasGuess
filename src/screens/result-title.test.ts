import { describe, expect, it } from 'vitest'
import type { GameResult } from '../game-core'
import { rulesForMode } from '../game-core/rules'
import { selectResultTitle } from './result-title'

describe('selectResultTitle', () => {
  it('labels timeout first, even with hits', () => {
    expect(selectResultTitle(fixture({ status: 'timeout', hits: 3 })).label).toBe('Tempo esgotado no caminho')
    expect(selectResultTitle(fixture({ status: 'timeout', hits: 3 })).perfect).toBe(false)
  })

  it('awards Queijim Supremo only on a completed perfect route', () => {
    const title = selectResultTitle(fixture({ status: 'completed', hits: 6 }))
    expect(title).toEqual({ id: 'queijim-supremo', label: 'Queijim Supremo', perfect: true })
  })

  it('maps remaining hit bands for six-round matches', () => {
    expect(selectResultTitle(fixture({ hits: 5 })).label).toBe('Lenda do Sul de Minas')
    expect(selectResultTitle(fixture({ hits: 4 })).label).toBe('Conhecedor das Praças')
    expect(selectResultTitle(fixture({ hits: 3 })).label).toBe('Conhecedor das Praças')
    expect(selectResultTitle(fixture({ hits: 2 })).label).toBe('Mineiro em Treinamento')
    expect(selectResultTitle(fixture({ hits: 1 })).label).toBe('Mineiro em Treinamento')
    expect(selectResultTitle(fixture({ hits: 0 })).label).toBe('Turista Perdido')
  })
})

function fixture(overrides: Partial<Omit<GameResult, 'hits'>> & { hits: number }): GameResult {
  const cityOrder = overrides.cityOrder ?? ['a', 'b', 'c', 'd', 'e', 'f']
  const hits = overrides.hits
  const mode = overrides.mode ?? 'classic'
  return {
    mode,
    rules: overrides.rules ?? rulesForMode(mode),
    status: overrides.status ?? 'completed',
    cityOrder,
    score: overrides.score ?? hits * 100,
    hits,
    elapsedMs: overrides.elapsedMs ?? 12_000,
    remainingMs: overrides.remainingMs ?? null,
    speedBonus: overrides.speedBonus ?? 0,
    history: overrides.history ?? cityOrder.map((_, index) => index < hits),
  }
}
