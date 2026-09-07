import type { GameMode } from '../game-core'

export type ModeStat = Readonly<{ value: string; label: string }>

export type ModeCopy = Readonly<{
  id: GameMode
  label: string
  eyebrow: string
  headline: string
  shortFacts: readonly string[]
  cardTitle: string
  cardSummary: string
  playLabel: string
}>

export type ModeSelectionChoice = GameMode | 'competition' | 'custom'

export type ModeCardTier = 'featured' | 'secondary'

export type SelectionCardCopy = Readonly<{
  id: ModeSelectionChoice
  label: string
  eyebrow: string
  cardTitle: string
  cardSummary: string
  shortFacts: readonly string[]
  playLabel: string
  tier: ModeCardTier
  disabled?: boolean
}>

export const MODE_COPY: Readonly<Record<GameMode, ModeCopy>> = {
  classic: {
    id: 'classic',
    label: 'Clássico',
    eyebrow: 'Clássico · 6 cidades',
    headline: 'Olhe com calma.',
    shortFacts: ['6 paradas', '30 s por parada', '2 fotos · até 2 dicas'],
    cardTitle: 'Com fotos e dicas',
    cardSummary: 'Seis paradas, 30 segundos por parada, duas fotos e até duas dicas.',
    playLabel: 'Jogar Clássico',
  },
  challenge: {
    id: 'challenge',
    label: 'Desafio',
    eyebrow: 'Desafio · 6 cidades',
    headline: 'Confie no primeiro olhar.',
    shortFacts: ['6 paradas', '15 s por parada', '90 s no total · sem dicas'],
    cardTitle: 'Uma foto, sem dicas',
    cardSummary: 'Seis paradas, uma foto e 15 segundos por resposta; o limite total é de 90 segundos.',
    playLabel: 'Jogar Desafio',
  },
} as const

export const MODE_COPY_LIST: readonly ModeCopy[] = [MODE_COPY.classic, MODE_COPY.challenge]

export const COMPETITION_CARD: SelectionCardCopy = {
  id: 'competition',
  label: 'Competição',
  eyebrow: 'Modo Competição',
  cardTitle: 'Um contra o outro',
  cardSummary: 'Vocês se revezam no mesmo aparelho. No fim, o placar decide.',
  shortFacts: ['1 vs 1', 'partida ou até melhor de 7', 'clássico ou desafio'],
  playLabel: 'Montar disputa',
  tier: 'secondary',
}

export const CUSTOM_CARD: SelectionCardCopy = {
  id: 'custom',
  label: 'Personalizado',
  eyebrow: 'Modo Personalizado',
  cardTitle: 'Você monta as regras',
  cardSummary: 'Solo ou 1 vs 1: escolha uma rota, paradas, tempo, dicas e fotos.',
  shortFacts: ['solo ou 1v1', 'rotas e paradas', 'até melhor de 7'],
  playLabel: 'Montar rota',
  tier: 'secondary',
}

export const MODE_FEATURED_CARDS: readonly SelectionCardCopy[] = [
  {
    id: 'classic',
    label: MODE_COPY.classic.label,
    eyebrow: `Modo ${MODE_COPY.classic.label}`,
    cardTitle: MODE_COPY.classic.cardTitle,
    cardSummary: MODE_COPY.classic.cardSummary,
    shortFacts: MODE_COPY.classic.shortFacts,
    playLabel: MODE_COPY.classic.playLabel,
    tier: 'featured',
  },
  {
    id: 'challenge',
    label: MODE_COPY.challenge.label,
    eyebrow: `Modo ${MODE_COPY.challenge.label}`,
    cardTitle: MODE_COPY.challenge.cardTitle,
    cardSummary: MODE_COPY.challenge.cardSummary,
    shortFacts: MODE_COPY.challenge.shortFacts,
    playLabel: MODE_COPY.challenge.playLabel,
    tier: 'featured',
  },
]

export const MODE_SECONDARY_CARDS: readonly SelectionCardCopy[] = [
  COMPETITION_CARD,
  CUSTOM_CARD,
]

/** Featured Clássico/Desafio first, then Competição/Personalizado. */
export const MODE_SELECTION_CARDS: readonly SelectionCardCopy[] = [
  ...MODE_FEATURED_CARDS,
  ...MODE_SECONDARY_CARDS,
]

export function modeCopy(mode: GameMode): ModeCopy {
  return MODE_COPY[mode]
}
