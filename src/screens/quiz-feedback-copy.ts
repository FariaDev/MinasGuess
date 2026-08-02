export type FeedbackOutcome = 'correct' | 'wrong' | 'timeout'

export type FeedbackCopy = Readonly<{
  title: string
  body: string
}>

const TITLES: Readonly<Record<FeedbackOutcome, readonly string[]>> = {
  correct: ['Resposta certa', 'Boa olhada!', 'Na mosca da praça'],
  wrong: ['Não foi dessa vez', 'Quase na praça', 'Rota errada'],
  timeout: ['Tempo esgotado', 'O relógio ganhou', 'Acabou o tempo'],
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
  return {
    title,
    body: `A resposta era ${input.cityName}.`,
  }
}
