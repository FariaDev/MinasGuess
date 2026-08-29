export type FeedbackOutcome = 'correct' | 'wrong' | 'timeout'

export type FeedbackCopy = Readonly<{
  title: string
  /** Timeout only. Hits and misses are title-only. */
  body: string | null
}>

const TITLES: Readonly<Record<FeedbackOutcome, string>> = {
  correct: 'Acertou',
  wrong: 'Errou',
  timeout: 'Tempo esgotado',
}

export function pickFeedbackCopy(input: Readonly<{
  outcome: FeedbackOutcome
  cityId: string
  roundIndex: number
}>): FeedbackCopy {
  const title = TITLES[input.outcome]
  if (input.outcome === 'timeout') {
    return {
      title,
      body: 'O tempo fechou antes da resposta.',
    }
  }
  return {
    title,
    body: null,
  }
}
