import manifestJson from '../../content/generated/content-manifest.json'
import { describe, expect, it } from 'vitest'
import { finishMatch } from './finish-match'
import { contentManifestSchema } from '../../content/schema'
import { rulesForMode } from '../../game-core/rules'
import type { GameResult } from '../../game-core/types'
import type { StorageLike } from '../../persistence/storage'
import { customRankingStorageKey } from '../../persistence/ranking'

const content = contentManifestSchema.parse(manifestJson)

function withRules(result: Omit<GameResult, 'rules'> & { rules?: GameResult['rules'] }): GameResult {
  return { ...result, rules: result.rules ?? rulesForMode(result.mode) }
}

describe('finish match command', () => {
  it('keeps repeated finalization idempotent and returns the final cue without playing it', () => {
    const storage = memory()
    const result = withRules({
      mode: 'classic', status: 'completed', cityOrder: content.cities.slice(0, 6).map((city) => city.id),
      score: 600, hits: 6, elapsedMs: 4_000, remainingMs: null, speedBonus: 0, history: [true, false, true, null, false, false],
    })
    const request = { result, resultId: 'same-result', date: '2026-07-10T00:00:00.000Z', content, storage }
    const first = finishMatch(request)
    const second = finishMatch(request)

    expect(first.ranking?.entries).toHaveLength(1)
    expect(second.ranking?.entries).toHaveLength(1)
    expect(second.travelStamp?.newCityIds).toEqual([])
    expect(first.replayProfile?.matchesPlayed).toBe(1)
    expect(second.replayProfile?.matchesPlayed).toBe(1)
    expect(first.newlyUnlockedSecrets.map((item) => item.id)).toContain('perfect-secret')
    expect(second.newlyUnlockedSecrets).toEqual([])
    expect(second.secretsProgress?.processedResultIds).toEqual(['same-result'])
    expect(first.resultCue).toBe('finalVictory')
    expect(second.resultCue).toBe('finalVictory')
  })

  it.each([
    ['timeout', 0, 'suspenseDefeat'],
    ['completed', 6, 'finalVictory'],
    ['completed', 5, 'finalVictory'],
    ['completed', 2, 'finalDefeat'],
  ] as const)('selects the result cue for %s', (status, hits, cue) => {
    const result = fixtureResult(status, hits)
    const output = finishMatch({ result, resultId: `${status}-${hits}`, date: '', content, storage: memory() })
    expect(output.resultCue).toBe(cue)
  })

  it('records Challenge under its own ranking key and selects the perfect-result cue', () => {
    const storage = memory()
    const result = withRules({
      mode: 'challenge', status: 'completed', cityOrder: content.cities.slice(0, 6).map((city) => city.id),
      score: 1_045, hits: 6, elapsedMs: 1_500, remainingMs: 88_500, speedBonus: 445, history: [true, true, true, true, true, true],
    })

    const output = finishMatch({ result, resultId: 'challenge-result', date: '2026-07-12', content, storage })

    expect(output.ranking?.entries[0]).toMatchObject({ id: 'challenge-result', mode: 'challenge', score: 1_045, bonus: 445 })
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
    expect(JSON.parse(storage.getItem('minasguess_ranking_challenge_6r') ?? '[]')[0].mode).toBe('challenge')
    expect(output.resultCue).toBe('finalVictory')
  })

  it('suppresses preview/test effects completely when requested', () => {
    const storage = memory()
    const result = withRules({ mode: 'classic', status: 'completed', cityOrder: content.cities.slice(0, 6).map((city) => city.id), score: 100, hits: 1, elapsedMs: 0, remainingMs: null, speedBonus: 0, history: [true] })
    const output = finishMatch({ result, resultId: 'preview', date: '', content, storage, suppressEffects: true })

    expect(output).toEqual({
      ranking: null,
      travelStamp: null,
      travelProgress: null,
      achievements: null,
      newlyUnlockedAchievements: [],
      secretsProgress: null,
      newlyUnlockedSecrets: [],
      replayProfile: null,
      resultCue: null,
    })
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
    expect(storage.getItem('minasguess_travel_progress_v1')).toBeNull()
  })

  it('competition keeps collection effects but skips ranking and solo replay learning', () => {
    const storage = memory()
    const result = withRules({
      mode: 'classic',
      status: 'completed',
      cityOrder: content.cities.slice(0, 6).map((city) => city.id),
      score: 400,
      hits: 4,
      elapsedMs: 5_000,
      remainingMs: null,
      speedBonus: 0,
      history: [true, true, true, true, false, false],
    })
    const output = finishMatch({
      result,
      resultId: 'competition-leg',
      date: '2026-08-04',
      content,
      storage,
      skipRanking: true,
      skipReplayProfile: true,
    })

    expect(output.ranking).toBeNull()
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
    expect(output.travelStamp).not.toBeNull()
    expect(output.travelProgress).not.toBeNull()
    expect(output.achievements).not.toBeNull()
    expect(storage.getItem('minasguess_travel_progress_v1')).not.toBeNull()
    expect(output.replayProfile).toBeNull()
    expect(storage.getItem('minasguess_replay_profile_v2')).toBeNull()
  })

  it('records Personalizado in a ranking isolated by its rule combination', () => {
    const storage = memory()
    const rules = { ...rulesForMode('classic'), cityCount: 3 }
    const result = withRules({
      mode: 'classic',
      rules,
      status: 'completed',
      cityOrder: content.cities.slice(0, 3).map((city) => city.id),
      score: 200,
      hits: 2,
      elapsedMs: 3_000,
      remainingMs: null,
      speedBonus: 0,
      history: [true, true, false],
    })
    const rankingStorageKey = customRankingStorageKey(result.mode, result.rules)

    const output = finishMatch({
      result,
      resultId: 'custom-solo',
      date: '2026-08-08',
      content,
      storage,
      rankingStorageKey,
    })

    expect(output.ranking).toMatchObject({ position: 1 })
    expect(storage.getItem(rankingStorageKey)).not.toBeNull()
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
  })

  it('unlocks first-trip and perfect-run achievements once per result id', () => {
    const storage = memory()
    const result = withRules({
      mode: 'classic',
      status: 'completed',
      cityOrder: content.cities.slice(0, 6).map((city) => city.id),
      score: 600,
      hits: 6,
      elapsedMs: 4_000,
      remainingMs: null,
      speedBonus: 0,
      history: [true, true, true, true, true, true],
    })
    const request = { result, resultId: 'perfect-1', date: '2026-08-02', content, storage }
    const first = finishMatch(request)
    const second = finishMatch(request)

    expect(first.newlyUnlockedAchievements.map((item) => item.id)).toEqual([
      'first-trip',
      'three-hits',
      'perfect-run',
    ])
    expect(second.newlyUnlockedAchievements).toEqual([])
    expect(first.achievements?.unlockedIds).toContain('perfect-run')
  })
})

function memory(): StorageLike { const values = new Map<string, string>(); return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) } } }

function fixtureResult(status: GameResult['status'], hits: number): GameResult {
  return withRules({ mode: 'classic', status, cityOrder: content.cities.slice(0, 6).map((city) => city.id), score: 100, hits, elapsedMs: 0, remainingMs: null, speedBonus: 0, history: [] })
}
