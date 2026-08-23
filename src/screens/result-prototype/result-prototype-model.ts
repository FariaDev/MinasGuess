import { fetimonById, isFetimonId } from '../../collectibles/catalog'
import { currentClueMedia, type ClueMedia } from '../../content/asset-loader'
import type { ContentManifest } from '../../content/schema'
import type { GameResult } from '../../game-core'
import { rulesForMode } from '../../game-core/rules'
import type { RankingProjection } from '../../persistence/ranking'
import type { TravelStampSummary } from '../../persistence/travel-stamp'
import { passportSealLabel } from '../passport-seal'
import type { ResultMatchAchievement, ResultMatchFetimon, ResultMatchSecret } from '../Result'
import { selectResultMascot } from '../result-mascot'
import { selectResultTitle } from '../result-title'
import { isVictoryResult } from '../result-victory'
import type { ResultState } from '../types'

export const RESULT_VARIANTS = ['folha', 'carimbo', 'rota'] as const
export const RESULT_STATES = ['perfect', 'mixed', 'timeout', 'challenge'] as const

export type ResultPrototypeVariant = (typeof RESULT_VARIANTS)[number]
export type ResultPrototypeState = (typeof RESULT_STATES)[number]

export const RESULT_VARIANT_LABELS: Readonly<Record<ResultPrototypeVariant, string>> = {
  folha: 'Folha',
  carimbo: 'Carimbo',
  rota: 'Rota',
}

export const RESULT_STATE_LABELS: Readonly<Record<ResultPrototypeState, string>> = {
  perfect: 'Rota perfeita',
  mixed: 'Rota mista',
  timeout: 'Tempo esgotado',
  challenge: 'Desafio',
}

export type RouteStop = Readonly<{
  cityId: string
  cityName: string
  index: number
  outcome: true | false | null
  state: 'correct' | 'wrong' | 'timeout'
  stateLabel: 'Acerto' | 'Erro' | 'Sem resposta'
  sealLabel: string
  media: ClueMedia | null
  marks: readonly DiscoveryTicket[]
}>

export type DiscoveryTicket = Readonly<{
  kind: 'fetimon' | 'achievement' | 'secret'
  title: string
  detail: string
  mark: string
  assetSrc?: string
}>

export type PrototypeModel = Readonly<{
  result: GameResult
  modeLabel: string
  performanceLabel: string
  perfect: boolean
  victory: boolean
  tone: 'victory' | 'defeat' | 'timeout'
  scoreNote: string
  mascot: ReturnType<typeof selectResultMascot>
  route: readonly RouteStop[]
  discoveries: readonly DiscoveryTicket[]
  stamp: Readonly<{
    title: string
    city: string
    progress: string
    sealLabel: string
  }>
  ranking: RankingProjection | null
  preview: boolean
}>

export function resultPrototypeHref(
  variant: ResultPrototypeVariant,
  state: ResultPrototypeState,
): string {
  return `?screen=result&prototype=board&variant=${variant}&state=${state}`
}

export function formatSeconds(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  return `${Math.floor(safeSeconds / 60).toString().padStart(2, '0')}:${(safeSeconds % 60).toString().padStart(2, '0')}`
}

export function formatMatchDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(safeSeconds / 60)
  const rest = safeSeconds % 60
  if (minutes === 0) return `${rest} s`
  return `${minutes} min ${rest.toString().padStart(2, '0')} s`
}

