import manifestJson from '../content/generated/content-manifest.json'
import type { ContentManifest } from '../content/schema'
import { buildMatchRules } from './rules'
import { createGameCore } from './api'
import { THEMATIC_ROUTES, currentCity, selectOrderedCityIds } from './index'
import type { GameState } from './types'
import { describe, expect, it } from 'vitest'

// Keep this test focused on gameplay selection; the shared checkout may have
// an editorial schema migration in progress while generated content is stale.
const content = manifestJson as unknown as ContentManifest

describe('thematic routes', () => {
  it('use only current cities and keep enough ordered stops for every custom round count', () => {
    const catalogIds = new Set(content.cities.map((city) => city.id))

    for (const route of THEMATIC_ROUTES) {
      expect(route.cityIds).toHaveLength(9)
      expect(new Set(route.cityIds).size).toBe(route.cityIds.length)
      expect(route.cityIds.every((cityId) => catalogIds.has(cityId))).toBe(true)
    }
  })

  it('restricts a real match to the route pool and preserves its curated order', () => {
    const route = THEMATIC_ROUTES.find((candidate) => candidate.id === 'aguas')!
    const rules = buildMatchRules({
      roundDurationMs: 20_000,
      cityCount: 3,
      maxHints: 1,
      maxImages: 2,
      totalClock: false,
    })
    const core = createGameCore(content, {
      clock: { nowMs: () => 0 },
      rng: { next: () => 0.5 },
    })

    const state = core.startIndependent('classic', rules, route.cityIds)

    expect(state.phase).toBe('active-round')
    if (state.phase !== 'active-round') throw new Error('Expected an active themed match')
    expect(state.cityPool).toEqual(route.cityIds)
    expect(state.cityOrder).toEqual(route.cityIds.slice(0, 3))

    // Competition legs use the independent planner and must receive the same
    // route restriction without consulting the solo replay profile.
    const independent = createGameCore(content, {
      clock: { nowMs: () => 0 },
      rng: { next: () => 0.5 },
      replayHistory: () => { throw new Error('duel route must not read solo history') },
    }).startIndependent('classic', rules, route.cityIds)
    expect(independent.phase).toBe('active-round')
    if (independent.phase !== 'active-round') throw new Error('Expected an independent themed match')
    expect(independent.cityOrder).toEqual(route.cityIds.slice(0, 3))

    let current: GameState = state
    for (let index = 0; index < 3; index += 1) {
      if (current.phase !== 'active-round') throw new Error('Expected an active themed round')
      const city = currentCity(current, content)
      current = core.dispatch({ type: 'answer', optionIndex: city.correctOptionIndex, atMs: current.nowMs })
      if (current.phase !== 'answered-feedback') throw new Error('Expected themed feedback')
      current = core.dispatch({ type: index === 2 ? 'finish' : 'continue', atMs: current.continueAvailableAtMs })
    }
    expect(current.phase).toBe('result-completed')
    if (current.phase !== 'result-completed') throw new Error('Expected a themed result')
    expect(current.result.cityPool).toEqual(route.cityIds)
    const replayed = core.replay()
    expect(replayed.phase).toBe('active-round')
    if (replayed.phase !== 'active-round') throw new Error('Expected a themed replay')
    expect(replayed.cityOrder).toEqual(route.cityIds.slice(0, 3))
  })

  it('rejects a route pool with an unknown or repeated city', () => {
    expect(() => selectOrderedCityIds(content, ['pocos-de-caldas', 'missing-city'], 1)).toThrow()
    expect(() => selectOrderedCityIds(content, ['pocos-de-caldas', 'pocos-de-caldas'], 1)).toThrow()
  })
})
