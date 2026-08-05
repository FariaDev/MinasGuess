import manifestJson from '../content/generated/content-manifest.json'
import { describe, expect, it } from 'vitest'
import { currentCity, createGameCore, createGameState, reduceGame, selectUniqueCityIds } from './index'
import { buildMatchRules, canApplyFetimonFreeHint, isValidMatchRules } from './rules'
import type { ActiveRoundState, AnsweredFeedbackState, GameMode, GameState } from './types'
import { contentManifestSchema } from '../content/schema'

const content = contentManifestSchema.parse(manifestJson)

describe('deterministic MinasGuess game core', () => {
  it('models menu, selection, active round, feedback, and result states', () => {
    const order = cityOrder()
    let state = createGameState()
    expect(state.phase).toBe('menu')
    state = reduceGame(state, { type: 'open-mode-selection' }, content)
    expect(state.phase).toBe('mode-selection')
    state = reduceGame(state, { type: 'start', mode: 'classic', cityOrder: order, atMs: 0 }, content)
    expect(asActive(state).roundRemainingMs).toBe(30_000)
  })

  it('starts a match directly from the menu without a mode-selection stop', () => {
    const state = reduceGame(createGameState(), { type: 'start', mode: 'challenge', cityOrder: cityOrder(), atMs: 0 }, content)
    expect(asActive(state).mode).toBe('challenge')
  })

  it('selects six unique cities reproducibly from the 30-city source', () => {
    const first = selectUniqueCityIds(content, sequenceRng([0.1, 0.8, 0.3, 0.6, 0.2, 0.9]))
    const second = selectUniqueCityIds(content, sequenceRng([0.1, 0.8, 0.3, 0.6, 0.2, 0.9]))

    expect(first).toEqual(second)
    expect(first).toHaveLength(6)
    expect(new Set(first)).toHaveLength(6)
  })

  it('completes Classic with six correct answers and no speed bonus', () => {
    const state = completeAllCorrect('classic')
    const result = asCompleted(state)

    expect(result.score).toBe(600)
    expect(result.hits).toBe(6)
    expect(result.speedBonus).toBe(0)
    expect(result.history).toEqual([true, true, true, true, true, true])
  })

  it('completes Challenge with the remaining-time speed bonus', () => {
    const state = completeAllCorrect('challenge', 1_000)
    const result = asCompleted(state)

    expect(result.remainingMs).toBe(84_000)
    expect(result.score).toBe(1_020)
    expect(result.speedBonus).toBe(420)
  })

  it.each([
    ['classic', 30_000, null],
    ['challenge', 15_000, 75_000],
  ] as const)('records a per-round timeout in %s and advances after the guard', (mode, duration, remainingMs) => {
    let state = started(mode)
    state = reduceGame(state, { type: 'tick', deltaMs: duration }, content)
    const feedback = asFeedback(state)

    expect(feedback.outcome).toBeNull()
    expect(feedback.history).toEqual([null])
    expect(feedback.totalRemainingMs).toBe(remainingMs)
    state = reduceGame(feedback, { type: 'continue', atMs: feedback.continueAvailableAtMs }, content)
    expect(asActive(state).roundIndex).toBe(1)
  })

  it('ends Challenge immediately on total timeout without a speed bonus', () => {
    let state = started('challenge')
    state = reduceGame(state, { type: 'tick', deltaMs: 90_000 }, content)

    expect(state.phase).toBe('result-timeout')
    expect(asTimeout(state).speedBonus).toBe(0)
    expect(asTimeout(state).score).toBe(0)
  })

  it('allows Challenge total time to expire during intermediate feedback', () => {
    const active = asActive(started('challenge'))
    let state = reduceGame(active, { type: 'answer', optionIndex: currentCity(active, content).correctOptionIndex, atMs: 0 }, content)
    state = reduceGame(asFeedback(state), { type: 'tick', deltaMs: 90_000 }, content)

    expect(asTimeout(state).history).toEqual([true])
    expect(asTimeout(state).elapsedMs).toBe(90_000)
    expect(asTimeout(state).remainingMs).toBe(0)
  })

  it('counts Classic feedback wait in elapsed time without consuming the round clock', () => {
    const active = asActive(started('classic'))
    let state = reduceGame(active, { type: 'answer', optionIndex: currentCity(active, content).correctOptionIndex, atMs: 0 }, content)
    state = reduceGame(asFeedback(state), { type: 'tick', deltaMs: 5_000 }, content)
    const feedback = asFeedback(state)

    expect(feedback.elapsedMs).toBe(5_000)
    expect(feedback.nowMs).toBe(5_000)
    expect(feedback.roundRemainingMs).toBe(30_000)
  })

  it('drains Challenge total continuously during feedback without a second redundant source', () => {
    // App uses one interval across active-round + feedback (no extra deadline tick).
    let state = started('challenge')
    for (let t = 0; t < 5_000; t += 50) {
      state = reduceGame(asActive(state), { type: 'tick', deltaMs: 50 }, content)
    }
    const active = asActive(state)
    expect(active.totalRemainingMs).toBe(85_000)
    state = reduceGame(active, {
      type: 'answer',
      optionIndex: currentCity(active, content).correctOptionIndex,
      atMs: active.nowMs,
    }, content)
    const before = asFeedback(state)
    for (let t = 0; t < 200; t += 50) {
      state = reduceGame(asFeedback(state), { type: 'tick', deltaMs: 50 }, content)
    }
    const after = asFeedback(state)
    expect(after.totalRemainingMs).toBe(84_800)
    expect(after.elapsedMs).toBe(before.elapsedMs + 200)
  })

  it('applies wrong answers and Classic hint penalties while rejecting Challenge hints', () => {
    let wrong = started('classic')
    const wrongCity = currentCity(asActive(wrong), content)
    const incorrect = wrongCity.correctOptionIndex === 1 ? 2 : 1
    wrong = reduceGame(wrong, { type: 'answer', optionIndex: incorrect, atMs: 0 }, content)
    expect(asFeedback(wrong).history).toEqual([false])
    expect(asFeedback(wrong).score).toBe(0)

    let classic = started('classic')
    classic = reduceGame(classic, { type: 'hint' }, content)
    classic = reduceGame(classic, { type: 'hint' }, content)
    const hinted = asActive(classic)
    expect(hinted.roundPenalty).toBe(50)
    classic = reduceGame(hinted, { type: 'answer', optionIndex: currentCity(hinted, content).correctOptionIndex, atMs: 0 }, content)
    expect(asFeedback(classic).score).toBe(50)

    let challenge = started('challenge')
    challenge = reduceGame(challenge, { type: 'hint' }, content)
    expect(asActive(challenge).roundPenalty).toBe(0)
  })

  it('exposes canApplyFetimonFreeHint as the single free-hint eligibility gate', () => {
    expect(canApplyFetimonFreeHint({
      maxHints: 2,
      phase: 'active-round',
      fetimonFreeHintUsed: false,
      hintIndex: 0,
      hintsLength: 2,
    })).toBe(true)
    expect(canApplyFetimonFreeHint({
      maxHints: 0,
      phase: 'active-round',
      fetimonFreeHintUsed: false,
      hintIndex: 0,
      hintsLength: 2,
    })).toBe(false)
    expect(canApplyFetimonFreeHint({
      maxHints: 2,
      phase: 'active-round',
      fetimonFreeHintUsed: true,
      hintIndex: 0,
      hintsLength: 2,
    })).toBe(false)
    expect(canApplyFetimonFreeHint({
      maxHints: 2,
      phase: 'active-round',
      fetimonFreeHintUsed: false,
      hintIndex: 2,
      hintsLength: 2,
    })).toBe(false)
  })

  it('honors custom MatchRules for city count, timers, hints, and images', () => {
    const customRules = buildMatchRules({
      roundDurationMs: 20_000,
      cityCount: 3,
      maxHints: 1,
      maxImages: 1,
      totalClock: true,
    })
    const order = content.cities.slice(0, 3).map((city) => city.id)
    let state = reduceGame(createGameState(), {
      type: 'start',
      mode: 'classic',
      cityOrder: order,
      rules: customRules,
      atMs: 0,
    }, content)
    const active = asActive(state)
    expect(active.rules.cityCount).toBe(3)
    expect(active.roundRemainingMs).toBe(20_000)
    expect(active.totalRemainingMs).toBe(60_000)
    expect(active.cityOrder).toHaveLength(3)

    state = reduceGame(state, { type: 'hint' }, content)
    expect(asActive(state).hintIndex).toBe(1)
    state = reduceGame(state, { type: 'hint' }, content)
    expect(asActive(state).hintIndex).toBe(1)

    state = reduceGame(state, { type: 'navigate-image', direction: 1, atMs: 100 }, content)
    expect(asActive(state).imageIndex).toBe(0)

    for (let index = 0; index < 3; index += 1) {
      const current = asActive(state)
      state = reduceGame(current, {
        type: 'answer',
        optionIndex: currentCity(current, content).correctOptionIndex,
        atMs: current.nowMs,
      }, content)
      const feedback = asFeedback(state)
      state = reduceGame(feedback, { type: 'continue', atMs: feedback.continueAvailableAtMs }, content)
    }
    expect(asCompleted(state).hits).toBe(3)
    expect(asCompleted(state).rules.cityCount).toBe(3)
  })

  it('applies Fetimon free hint once without penalty and still allows a paid hint after', () => {
    let state = started('classic')
    expect(asActive(state).hintIndex).toBe(0)
    expect(asActive(state).fetimonFreeHintUsed).toBe(false)

    state = reduceGame(state, { type: 'fetimon-free-hint' }, content)
    let active = asActive(state)
    expect(active.hintIndex).toBe(1)
    expect(active.roundPenalty).toBe(0)
    expect(active.fetimonFreeHintUsed).toBe(true)

    state = reduceGame(state, { type: 'fetimon-free-hint' }, content)
    active = asActive(state)
    expect(active.hintIndex).toBe(1)
    expect(active.roundPenalty).toBe(0)
    expect(active.fetimonFreeHintUsed).toBe(true)

    state = reduceGame(state, { type: 'hint' }, content)
    active = asActive(state)
    expect(active.hintIndex).toBe(2)
    expect(active.roundPenalty).toBe(25)
    expect(active.fetimonFreeHintUsed).toBe(true)
  })

  it('ignores Fetimon free hint in Challenge mode', () => {
    let state = started('challenge')
    state = reduceGame(state, { type: 'fetimon-free-hint' }, content)
    const active = asActive(state)
    expect(active.hintIndex).toBe(0)
    expect(active.roundPenalty).toBe(0)
    expect(active.fetimonFreeHintUsed).toBe(false)
  })

  it('no-ops Fetimon free hint when both city hints are already used', () => {
    let state = started('classic')
    state = reduceGame(state, { type: 'hint' }, content)
    state = reduceGame(state, { type: 'hint' }, content)
    const before = asActive(state)
    expect(before.hintIndex).toBe(2)
    expect(before.roundPenalty).toBe(50)

    state = reduceGame(state, { type: 'fetimon-free-hint' }, content)
    const after = asActive(state)
    expect(after.hintIndex).toBe(2)
    expect(after.roundPenalty).toBe(50)
    expect(after.fetimonFreeHintUsed).toBe(false)
  })

  it('resets fetimonFreeHintUsed when continuing to the next round', () => {
    let state = started('classic')
    state = reduceGame(state, { type: 'fetimon-free-hint' }, content)
    expect(asActive(state).fetimonFreeHintUsed).toBe(true)

    const active = asActive(state)
    state = reduceGame(active, { type: 'answer', optionIndex: currentCity(active, content).correctOptionIndex, atMs: 0 }, content)
    const feedback = asFeedback(state)
    state = reduceGame(feedback, { type: 'continue', atMs: feedback.continueAvailableAtMs }, content)

    const next = asActive(state)
    expect(next.roundIndex).toBe(1)
    expect(next.hintIndex).toBe(0)
    expect(next.roundPenalty).toBe(0)
    expect(next.fetimonFreeHintUsed).toBe(false)
  })

  it('enforces 200ms Continue and 120ms image-navigation protections', () => {
    let state = started('classic')
    state = reduceGame(state, { type: 'navigate-image', direction: 1, atMs: 100 }, content)
    expect(asActive(state).imageIndex).toBe(1)
    state = reduceGame(state, { type: 'navigate-image', direction: 1, atMs: 219 }, content)
    expect(asActive(state).imageIndex).toBe(1)
    state = reduceGame(state, { type: 'navigate-image', direction: 1, atMs: 220 }, content)
    expect(asActive(state).imageIndex).toBe(0)

    const active = asActive(state)
    state = reduceGame(active, { type: 'answer', optionIndex: currentCity(active, content).correctOptionIndex, atMs: 220 }, content)
    const feedback = asFeedback(state)
    state = reduceGame(feedback, { type: 'continue', atMs: feedback.continueAvailableAtMs - 1 }, content)
    expect(state.phase).toBe('answered-feedback')
    state = reduceGame(state, { type: 'continue', atMs: feedback.continueAvailableAtMs }, content)
    expect(asActive(state).roundIndex).toBe(1)
  })

  it('prevents a final answered Challenge round from turning into a timeout', () => {
    let state = started('challenge')
    for (let index = 0; index < 5; index += 1) {
      state = reduceGame(asActive(state), { type: 'tick', deltaMs: 14_000 }, content)
      const active = asActive(state)
      state = reduceGame(active, { type: 'answer', optionIndex: currentCity(active, content).correctOptionIndex, atMs: active.nowMs }, content)
      const feedback = asFeedback(state)
      state = reduceGame(feedback, { type: 'continue', atMs: feedback.continueAvailableAtMs }, content)
    }
    state = reduceGame(asActive(state), { type: 'tick', deltaMs: 14_000 }, content)
    const last = asActive(state)
    state = reduceGame(last, { type: 'answer', optionIndex: currentCity(last, content).correctOptionIndex, atMs: last.nowMs }, content)
    const beforeFinalWait = asFeedback(state)
    state = reduceGame(beforeFinalWait, { type: 'tick', deltaMs: 7_000 }, content)
    expect(state.phase).toBe('answered-feedback')
    const feedback = asFeedback(state)
    expect(feedback.totalRemainingMs).toBe(beforeFinalWait.totalRemainingMs)
    expect(feedback.elapsedMs).toBe(beforeFinalWait.elapsedMs + 7_000)
    expect(feedback.roundRemainingMs).toBe(beforeFinalWait.roundRemainingMs)
    state = reduceGame(feedback, { type: 'finish', atMs: feedback.continueAvailableAtMs }, content)
    expect(asCompleted(state).status).toBe('completed')
    expect(asCompleted(state).speedBonus).toBe(30)
  })

  it('replays with a new injected order, returns home, and exposes a small clock/RNG API', () => {
    const completed = completeAllCorrect('classic')
    const replayed = reduceGame(completed, { type: 'replay', cityOrder: [...cityOrder()].reverse(), atMs: 10 }, content)
    expect(asActive(replayed).cityOrder).toEqual([...cityOrder()].reverse())
    expect(reduceGame(replayed, { type: 'home' }, content).phase).toBe('menu')

    const core = createGameCore(content, { clock: { nowMs: () => 10 }, rng: sequenceRng([0, 0.5, 0.2, 0.8]) })
    const first = asActive(core.start('classic'))
    expect(first.cityOrder).toHaveLength(6)
    expect(new Set(first.cityOrder)).toHaveLength(6)
    expect(core.dispatch({ type: 'home' }).phase).toBe('menu')
  })

  it('allows starting a new match from a finished result (competition next leg)', () => {
    const finished = completeAllCorrect('classic')
    expect(finished.phase).toBe('result-completed')
    const next = reduceGame(finished, {
      type: 'start',
      mode: 'challenge',
      cityOrder: cityOrder(),
      atMs: 50_000,
    }, content)
    expect(next.phase).toBe('active-round')
    if (next.phase !== 'active-round') throw new Error('expected active-round')
    expect(next.mode).toBe('challenge')
    expect(next.score).toBe(0)
    expect(next.roundIndex).toBe(0)
  })

  it('opens mode selection from menu, result, and mode-selection; ignores mid-match', () => {
    expect(reduceGame(createGameState(), { type: 'open-mode-selection' }, content).phase).toBe('mode-selection')
    const finished = completeAllCorrect('classic')
    expect(reduceGame(finished, { type: 'open-mode-selection' }, content).phase).toBe('mode-selection')
    const alreadyModes = reduceGame(createGameState(), { type: 'open-mode-selection' }, content)
    expect(reduceGame(alreadyModes, { type: 'open-mode-selection' }, content).phase).toBe('mode-selection')
    const active = started('classic')
    expect(reduceGame(active, { type: 'open-mode-selection' }, content)).toBe(active)
  })

  it('rejects match rules whose total clock disagrees with rounds × duration', () => {
    const valid = buildMatchRules({
      roundDurationMs: 20_000,
      cityCount: 3,
      maxHints: 1,
      maxImages: 2,
      totalClock: true,
    })
    expect(valid.totalDurationMs).toBe(60_000)
    expect(isValidMatchRules(valid)).toBe(true)
    expect(isValidMatchRules({ ...valid, totalDurationMs: 1_000 })).toBe(false)
    expect(isValidMatchRules({ ...valid, totalDurationMs: null })).toBe(true)
  })
})