export function stateForPreview(state: ResultState, preview: ResultPrototypeState): ResultState {
  const total = state.result.cityOrder.length
  const pattern = (values: readonly (true | false | null)[]) => (
    Array.from({ length: total }, (_, index) => values[index % values.length]!)
  )
  const result: GameResult = preview === 'mixed'
    ? {
      ...state.result,
      mode: 'classic',
      rules: { ...rulesForMode('classic'), cityCount: total },
      status: 'completed',
      hits: Math.ceil(total / 2),
      history: pattern([true, false]),
      score: Math.ceil(total / 2) * 100,
      elapsedMs: 94_000,
      remainingMs: null,
      speedBonus: 0,
    }
    : preview === 'timeout'
      ? {
        ...state.result,
        mode: 'challenge',
        rules: { ...rulesForMode('challenge'), cityCount: total },
        status: 'timeout',
        hits: Math.min(2, total),
        history: pattern([true, false, null]),
        score: Math.min(2, total) * 100,
        elapsedMs: 90_000,
        remainingMs: 0,
        speedBonus: 0,
        roundsSeen: Math.min(3, total),
      }
      : preview === 'challenge'
        ? {
          ...state.result,
          mode: 'challenge',
          rules: { ...rulesForMode('challenge'), cityCount: total },
          status: 'completed',
          hits: Math.max(0, total - 1),
          history: pattern([true, true, false, true, true, true]),
          score: Math.max(0, total - 1) * 100 + 260,
          elapsedMs: 38_000,
          remainingMs: 52_000,
          speedBonus: 260,
        }
        : {
          ...state.result,
          mode: 'classic',
          rules: { ...rulesForMode('classic'), cityCount: total },
          status: 'completed',
          hits: total,
          history: Array.from({ length: total }, () => true),
          score: total * 100,
          elapsedMs: 64_000,
          remainingMs: null,
          speedBonus: 0,
        }
  return { phase: result.status === 'timeout' ? 'result-timeout' : 'result-completed', result }
}

export function buildModel(input: Readonly<{
  content: ContentManifest
  result: GameResult
  travelStamp: TravelStampSummary | null
  ranking: RankingProjection | null
  matchFetimons: readonly ResultMatchFetimon[]
  newlyUnlockedAchievements: readonly ResultMatchAchievement[]
  newlyUnlockedSecrets: readonly ResultMatchSecret[]
  previewState?: ResultPrototypeState
}>): PrototypeModel {
  const { result, content } = input
  const performance = selectResultTitle(result)
  const victory = isVictoryResult(result)
  const tone = result.status === 'timeout' ? 'timeout' : victory ? 'victory' : 'defeat'
  const discoveries = seedDiscoveries(input)
  const route = pinMarksToStops(result.cityOrder.map((cityId, index): RouteStop => {
    const cityName = content.cities.find((city) => city.id === cityId)?.name ?? cityId
    const outcome = result.history[index] ?? null
    return {
      cityId,
      cityName,
      index,
      outcome,
      state: outcome === true ? 'correct' : outcome === false ? 'wrong' : 'timeout',
      stateLabel: outcome === true ? 'Acerto' : outcome === false ? 'Erro' : 'Sem resposta',
      sealLabel: passportSealLabel(cityId, cityName),
      media: clueMedia(content, cityId),
      marks: [],
    }
  }), discoveries)
  const firstCorrect = route.find((stop) => stop.outcome === true)
  const stamp = input.travelStamp
    ? {
      title: input.travelStamp.title,
      city: input.travelStamp.city,
      progress: input.travelStamp.progress,
      sealLabel: firstCorrect ? passportSealLabel(firstCorrect.cityId, firstCorrect.cityName) : 'MG',
    }
    : {
      title: firstCorrect ? 'Carimbo desta rota' : 'Passaporte MG',
      city: firstCorrect?.cityName ?? 'Acerte uma cidade para carimbar',
      progress: input.previewState
        ? 'Prévia visual · progresso não salvo'
        : 'Registrando progresso local…',
      sealLabel: firstCorrect ? passportSealLabel(firstCorrect.cityId, firstCorrect.cityName) : 'MG',
    }

  return {
    result,
    modeLabel: result.mode === 'challenge' ? 'Desafio' : 'Clássico',
    performanceLabel: performance.label,
    perfect: performance.perfect,
    victory,
    tone,
    scoreNote: [
      `${result.hits}/${route.length} · ${formatSeconds(result.elapsedMs / 1_000)}`,
      result.speedBonus > 0 ? `+${result.speedBonus} de bônus` : null,
    ].filter(Boolean).join(' · '),
    mascot: selectResultMascot(result),
    route,
    discoveries,
    stamp,
    ranking: input.ranking ?? (input.previewState ? previewRanking(result) : null),
    preview: input.previewState !== undefined,
  }
}

