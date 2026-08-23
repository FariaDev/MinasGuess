import { describe, expect, it } from 'vitest'
import { pickFeedbackCopy } from './quiz-feedback-copy'

describe('pickFeedbackCopy', () => {
  it('keeps stable titles for the same round seed without a generic body on a hit', () => {
    const first = pickFeedbackCopy({
      outcome: 'correct',
      cityId: 'varginha',
      roundIndex: 2,
    })
    const again = pickFeedbackCopy({
      outcome: 'correct',
      cityId: 'varginha',
      roundIndex: 2,
    })
    expect(first).toEqual(again)
    expect(first.body).toBeNull()
  })

  it('keeps wrong copy as a title only and timeout as the one factual body', () => {
    const wrong = pickFeedbackCopy({
      outcome: 'wrong',
      cityId: 'itajuba',
      roundIndex: 0,
    })
    const timeout = pickFeedbackCopy({
      outcome: 'timeout',
      cityId: 'itajuba',
      roundIndex: 1,
    })
    expect(wrong.body).toBeNull()
    expect(wrong.title).not.toMatch(/Itajubá/)
    expect(timeout.body).toBe('O tempo fechou antes da resposta.')
    expect(timeout.body).not.toMatch(/Itajubá/)
    expect(timeout.title).not.toMatch(/Itajubá/)
  })

  it('can pick different titles across different seeds', () => {
    const titles = new Set(
      Array.from({ length: 12 }, (_, roundIndex) => pickFeedbackCopy({
        outcome: 'correct',
        cityId: `city-${roundIndex}`,
        roundIndex,
      }).title),
    )
    expect(titles.size).toBeGreaterThan(1)
  })
})
