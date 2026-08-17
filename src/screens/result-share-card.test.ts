import { describe, expect, it } from 'vitest'
import type { GameResult, GameMode } from '../game-core'
import { rulesForMode } from '../game-core/rules'
import { buildResultShareCardModel } from './result-share-card'

describe('result share card model', () => {
  it('keeps score, title and mascot without city names', () => {
    const result = fixtureResult({
      mode: 'classic',
      score: 475,
      hits: 5,
      history: [true, true, false, true, true, null],
      cityOrder: ['ouro-preto', 'tiradentes', 'diamantina', 'mariana', 'congonhas', 'sabara'],
    })

    const model = buildResultShareCardModel(result)
    expect(model).toMatchObject({
      brand: 'MinasGuess',
      modeLabel: 'Clássico',
      hits: 5,
      total: 6,
      score: 475,
      title: 'Lenda do Sul de Minas',
      mascotPose: 'corrida',
      timeout: false,
      tagline: 'Você reconhece Minas só de olhar?',
    })
    expect(model.route).toEqual(['hit', 'hit', 'miss', 'hit', 'hit', 'empty'])

    const serialized = JSON.stringify(model)
    for (const spoiler of result.cityOrder) {
      expect(serialized).not.toContain(spoiler)
    }
  })

  it('marks a timeout trail and the defeat mascot', () => {
    const model = buildResultShareCardModel(fixtureResult({
      status: 'timeout',
      score: 100,
      hits: 1,
      history: [true, false],
    }))

    expect(model.timeout).toBe(true)
    expect(model.title).toBe('Tempo esgotado no caminho')
    expect(model.mascotPose).toBe('triste')
    expect(model.modeLabel).toBe('Clássico')
  })
})

function fixtureResult(overrides: Partial<GameResult> = {}): GameResult {
  const cityOrder = ['city-1', 'city-2', 'city-3', 'city-4', 'city-5', 'city-6']
  const mode = (overrides.mode ?? 'classic') as GameMode
  return {
    mode,
    rules: overrides.rules ?? rulesForMode(mode),
    status: 'completed',
    cityOrder,
    score: 300,
    hits: 3,
    elapsedMs: 20_000,
    remainingMs: null,
    speedBonus: 0,
    history: [true, true, true, false, false, false],
    ...overrides,
  }
}