function started(mode: GameMode): GameState {
  return reduceGame(createGameState(), { type: 'start', mode, cityOrder: cityOrder(), atMs: 0 }, content)
}

function completeAllCorrect(mode: GameMode, tickBeforeAnswerMs = 0): GameState {
  let state = started(mode)
  for (let index = 0; index < 6; index += 1) {
    if (tickBeforeAnswerMs) state = reduceGame(asActive(state), { type: 'tick', deltaMs: tickBeforeAnswerMs }, content)
    const active = asActive(state)
    state = reduceGame(active, { type: 'answer', optionIndex: currentCity(active, content).correctOptionIndex, atMs: active.nowMs }, content)
    const feedback = asFeedback(state)
    state = reduceGame(feedback, { type: 'continue', atMs: feedback.continueAvailableAtMs }, content)
  }
  return state
}

function cityOrder(): readonly string[] {
  return content.cities.slice(0, 6).map((city) => city.id)
}

function sequenceRng(values: readonly number[]) {
  let index = 0
  return { next: () => values[index++ % values.length] ?? 0 }
}

function asActive(state: GameState): ActiveRoundState {
  if (state.phase !== 'active-round') throw new Error(`Expected active-round, got ${state.phase}`)
  return state
}

function asFeedback(state: GameState): AnsweredFeedbackState {
  if (state.phase !== 'answered-feedback') throw new Error(`Expected answered-feedback, got ${state.phase}`)
  return state
}

function asCompleted(state: GameState) {
  if (state.phase !== 'result-completed') throw new Error(`Expected result-completed, got ${state.phase}`)
  return state.result
}

function asTimeout(state: GameState) {
  if (state.phase !== 'result-timeout') throw new Error(`Expected result-timeout, got ${state.phase}`)
  return state.result
}
