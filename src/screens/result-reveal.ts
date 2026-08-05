import type { GameResult } from '../game-core'
import type { TravelStampSummary } from '../persistence/travel-stamp'
import { passportSealLabel } from './passport-seal'
import { selectResultTitle } from './result-title'

type MatchFetimon = Readonly<{ id: string; name: string; isNew: boolean; freeHint: boolean }>
type MatchUnlock = Readonly<{ id: string; title: string }>

export type ResultRevealStepId =
  | 'title'
  | 'score'
  | 'hits'
  | 'passport'
  | 'fetimons'
  | 'achievements'
  | 'secrets'

export type ResultRevealVisual =
  | 'title'
  | 'score'
  | 'route'
  | 'passport'
  | 'fetimon'
  | 'seals'

export type ResultRevealStep = Readonly<{
  id: ResultRevealStepId
  eyebrow: string
  title: string
  body: string
  visual: ResultRevealVisual
  /** Large value for score / hits cards */
  highlight?: string
  highlightNote?: string
  /** Route marks for hits card */
  routeMarks?: readonly ('correct' | 'wrong' | 'timeout')[]
  /** Unique fetimon assets for fetimon card */
  fetimonIcons?: readonly { id: string; name: string; assetSrc: string }[]
  /** Seal labels (OK) count for achievements/secrets */
  sealCount?: number
  /** Passport seal letters (same as Collection). */
  sealLabel?: string
}>

export type ResultRevealInput = Readonly<{
  result: GameResult
  travelStamp: TravelStampSummary | null
  matchFetimons: readonly MatchFetimon[]
  newlyUnlockedAchievements: readonly MatchUnlock[]
  newlyUnlockedSecrets: readonly MatchUnlock[]
  /** When true, collapse to a single short card (a11y). */
  reduceMotion?: boolean
  /** Resolve fetimon art; optional so pure tests can omit icons. */
  resolveFetimonIcon?: (id: string) => { name: string; assetSrc: string } | null
}>

/**
 * Builds the ordered reveal cards for the post-match sequence.
 * Empty unlocks are omitted; title/score/hits always remain (unless reduceMotion collapses).
 */
export function buildResultRevealSteps(input: ResultRevealInput): readonly ResultRevealStep[] {
  const { result } = input
  const performance = selectResultTitle(result)
  const isTimeout = result.status === 'timeout'
  const isPerfect = performance.perfect
  const headline = isTimeout ? 'Partida encerrada.' : isPerfect ? 'Rota perfeita.' : 'Partida concluída.'

  if (input.reduceMotion) {
    return [{
      id: 'title',
      eyebrow: performance.label,
      title: headline,
      body: isTimeout
        ? 'O tempo esgotou. Veja o resumo completo da partida.'
        : `Você reconheceu ${result.hits} de ${result.cityOrder.length} cidades · ${result.score} pts.`,
      visual: 'title',
    }]
  }

  const steps: ResultRevealStep[] = []

  steps.push({
    id: 'title',
    eyebrow: 'Desempenho',
    title: performance.label,
    body: isTimeout
      ? headline
      : `${headline} ${result.hits} de ${result.cityOrder.length} cidades nesta rota.`,
    visual: 'title',
  })

  const bonusNote = result.speedBonus > 0
    ? `+${result.speedBonus} de bônus de tempo`
    : isTimeout
      ? 'Sem bônus de tempo'
      : 'Pontos desta partida'
  steps.push({
    id: 'score',
    eyebrow: 'Pontuação final',
    title: 'Sua marca',
    body: bonusNote,
    visual: 'score',
    highlight: String(result.score),
    highlightNote: 'pts',
  })

  const routeMarks = result.history.map((outcome) => (
    outcome === true ? 'correct' as const : outcome === false ? 'wrong' as const : 'timeout' as const
  ))
  steps.push({
    id: 'hits',
    eyebrow: 'Acertos',
    title: `${result.hits} de ${result.cityOrder.length}`,
    body: result.hits === result.cityOrder.length
      ? 'Todas as cidades da rota foram reconhecidas.'
      : result.hits === 0
        ? 'Nenhuma cidade reconhecida nesta rota.'
        : 'Marcas da rota — o detalhe de cada cidade fica no resumo.',
    visual: 'route',
    highlight: `${result.hits}/${result.cityOrder.length}`,
    routeMarks,
  })

  steps.push(buildPassportStep(input.travelStamp))

  const fetimonStep = buildFetimonStep(input.matchFetimons, input.resolveFetimonIcon)
  if (fetimonStep) steps.push(fetimonStep)

  if (input.newlyUnlockedAchievements.length > 0) {
    const titles = input.newlyUnlockedAchievements.map((item) => item.title)
    steps.push({
      id: 'achievements',
      eyebrow: 'Conquistas',
      title: titles.length === 1 ? 'Nova conquista' : `${titles.length} conquistas novas`,
      body: titles.join(' · '),
      visual: 'seals',
      sealCount: titles.length,
    })
  }

  if (input.newlyUnlockedSecrets.length > 0) {
    const titles = input.newlyUnlockedSecrets.map((item) => item.title)
    steps.push({
      id: 'secrets',
      eyebrow: 'Segredos',
      title: titles.length === 1 ? 'Novo segredo' : `${titles.length} segredos novos`,
      body: titles.join(' · '),
      visual: 'seals',
      sealCount: titles.length,
    })
  }

  return steps
}

