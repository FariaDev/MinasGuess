export type FeedbackOutcome = 'correct' | 'wrong' | 'timeout'

export type FeedbackCopy = Readonly<{
  title: string
  body: string
}>

const TITLES: Readonly<Record<FeedbackOutcome, readonly string[]>> = {
  correct: ['Resposta certa', 'Boa olhada!', 'Acertou em cheio'],
  wrong: ['Não foi dessa vez', 'Quase lá', 'Não era essa'],
  timeout: ['Tempo esgotado', 'Passou o tempo', 'Acabou o tempo'],
}

function stableIndex(seed: string, modulo: number): number {
  if (modulo <= 0) return 0
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = Math.imul(hash, 31) + seed.charCodeAt(index) | 0
  }
  return Math.abs(hash) % modulo
}

export function pickFeedbackCopy(input: Readonly<{
  outcome: FeedbackOutcome
  cityId: string
  roundIndex: number
  cityName: string
  points: number
}>): FeedbackCopy {
  const titles = TITLES[input.outcome]
  const title = titles[stableIndex(`${input.cityId}:${input.roundIndex}:${input.outcome}`, titles.length)]!
  if (input.outcome === 'correct') {
    return {
      title,
      body: `${input.cityName} registrada por ${Math.max(0, input.points)} pontos.`,
    }
  }
  if (input.outcome === 'timeout') {
    return {
      title,
      body: `A cidade era ${input.cityName}.`,
    }
  }
  return {
    title,
    body: `A resposta era ${input.cityName}.`,
  }
}
