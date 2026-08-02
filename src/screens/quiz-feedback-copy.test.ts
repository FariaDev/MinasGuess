import { describe, expect, it } from 'vitest'
import { pickFeedbackCopy } from './quiz-feedback-copy'

describe('pickFeedbackCopy', () => {
  it('keeps factual bodies and stable titles for the same round seed', () => {
    const first = pickFeedbackCopy({
      outcome: 'correct',
      cityId: 'varginha',
      roundIndex: 2,
      cityName: 'Varginha',
      points: 75,
    })
    const again = pickFeedbackCopy({
      outcome: 'correct',
      cityId: 'varginha',
      roundIndex: 2,
      cityName: 'Varginha',
      points: 75,
    })
    expect(first).toEqual(again)
    expect(first.body).toBe('Varginha registrada por 75 pontos.')
  })

  it('reveals the city on wrong and timeout outcomes', () => {
    expect(pickFeedbackCopy({
      outcome: 'wrong',
      cityId: 'itajuba',
      roundIndex: 0,
      cityName: 'Itajubá',
      points: 0,
    }).body).toBe('A resposta era Itajubá.')
    expect(pickFeedbackCopy({
      outcome: 'timeout',
      cityId: 'itajuba',
      roundIndex: 1,
      cityName: 'Itajubá',
      points: 0,
    }).body).toBe('A resposta era Itajubá.')
  })

  it('can pick different titles across different seeds', () => {
    const titles = new Set(
      Array.from({ length: 12 }, (_, roundIndex) => pickFeedbackCopy({
        outcome: 'correct',
        cityId: `city-${roundIndex}`,
        roundIndex,
        cityName: 'Cidade',
        points: 100,
      }).title),
    )
    expect(titles.size).toBeGreaterThan(1)
  })
})
