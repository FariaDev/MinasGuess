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
    expect(first.body).toBe('75 pontos nesta olhada.')
  })

  it('keeps wrong and timeout bodies from repeating the city name', () => {
    expect(pickFeedbackCopy({
      outcome: 'wrong',
      cityId: 'itajuba',
      roundIndex: 0,
      cityName: 'Itajubá',
      points: 0,
    }).body).toBe('A foto era de outro lugar.')
    expect(pickFeedbackCopy({
      outcome: 'timeout',
      cityId: 'itajuba',
      roundIndex: 1,
      cityName: 'Itajubá',
      points: 0,
    }).body).toBe('O tempo fechou antes da resposta.')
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
