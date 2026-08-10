import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { currentCity } from '../game-core'
import { createGameSession, createReviewResult } from './session'
import { describe, expect, it } from 'vitest'

const content = contentManifestSchema.parse(manifestJson)

describe('application session composition', () => {
  it('connects start, active round, hint, answer, feedback, and finish', () => {
    const session = createGameSession(content, { clock: { nowMs: () => 0 }, rng: { next: () => 0.999 } })
    expect(session.getState().phase).toBe('menu')
    let state = session.start('classic')
    expect(state.phase).toBe('active-round')
    if (state.phase !== 'active-round') throw new Error('Expected active round')
    const city = currentCity(state, content)
    state = session.dispatch({ type: 'hint' })
    expect(state.phase === 'active-round' && state.roundPenalty).toBe(25)
    state = session.dispatch({ type: 'answer', optionIndex: city.correctOptionIndex, atMs: 0 })
    expect(state.phase).toBe('answered-feedback')
    if (state.phase !== 'answered-feedback') throw new Error('Expected feedback')
    state = session.dispatch({ type: 'continue', atMs: state.continueAvailableAtMs })
    expect(state.phase).toBe('active-round')
  })

  it('starts an independent match without reading the solo replay profile', () => {
    const session = createGameSession(content, {
      clock: { nowMs: () => 0 },
      rng: { next: () => 0.5 },
      replayHistory: () => { throw new Error('competition must not read solo history') },
    })
    const state = session.startIndependent('classic')
    expect(state.phase).toBe('active-round')
    if (state.phase !== 'active-round') throw new Error('Expected independent active round')
    expect(state.cityOrder).toHaveLength(6)
  })

  it('creates a real six-round review result and supports replay/home transitions', () => {
    const session = createGameSession(content, { clock: { nowMs: () => 0 }, rng: { next: () => 0.999 } })
    const result = createReviewResult(session, content)
    expect(result.phase).toBe('result-completed')
    if (result.phase !== 'result-completed') throw new Error('Expected completed result')
    expect(result.result.cityOrder).toHaveLength(6)
    expect(result.result.history).toEqual([true, true, true, true, true, true])
    expect(session.replay().phase).toBe('active-round')
    expect(session.home().phase).toBe('menu')
  })

  it('starts Challenge and completes six real rounds with its mode result', () => {
    const session = createGameSession(content, { clock: { nowMs: () => 0 }, rng: { next: () => 0.999 } })
    let state = session.start('challenge')

    for (let index = 0; index < 6; index += 1) {
      if (state.phase !== 'active-round') throw new Error('Expected Challenge active round')
      const city = currentCity(state, content)
      state = session.dispatch({ type: 'answer', optionIndex: city.correctOptionIndex, atMs: state.nowMs })
      if (state.phase !== 'answered-feedback') throw new Error('Expected Challenge feedback')
      state = session.dispatch({ type: index === 5 ? 'finish' : 'continue', atMs: state.continueAvailableAtMs })
    }

    expect(state.phase).toBe('result-completed')
    if (state.phase !== 'result-completed') throw new Error('Expected Challenge result')
    expect(state.result.mode).toBe('challenge')
    expect(state.result.speedBonus).toBe(450)
    expect(session.replay().phase).toBe('active-round')
    expect(session.home().phase).toBe('menu')
  })
})
