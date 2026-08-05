import { describe, expect, it } from 'vitest'
import type { GameResult } from '../game-core'
import { rulesForMode } from '../game-core/rules'
import { buildResultRevealSteps } from './result-reveal'

function classicResult(hits: number): GameResult {
  const cityOrder = ['a', 'b', 'c', 'd', 'e', 'f']
  return {
    mode: 'classic',
    rules: rulesForMode('classic'),
    status: 'completed',
    cityOrder,
    score: hits * 100,
    hits,
    elapsedMs: 12_000,
    remainingMs: null,
    speedBonus: 0,
    history: cityOrder.map((_, index) => index < hits),
  }
}

describe('buildResultRevealSteps', () => {
  it('always includes title, score, hits and passport in that order', () => {
    const steps = buildResultRevealSteps({
      result: classicResult(3),
      travelStamp: null,
      matchFetimons: [],
      newlyUnlockedAchievements: [],
      newlyUnlockedSecrets: [],
    })
    expect(steps.map((step) => step.id)).toEqual(['title', 'score', 'hits', 'passport'])
    expect(steps[0]!.visual).toBe('title')
    expect(steps[0]!.body).toMatch(/3 de 6/)
  })

  it('appends fetimon, achievements and secrets only when present', () => {
    const steps = buildResultRevealSteps({
      result: classicResult(4),
      travelStamp: {
        title: 'Novo carimbo',
        city: 'Varginha',
        progress: '1/30',
        newCityIds: ['varginha'],
      },
      matchFetimons: [
        { id: 'lobino', name: 'Lobino', isNew: true, freeHint: true },
      ],
      newlyUnlockedAchievements: [{ id: 'first-trip', title: 'Primeira viagem' }],
      newlyUnlockedSecrets: [{ id: 'rare-first', title: 'Primeira fala da estrada' }],
      resolveFetimonIcon: (id) => (
        id === 'lobino' ? { name: 'Lobino', assetSrc: '/collectibles/fetimons/lobino.png' } : null
      ),
    })
    expect(steps.map((step) => step.id)).toEqual([
      'title',
      'score',
      'hits',
      'passport',
      'fetimons',
      'achievements',
      'secrets',
    ])
    expect(steps.find((step) => step.id === 'fetimons')?.body).toContain('Lobino (novo)')
    expect(steps.find((step) => step.id === 'fetimons')?.body).toContain('1 dica grátis')
    expect(steps.find((step) => step.id === 'passport')?.title).toContain('carimbo')
  })

  it('collapses to a single card when reduceMotion is set', () => {
    const steps = buildResultRevealSteps({
      result: classicResult(6),
      travelStamp: null,
      matchFetimons: [{ id: 'lobino', name: 'Lobino', isNew: false, freeHint: false }],
      newlyUnlockedAchievements: [{ id: 'perfect-run', title: 'Queijim Supremo' }],
      newlyUnlockedSecrets: [],
      reduceMotion: true,
    })
    expect(steps).toHaveLength(1)
    expect(steps[0]!.id).toBe('title')
    expect(steps[0]!.body).toContain('6 de 6')
  })

  it('skips fetimon step when there were no finds', () => {
    const steps = buildResultRevealSteps({
      result: { ...classicResult(2), mode: 'challenge', remainingMs: 5_000, speedBonus: 25 },
      travelStamp: {
        title: 'Passaporte MG',
        city: 'Sul de Minas',
        progress: 'Continue explorando',
        newCityIds: [],
      },
      matchFetimons: [],
      newlyUnlockedAchievements: [],
      newlyUnlockedSecrets: [],
    })
    expect(steps.some((step) => step.id === 'fetimons')).toBe(false)
    expect(steps.find((step) => step.id === 'score')?.highlightNote).toBe('pts')
  })
})