/** Official board builder — never fabricates preview discoveries or a preview ranking. */
export function buildOfficialModel(input: Readonly<{
  content: ContentManifest
  result: GameResult
  travelStamp: TravelStampSummary | null
  ranking: RankingProjection | null
  matchFetimons: readonly ResultMatchFetimon[]
  newlyUnlockedAchievements: readonly ResultMatchAchievement[]
  newlyUnlockedSecrets: readonly ResultMatchSecret[]
}>): PrototypeModel {
  return buildModel({ ...input, previewState: undefined })
}

export function cueAssetForTone(tone: PrototypeModel['tone']): string {
  if (tone === 'victory') return '/audio/mg_audio_vitoria_final.mp3'
  if (tone === 'timeout') return '/audio/mg_audio_derrota_suspense.mp3'
  return '/audio/mg_audio_derrota_final.mp3'
}

function pinMarksToStops(route: readonly RouteStop[], discoveries: readonly DiscoveryTicket[]): readonly RouteStop[] {
  const correct = route.filter((stop) => stop.outcome === true)
  return route.map((stop) => {
    if (stop.outcome !== true) return stop
    const slot = correct.findIndex((candidate) => candidate.cityId === stop.cityId)
    const mark = discoveries[slot]
    return mark ? { ...stop, marks: [mark] } : stop
  })
}

function clueMedia(content: ContentManifest, cityId: string): ClueMedia | null {
  try {
    return currentClueMedia(content, cityId)
  } catch {
    return null
  }
}

function seedDiscoveries(input: Readonly<{
  result: GameResult
  matchFetimons: readonly ResultMatchFetimon[]
  newlyUnlockedAchievements: readonly ResultMatchAchievement[]
  newlyUnlockedSecrets: readonly ResultMatchSecret[]
  previewState?: ResultPrototypeState
}>): readonly DiscoveryTicket[] {
  const fromMatch = [
    ...input.matchFetimons.flatMap((find): DiscoveryTicket[] => (
      isFetimonId(find.id)
        ? [{
          kind: 'fetimon',
          title: find.name,
          detail: find.isNew ? 'Novo encontro' : 'De novo na estrada',
          mark: 'OK',
          assetSrc: fetimonById(find.id).assetSrc,
        }]
        : []
    )),
    ...input.newlyUnlockedAchievements.map((item): DiscoveryTicket => ({
      kind: 'achievement',
      title: item.title,
      detail: 'Conquista',
      mark: 'OK',
    })),
    ...input.newlyUnlockedSecrets.map((item): DiscoveryTicket => ({
      kind: 'secret',
      title: item.title,
      detail: 'Fala da estrada',
      mark: 'OK',
    })),
  ]
  if (fromMatch.length > 0) return fromMatch
  // A real match with no discoveries gets an empty strip — only preview states fabricate seeds.
  if (input.previewState === undefined) return []
  if (input.previewState === 'timeout') return []
  if (input.previewState === 'challenge') {
    return [{ kind: 'achievement', title: 'Desafio no relógio', detail: 'Conquista', mark: 'OK' }]
  }
  if (input.previewState === 'mixed') {
    return [{
      kind: 'fetimon',
      title: 'Tourelo',
      detail: 'Novo encontro',
      mark: 'OK',
      assetSrc: fetimonById('tourelo').assetSrc,
    }]
  }
  return [
    {
      kind: 'fetimon',
      title: 'Lobino',
      detail: 'Novo encontro',
      mark: 'OK',
      assetSrc: fetimonById('lobino').assetSrc,
    },
    { kind: 'secret', title: 'Primeira fala da estrada', detail: 'Segredo', mark: 'OK' },
  ]
}

function previewRanking(result: GameResult): RankingProjection {
  const current = {
    id: 'preview-current',
    mode: result.mode,
    score: result.score,
    hits: result.hits,
    total: result.cityOrder.length,
    elapsed: result.elapsedMs / 1_000,
    remaining: (result.remainingMs ?? 0) / 1_000,
    bonus: result.speedBonus,
    status: result.status,
    history: result.history,
    cityOrder: result.cityOrder,
    date: '2026-08-23',
  }
  const previous = {
    ...current,
    id: 'preview-prior',
    score: Math.max(0, result.score - 180),
    hits: Math.max(0, result.hits - 1),
  }
  const entries = [current, previous]
  return {
    label: 'Rank local',
    entries,
    position: 1,
    displayEntries: entries,
  }
}

