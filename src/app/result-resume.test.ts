import { describe, expect, it } from 'vitest'
import { rulesForMode } from '../game-core/rules'
import manifestJson from '../content/generated/content-manifest.json'
import type { ContentManifest } from '../content/schema'

const appContent = manifestJson as ContentManifest
import { readResumableResult } from './result-resume'

const cityOrder = appContent.cities.slice(0, 6).map((city) => city.id)
const result = {
  mode: 'classic' as const,
  rules: rulesForMode('classic'),
  status: 'completed' as const,
  cityOrder,
  score: 500,
  hits: 5,
  elapsedMs: 12_000,
  remainingMs: null,
  speedBonus: 0,
  history: [true, true, false, true, true, true] as const,
}

describe('result resume history', () => {
  it('restores a valid result and preserves its id', () => {
    const resumed = readResumableResult('?screen=result', {
      minasguessResult: { version: 1, result, resultId: 'attempt-42' },
    }, appContent)

    expect(resumed).toEqual({
      state: { phase: 'result-completed', result },
      resultId: 'attempt-42',
    })
  })

  it('rejects snapshots with altered result data', () => {
    expect(readResumableResult('?screen=result', {
      minasguessResult: {
        version: 1,
        result: { ...result, hits: 6 },
        resultId: 'attempt-42',
      },
    }, appContent)).toBeNull()

    expect(readResumableResult('?screen=result', {
      minasguessResult: {
        version: 1,
        result: { ...result, cityOrder: [...cityOrder.slice(0, 5), 'cidade-inexistente'] },
      },
    }, appContent)).toBeNull()

    expect(readResumableResult('?screen=result', {
      minasguessResult: {
        version: 1,
        result: { ...result, history: result.history.slice(0, 5), hits: 4 },
      },
    }, appContent)).toBeNull()
  })

  it('never exposes a result outside the result route', () => {
    expect(readResumableResult('?screen=home', {
      minasguessResult: { version: 1, result, resultId: 'attempt-42' },
    }, appContent)).toBeNull()
  })

  it('preserves a valid thematic pool for replay after a result deep-link', () => {
    const cityPool = appContent.cities.slice(0, 9).map((city) => city.id)
    const resumed = readResumableResult('?screen=result', {
      minasguessResult: { version: 1, result: { ...result, cityPool }, resultId: 'attempt-route' },
    }, appContent)

    expect(resumed?.state.result.cityPool).toEqual(cityPool)
  })
})
