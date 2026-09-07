import manifestJson from '../content/generated/content-manifest.json'
import { describe, expect, it } from 'vitest'
import { buildRoundPlans, currentCity, createGameCore, createGameState, reduceGame, rulesForMode, selectAdaptiveCityIds, selectUniqueCityIds } from './index'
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

  it('selects six unique cities reproducibly from the 50-city source', () => {
    const first = selectUniqueCityIds(content, sequenceRng([0.1, 0.8, 0.3, 0.6, 0.2, 0.9]))
    const second = selectUniqueCityIds(content, sequenceRng([0.1, 0.8, 0.3, 0.6, 0.2, 0.9]))

    expect(first).toEqual(second)
    expect(first).toHaveLength(6)
    expect(new Set(first)).toHaveLength(6)
  })

  it('builds stable varied round plans with curated distractors and balanced clue starts', () => {
    const order = ['santa-rita-do-sapucai', 'varginha']
    const history = {
      matchesPlayed: 2,
      cities: {
        'santa-rita-do-sapucai': {
          seen: 2,
          correct: 1,
          missed: 1,
          lastMatch: 1,
          imageViewCounts: [2, 0],
          lastInitialImageIndex: 0,
        },
      },
    }
    const first = buildRoundPlans(content, order, rulesForMode('classic'), sequenceRng([0.17, 0.83, 0.41, 0.62]), history)
    const second = buildRoundPlans(content, order, rulesForMode('classic'), sequenceRng([0.17, 0.83, 0.41, 0.62]), history)

    expect(first).toEqual(second)
    expect(first[0]?.initialImageIndex).toBe(1)
    const correctPositions = [0.05, 0.35, 0.65, 0.95].map((value) => {
      const [plan] = buildRoundPlans(content, [order[0]!], rulesForMode('classic'), sequenceRng([value]), history)
      return plan!.options.indexOf(content.cities.find((city) => city.id === order[0])!.name) + 1
    })
    expect(new Set(correctPositions).size).toBeGreaterThanOrEqual(3)
    for (const [index, plan] of first.entries()) {
      const city = content.cities.find((candidate) => candidate.id === order[index])!
      expect(plan.options).toHaveLength(4)
      expect(new Set(plan.options)).toHaveLength(4)
      expect(plan.options).toContain(city.name)
      const allowedNames = city.distractorCityIds.map((id) => content.cities.find((candidate) => candidate.id === id)?.name)
      expect(plan.options.filter((option) => option !== city.name).every((option) => allowedNames.includes(option))).toBe(true)
    }
  })

  it('prioritizes unseen cities, avoids the immediately previous match, and returns to missed cities later', () => {
    const recentIds = content.cities.slice(0, 6).map((city) => city.id)
    const recentHistory = {
      matchesPlayed: 1,
      cities: Object.fromEntries(recentIds.map((id) => [id, {
        seen: 1, correct: 0, missed: 1, lastMatch: 1, imageViewCounts: [1, 0], lastInitialImageIndex: 0,
      }])),
    }
    const next = selectAdaptiveCityIds(content, sequenceRng([0.25]), recentHistory)
    expect(next.every((id) => !recentIds.includes(id))).toBe(true)

    const mastered = Object.fromEntries(content.cities.map((city) => [city.id, {
      seen: 4, correct: 4, missed: 0, lastMatch: 1, imageViewCounts: [2, 2], lastInitialImageIndex: 1,
    }]))
    mastered['santa-rita-do-sapucai'] = {
      seen: 4, correct: 1, missed: 3, lastMatch: 1, imageViewCounts: [2, 2], lastInitialImageIndex: 1,
    }
    const learning = selectAdaptiveCityIds(content, sequenceRng([0.25]), { matchesPlayed: 4, cities: mastered })
    expect(learning).toContain('santa-rita-do-sapucai')

    const oneMissAfterCooldown = {
      matchesPlayed: 3,
      cities: {
        [content.cities[0]!.id]: {
          seen: 1, correct: 0, missed: 1, lastMatch: 1, imageViewCounts: [1, 1], lastInitialImageIndex: 0,
        },
      },
    }
    const unseenFirst = selectAdaptiveCityIds(content, sequenceRng([0]), oneMissAfterCooldown, 3)
    expect(unseenFirst).not.toContain(content.cities[0]!.id)
  })

  it.each([3, 6, 9])('keeps exactly %i unseen cities ahead of missed cities after cooldown', (count) => {
    const unseenIds = content.cities.slice(0, count).map((city) => city.id)
    const seenAndMissed = Object.fromEntries(content.cities.slice(count).map((city) => [city.id, {
      seen: 1,
      correct: 0,
      missed: 1,
      lastMatch: 1,
      imageViewCounts: [1, 1],
      lastInitialImageIndex: 0,
    }]))
    const selected = selectAdaptiveCityIds(
      content,
      sequenceRng([0.42]),
      { matchesPlayed: 3, cities: seenAndMissed },
      count,
    )
    expect(selected).toHaveLength(count)
    expect(new Set(selected)).toEqual(new Set(unseenIds))
  })

  it('freezes shuffled options and initial clue choices in reducer state', () => {
    const order = cityOrder()
    const plans = buildRoundPlans(
      content,
      order,
      rulesForMode('classic'),
      sequenceRng([0.2, 0.8, 0.4, 0.6]),
      { matchesPlayed: 0, cities: {} },
    ).map((plan, index) => ({ ...plan, initialImageIndex: index < 2 ? 1 : 0 }))
    let state = reduceGame(createGameState(), { type: 'start', mode: 'classic', cityOrder: order, roundPlans: plans, atMs: 0 }, content)
    const active = asActive(state)
    expect(active.imageIndex).toBe(1)
    expect(currentCity(active, content).options).toEqual(plans[0]?.options)
    expect(currentCity(active, content).correctOptionIndex).toBe(plans[0]!.options.indexOf(currentCity(active, content).name) + 1)

    state = reduceGame(active, { type: 'answer', optionIndex: currentCity(active, content).correctOptionIndex, atMs: 0 }, content)
    expect(asFeedback(state).outcome).toBe(true)
    const feedback = asFeedback(state)
    state = reduceGame(feedback, { type: 'continue', atMs: feedback.continueAvailableAtMs }, content)
    expect(asActive(state).imageIndex).toBe(1)

    const invalid = reduceGame(createGameState(), {
      type: 'start', mode: 'classic', cityOrder: order, roundPlans: plans.map((plan, index) => index === 0 ? { ...plan, options: ['x', 'x', 'y', 'z'] } : plan), atMs: 0,
    }, content)
    expect(invalid.phase).toBe('menu')

    const firstCity = content.cities.find((city) => city.id === order[0])!
    const outsidePool = content.cities
      .filter((city) => city.id !== firstCity.id && !firstCity.distractorCityIds.includes(city.id))
      .slice(0, 3)
      .map((city) => city.name)
    const nonCurated = reduceGame(createGameState(), {
      type: 'start',
      mode: 'classic',
      cityOrder: order,
      roundPlans: plans.map((plan, index) => index === 0
        ? { ...plan, options: [firstCity.name, ...outsidePool] }
        : plan),
      atMs: 0,
    }, content)
    expect(nonCurated.phase).toBe('menu')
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

  it('rejects an answer that arrives after the round deadline but before the next scheduler tick', () => {
    const active = asActive(started('classic'))
    const late = reduceGame(active, {
      type: 'answer',
      optionIndex: currentCity(active, content).correctOptionIndex,
      atMs: active.roundDeadlineAtMs! + 1,
    }, content)

    expect(asFeedback(late).outcome).toBeNull()
    expect(asFeedback(late).selectedOptionIndex).toBeNull()
    expect(asFeedback(late).roundRemainingMs).toBe(0)
    expect(asFeedback(late).hits).toBe(0)
  })

  it('rejects an answer exactly at the round deadline and accepts one just before it', () => {
    const active = asActive(started('classic'))
    const correctOptionIndex = currentCity(active, content).correctOptionIndex
    const before = reduceGame(active, {
      type: 'answer', optionIndex: correctOptionIndex, atMs: active.roundDeadlineAtMs! - 1,
    }, content)
    expect(asFeedback(before).outcome).toBe(true)

    const exact = reduceGame(active, {
      type: 'answer', optionIndex: correctOptionIndex, atMs: active.roundDeadlineAtMs!,
    }, content)
    expect(asFeedback(exact).outcome).toBeNull()
  })

  it('does not move the absolute deadline when navigating a clue', () => {
    const active = asActive(started('classic'))
    const deadline = active.roundDeadlineAtMs
    const navigated = reduceGame(active, { type: 'navigate-image', direction: 1, atMs: 10_000 }, content)
    expect(asActive(navigated).roundDeadlineAtMs).toBe(deadline)
    expect(asActive(navigated).nowMs).toBe(10_000)
  })

  it('resets the next round deadline while preserving the challenge total deadline', () => {
    const active = asActive(started('challenge'))
    const totalDeadline = active.totalDeadlineAtMs
    const answered = asFeedback(reduceGame(active, {
      type: 'answer', optionIndex: currentCity(active, content).correctOptionIndex, atMs: 1_000,
    }, content))
    const next = asActive(reduceGame(answered, { type: 'continue', atMs: answered.continueAvailableAtMs }, content))

    expect(next.roundDeadlineAtMs).toBe(answered.continueAvailableAtMs + next.rules.roundDurationMs)
    expect(next.totalDeadlineAtMs).toBe(totalDeadline)
  })

  it('ends a challenge when a late answer is beyond the absolute total deadline', () => {
    const active = asActive(started('challenge'))
    const late = reduceGame(active, {
      type: 'answer',
      optionIndex: currentCity(active, content).correctOptionIndex,
      atMs: active.totalDeadlineAtMs! + 1,
    }, content)

    expect(late.phase).toBe('result-timeout')
    expect(asTimeout(late).remainingMs).toBe(0)
    expect(asTimeout(late).elapsedMs).toBe(90_000)
    expect(asTimeout(late).history).toEqual([null])
  })

  it('ends Challenge immediately on total timeout without a speed bonus', () => {
    let state = started('challenge')
    state = reduceGame(state, { type: 'tick', deltaMs: 90_000 }, content)

    expect(state.phase).toBe('result-timeout')
    expect(asTimeout(state).speedBonus).toBe(0)
    expect(asTimeout(state).score).toBe(0)
    expect(asTimeout(state).history).toEqual([null])
    expect(asTimeout(state).roundsSeen).toBe(1)
  })

  it('records the open Challenge round when the total clock expires mid-match', () => {
    const first = asActive(started('challenge'))
    let state = reduceGame(first, { type: 'answer', optionIndex: currentCity(first, content).correctOptionIndex, atMs: 0 }, content)
    state = reduceGame(asFeedback(state), { type: 'continue', atMs: asFeedback(state).continueAvailableAtMs }, content)
    state = reduceGame(asActive(state), { type: 'tick', deltaMs: 90_000 }, content)

    expect(asTimeout(state).history).toEqual([true, null])
    expect(asTimeout(state).roundsSeen).toBe(2)
    expect(asTimeout(state).hits).toBe(1)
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

  it('drains by elapsed delta while keeping tick time on the absolute clock', () => {
    const active = asActive(reduceGame(asActive(started('challenge')), { type: 'tick', deltaMs: 100, atMs: 100 }, content))
    const answered = asFeedback(reduceGame(active, {
      type: 'answer',
      optionIndex: currentCity(active, content).correctOptionIndex,
      atMs: 180,
    }, content))
    const feedback = asFeedback(reduceGame(answered, { type: 'tick', deltaMs: 120, atMs: 220 }, content))

    expect(feedback.elapsedMs).toBe(220)
    expect(feedback.totalRemainingMs).toBe(89_780)
    expect(feedback.nowMs).toBe(220)
    expect(feedback.continueAvailableAtMs).toBe(380)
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

  it('records every clue image actually presented in a round', () => {
    const city = content.cities[0]!
    const rules = buildMatchRules({
      roundDurationMs: 30_000,
      cityCount: 1,
      maxHints: 2,
      maxImages: 2,
      totalClock: false,
    })
    const plan = { options: [...city.options], initialImageIndex: 1 }
    let state = reduceGame(createGameState(), {
      type: 'start', mode: 'classic', cityOrder: [city.id], roundPlans: [plan], rules, atMs: 0,
    }, content)
    expect(asActive(state).viewedImageIndices).toEqual([[1]])

    state = reduceGame(state, { type: 'navigate-image', direction: 1, atMs: 120 }, content)
    expect(asActive(state).viewedImageIndices).toEqual([[1, 0]])
    const active = asActive(state)
    state = reduceGame(active, { type: 'answer', optionIndex: currentCity(active, content).correctOptionIndex, atMs: 120 }, content)
    const feedback = asFeedback(state)
    state = reduceGame(feedback, { type: 'finish', atMs: feedback.continueAvailableAtMs }, content)
    expect(asCompleted(state).viewedImageIndices).toEqual([[1, 0]])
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

  it('plans a deterministic match without starting it and later restores that exact route', () => {
    const core = createGameCore(content, { clock: { nowMs: () => 42 }, rng: sequenceRng([0.12, 0.81, 0.33, 0.64]) })
    const plan = core.plan('classic')

    expect(core.getState().phase).toBe('menu')
    expect(plan.cityOrder).toHaveLength(6)
    expect(plan.roundPlans).toHaveLength(6)

    const startedFromPlan = asActive(core.startPlanned(plan))
    expect(startedFromPlan.cityOrder).toEqual(plan.cityOrder)
    expect(startedFromPlan.roundPlans).toEqual(plan.roundPlans)
    expect(startedFromPlan.nowMs).toBe(42)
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

    const fourImages = buildMatchRules({
      roundDurationMs: 20_000,
      cityCount: 1,
      maxHints: 1,
      maxImages: 4,
      totalClock: false,
    })
    expect(fourImages.maxImages).toBe(4)
    expect(isValidMatchRules(fourImages)).toBe(true)
    expect(isValidMatchRules({ ...fourImages, maxImages: 5 })).toBe(false)

    const firstCity = content.cities[0]!
    const futureContent = {
      ...content,
      cities: content.cities.map((city) => city.id === firstCity.id
        ? { ...city, imageIds: [...city.imageIds, `${city.id}-3`, `${city.id}-4`] }
        : city),
    }
    const [futurePlan] = buildRoundPlans(
      futureContent, [firstCity.id], fourImages, sequenceRng([0.25]), { matchesPlayed: 0, cities: {} },
    )
    const accepted = reduceGame(createGameState(), {
      type: 'start', mode: 'classic', rules: fourImages, cityOrder: [firstCity.id],
      roundPlans: [{ ...futurePlan!, initialImageIndex: 3 }], atMs: 0,
    }, futureContent)
    expect(asActive(accepted).imageIndex).toBe(3)
    const rejected = reduceGame(createGameState(), {
      type: 'start', mode: 'classic', rules: fourImages, cityOrder: [firstCity.id],
      roundPlans: [{ ...futurePlan!, initialImageIndex: 4 }], atMs: 0,
    }, futureContent)
    expect(rejected.phase).toBe('menu')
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
