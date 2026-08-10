import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import type { GameResult } from '../game-core'
import { rulesForMode } from '../game-core/rules'
import type { RankingProjection } from '../persistence/ranking'
import { describe, expect, it } from 'vitest'
import { buildPostMatchJourney } from './post-match-journey-data'

const content = contentManifestSchema.parse(manifestJson)

describe('buildPostMatchJourney', () => {
  it('builds the five deterministic posts from the current attempt', () => {
    const result = fixtureResult({
      mode: 'challenge',
      status: 'completed',
      score: 420,
      hits: 3,
      speedBonus: 120,
      remainingMs: 12_000,
      history: [true, false, null, true, false, true],
    })
    const ranking: RankingProjection = {
      label: 'Rank local',
      entries: [],
      position: 2,
      displayEntries: [],
    }

    const model = buildPostMatchJourney({ result, ranking, content })

    expect(model.posts).toHaveLength(5)
    expect(model.posts[0]).toMatchObject({ kind: 'score', score: 420, speedBonus: 120, statusLabel: 'Partida concluída' })
    expect(model.posts[1]).toMatchObject({ kind: 'hits', hits: 3, total: 6, outcomes: ['correct', 'wrong', 'timeout', 'correct', 'wrong', 'correct'] })
    expect(model.posts[2]).toMatchObject({ kind: 'ranking', position: 2, mode: 'challenge', score: 420 })
    expect(model.posts[3]).toMatchObject({ kind: 'summary', mode: 'challenge', hits: 3, total: 6, remainingMs: 12_000, performanceTitle: 'Conhecedor das Praças' })
    expect(model.missedCities.map((city) => city.id)).toEqual([result.cityOrder[1], result.cityOrder[2], result.cityOrder[4]])
    expect(model.missedCities.map((city) => city.outcome)).toEqual(['wrong', 'timeout', 'wrong'])
    expect(model.missedCities.every((city) => city.curiosity.length > 0 && city.media.fallback.length > 0)).toBe(true)

    const scorePost = model.posts[0]
    expect(scorePost.kind).toBe('score')
    if (scorePost.kind === 'score') {
      expect(scorePost.photos).toHaveLength(6)
      expect(scorePost.photos.map((photo) => photo.cityId)).toEqual(result.cityOrder)
      expect(scorePost.photos.map((photo) => photo.media.assetId)).toEqual(result.cityOrder.map((cityId) => content.cities.find((city) => city.id === cityId)?.imageIds[0]))
    }

    const hitsPost = model.posts[1]
    expect(hitsPost.kind).toBe('hits')
    if (hitsPost.kind === 'hits') expect(hitsPost.featuredPhoto?.cityId).toBe(result.cityOrder[0])
  })

  it('keeps a route-perfect fallback post instead of an empty list', () => {
    const result = fixtureResult({ hits: 6, history: [true, true, true, true, true, true] })
    const model = buildPostMatchJourney({ result, ranking: null, content })

    expect(model.missedCities).toEqual([])
    expect(model.posts[4]).toMatchObject({ kind: 'missed-cities', title: 'Rota perfeita', perfect: true, missedCities: [] })
    expect(model.posts[3]).toMatchObject({ performanceTitle: 'Queijim Supremo', perfect: true })
  })

  it.each([3, 9] as const)('keeps one representative photo and one outcome per city for %i-city matches', (total) => {
    const cityOrder = content.cities.slice(0, total).map((city) => city.id)
    const history = Array.from({ length: total }, (_, index) => index % 2 === 0)
    const result = fixtureResult({
      cityOrder,
      rules: { ...rulesForMode('classic'), cityCount: total },
      history,
      hits: history.filter(Boolean).length,
    })

    const model = buildPostMatchJourney({ result, ranking: null, content })
    const scorePost = model.posts[0]
    const hitsPost = model.posts[1]

    expect(scorePost.kind).toBe('score')
    if (scorePost.kind === 'score') {
      expect(scorePost.photos).toHaveLength(total)
      expect(scorePost.photos.map((photo) => photo.cityId)).toEqual(cityOrder)
    }
    expect(hitsPost.kind).toBe('hits')
    if (hitsPost.kind === 'hits') {
      expect(hitsPost.total).toBe(total)
      expect(hitsPost.outcomes).toHaveLength(total)
    }
  })

  it('projects only real ranking rows and marks the current attempt', () => {
    const result = fixtureResult({ score: 510, hits: 5 })
    const model = buildPostMatchJourney({
      result,
      currentAttemptId: 'current-attempt',
      content,
      ranking: {
        label: 'Rank local',
        entries: [
          { id: 'top-attempt', mode: 'classic', score: 600, hits: 6, total: 6, elapsed: 20, remaining: 0, bonus: 0, status: 'completed', history: [true], cityOrder: [], date: '2026-07-01' },
          { id: 'current-attempt', mode: 'classic', score: 510, hits: 5, total: 6, elapsed: 22, remaining: 0, bonus: 0, status: 'completed', history: [true], cityOrder: [], date: '2026-07-02' },
        ],
        position: 2,
        displayEntries: [
          { id: 'top-attempt', mode: 'classic', score: 600, hits: 6, total: 6, elapsed: 20, remaining: 0, bonus: 0, status: 'completed', history: [true], cityOrder: [], date: '2026-07-01' },
          { id: 'current-attempt', mode: 'classic', score: 510, hits: 5, total: 6, elapsed: 22, remaining: 0, bonus: 0, status: 'completed', history: [true], cityOrder: [], date: '2026-07-02' },
        ],
      },
    })

    expect(model.posts[2]).toMatchObject({ rankingRows: [{ position: 1, score: 600, isCurrent: false }, { position: 2, score: 510, isCurrent: true }] })
  })

  it('uses a safe placeholder when a city is absent from the manifest and tolerates a late ranking', () => {
    const result = fixtureResult({ cityOrder: ['missing-city', ...content.cities.slice(1, 6).map((city) => city.id)], history: [null, true, true, true, true, true], hits: 5, status: 'timeout' })
    const model = buildPostMatchJourney({ result, ranking: null, content })

    expect(model.posts[2]).toMatchObject({ position: null })
    expect(model.missedCities[0]).toMatchObject({ id: 'missing-city', name: 'Cidade não encontrada', outcome: 'timeout' })
    expect(model.missedCities[0]?.media.fallback).toMatch(/^data:image\/svg\+xml/)

    const scorePost = model.posts[0]
    expect(scorePost.kind).toBe('score')
    if (scorePost.kind === 'score') expect(scorePost.photos[0]?.media.assetId).toBe('missing-media-missing-city')

    const ranked = buildPostMatchJourney({ result, ranking: { label: 'Rank local', entries: [], position: 1, displayEntries: [] }, content })
    expect(ranked.posts[2]).toMatchObject({ position: 1 })
  })
})

function fixtureResult(overrides: Partial<GameResult> = {}): GameResult {
  const cityOrder = content.cities.slice(0, 6).map((city) => city.id)
  const mode = overrides.mode ?? 'classic'
  return {
    mode,
    rules: overrides.rules ?? rulesForMode(mode),
    status: 'completed',
    cityOrder,
    score: 300,
    hits: 3,
    elapsedMs: 24_000,
    remainingMs: null,
    speedBonus: 0,
    history: [true, true, true, false, false, false],
    ...overrides,
  }
}