function buildPassportStep(travelStamp: TravelStampSummary | null): ResultRevealStep {
  if (!travelStamp) {
    return {
      id: 'passport',
      eyebrow: 'Passaporte MG',
      title: 'Progresso local',
      body: 'O carimbo desta partida está sendo registrado neste navegador.',
      visual: 'passport',
      sealLabel: 'MG',
    }
  }
  const newCount = travelStamp.newCityIds.length
  const sealLabel = newCount > 0
    ? passportSealLabel(travelStamp.newCityIds[0]!, travelStamp.city)
    : 'MG'
  if (newCount > 0) {
    return {
      id: 'passport',
      eyebrow: travelStamp.title,
      title: newCount === 1 ? 'Novo carimbo' : `${newCount} novos carimbos`,
      body: `${travelStamp.city}. ${travelStamp.progress}`,
      visual: 'passport',
      sealLabel,
    }
  }
  return {
    id: 'passport',
    eyebrow: 'Passaporte MG',
    title: travelStamp.city || 'Rota registrada',
    body: travelStamp.progress,
    visual: 'passport',
    sealLabel: 'MG',
  }
}

function buildFetimonStep(
  finds: readonly MatchFetimon[],
  resolveIcon?: ResultRevealInput['resolveFetimonIcon'],
): ResultRevealStep | null {
  if (finds.length === 0) return null

  const seen = new Set<string>()
  const labels: string[] = []
  const icons: { id: string; name: string; assetSrc: string }[] = []
  for (const find of finds) {
    if (seen.has(find.id)) continue
    seen.add(find.id)
    labels.push(find.isNew ? `${find.name} (novo)` : find.name)
    const resolved = resolveIcon?.(find.id)
    if (resolved) icons.push({ id: find.id, name: resolved.name, assetSrc: resolved.assetSrc })
  }
  const freeHints = finds.filter((find) => find.freeHint).length
  const freeNote = freeHints === 0
    ? null
    : freeHints === 1
      ? '1 dica grátis'
      : `${freeHints} dicas grátis`
  const bodyParts = [labels.join(' · ')]
  if (freeNote) bodyParts.push(freeNote)

  return {
    id: 'fetimons',
    eyebrow: 'FETIN',
    title: finds.length === 1 ? '1 encontro' : `${finds.length} encontros`,
    body: bodyParts.join(' · '),
    visual: 'fetimon',
    fetimonIcons: icons,
  }
}
