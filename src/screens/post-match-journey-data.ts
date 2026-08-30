import { currentClueMedia, type ClueMedia } from '../content/asset-loader'
import type { ContentManifest } from '../content/schema'
import type { GameMode, GameResult, RoundOutcome } from '../game-core/types'
import type { RankingProjection } from '../persistence/ranking'
import { selectResultTitle } from './result-title'

export type JourneyOutcome = 'correct' | 'wrong' | 'timeout'

export type JourneyRoundPhoto = Readonly<{
  cityId: string
  cityName: string
  outcome: JourneyOutcome
  media: ClueMedia
}>

type JourneyPostBase = Readonly<{
  id: string
  order: number
  title: string
}>

export type ScorePost = JourneyPostBase & Readonly<{
  kind: 'score'
  score: number
  speedBonus: number
  status: GameResult['status']
  statusLabel: string
  photos: readonly JourneyRoundPhoto[]
}>

export type HitsPost = JourneyPostBase & Readonly<{
  kind: 'hits'
  hits: number
  total: number
  outcomes: readonly JourneyOutcome[]
  featuredPhoto: JourneyRoundPhoto | null
}>

export type RankingPost = JourneyPostBase & Readonly<{
  kind: 'ranking'
  mode: GameMode
  score: number
  position: number | null
  rankingRows: readonly JourneyRankingRow[]
}>

export type JourneyRankingRow = Readonly<{
  position: number
  score: number
  isCurrent: boolean
}>

export type SummaryPost = JourneyPostBase & Readonly<{
  kind: 'summary'
  mode: GameMode
  hits: number
  total: number
  elapsedMs: number
  remainingMs: number | null
  speedBonus: number
  status: GameResult['status']
  performanceTitle: string
  perfect: boolean
}>

export type MissedCity = Readonly<{
  id: string
  name: string
  curiosity: string
  outcome: Exclude<JourneyOutcome, 'correct'>
  media: ClueMedia
}>

export type MissedCitiesPost = JourneyPostBase & Readonly<{
  kind: 'missed-cities'
  perfect: boolean
  missedCities: readonly MissedCity[]
}>

export type JourneyPost = ScorePost | HitsPost | RankingPost | SummaryPost | MissedCitiesPost

export type JourneyModel = Readonly<{
  posts: readonly [ScorePost, HitsPost, RankingPost, SummaryPost, MissedCitiesPost]
  missedCities: readonly MissedCity[]
}>

export type BuildJourneyRequest = Readonly<{
  result: GameResult
  ranking: RankingProjection | null
  content: ContentManifest
  currentAttemptId?: string | null
}>

const MISSING_MEDIA: ClueMedia = {
  assetId: 'result-journey-missing-city',
  alt: 'Imagem da cidade indisponível',
  fallback: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360"%3E%3Crect width="640" height="360" fill="%23d8cfbd"/%3E%3Cpath d="M0 280 170 170l90 65 105-112 275 157v80H0z" fill="%237f9b79"/%3E%3Ccircle cx="490" cy="100" r="42" fill="%23e2aa22"/%3E%3C/svg%3E',
  width: 640,
  height: 360,
  dominantColor: '#d8cfbd',
  sources: [],
}

export function buildPostMatchJourney({ result, ranking, content, currentAttemptId = null }: BuildJourneyRequest): JourneyModel {
  const total = result.cityOrder.length
  const outcomes = result.cityOrder.map((_, index) => outcomeFor(result.history[index]))
  const roundPhotos = result.cityOrder.map((cityId, index) => roundPhotoFor(content, cityId, outcomes[index] ?? 'timeout'))
  const featuredPhoto = roundPhotos.find((photo) => photo.outcome === 'correct') ?? roundPhotos[0] ?? null
  const missedCities = roundPhotos.flatMap((photo) => {
    if (photo.outcome === 'correct') return []
    const city = content.cities.find((candidate) => candidate.id === photo.cityId)
    return [{
      id: photo.cityId,
      name: photo.cityName,
      curiosity: city?.curiosity ?? 'O manifesto não trouxe os detalhes desta parada.',
      outcome: photo.outcome,
      media: photo.media,
    }]
  })
  const performanceTitle = selectResultTitle(result)
  const rankingRows = buildRankingRows(ranking, currentAttemptId)

  const scorePost: ScorePost = {
    id: 'score',
    order: 1,
    kind: 'score',
    title: 'Pontuação da partida',
    score: result.score,
    speedBonus: result.speedBonus,
    status: result.status,
    statusLabel: result.status === 'timeout' ? 'Tempo esgotado' : 'Partida concluída',
    photos: roundPhotos,
  }
  const hitsPost: HitsPost = {
    id: 'hits',
    order: 2,
    kind: 'hits',
    title: 'Acertos no caminho',
    hits: result.hits,
    total,
    outcomes,
    featuredPhoto,
  }
  const rankingPost: RankingPost = {
    id: 'ranking',
    order: 3,
    kind: 'ranking',
    title: 'Rank local',
    mode: result.mode,
    score: result.score,
    position: ranking?.position ?? null,
    rankingRows,
  }
  const summaryPost: SummaryPost = {
    id: 'summary',
    order: 4,
    kind: 'summary',
    title: 'Resumo da partida',
    mode: result.mode,
    hits: result.hits,
    total,
    elapsedMs: result.elapsedMs,
    remainingMs: result.remainingMs,
    speedBonus: result.speedBonus,
    status: result.status,
    performanceTitle: performanceTitle.label,
    perfect: performanceTitle.perfect,
  }
  const missedCitiesPost: MissedCitiesPost = {
    id: 'missed-cities',
    order: 5,
    kind: 'missed-cities',
    title: missedCities.length === 0 ? 'Rota perfeita' : 'Cidades que escaparam',
    perfect: missedCities.length === 0,
    missedCities,
  }

  const posts: JourneyModel['posts'] = [scorePost, hitsPost, rankingPost, summaryPost, missedCitiesPost]
  return {
    posts,
    missedCities,
  }
}

function buildRankingRows(ranking: RankingProjection | null, currentAttemptId: string | null): readonly JourneyRankingRow[] {
  if (!ranking) return []
  const entries = ranking.entries
  const displayEntries = ranking.displayEntries.length > 0 ? ranking.displayEntries : entries.slice(0, 5)
  return displayEntries.flatMap((entry) => {
    const entryIndex = entries.findIndex((candidate) => candidate.id === entry.id)
    const position = entryIndex >= 0
      ? entryIndex + 1
      : entry.id === currentAttemptId
        ? ranking.position
        : null
    if (position === null) return []
    return [{ position, score: entry.score, isCurrent: entry.id === currentAttemptId }]
  })
}

function outcomeFor(outcome: RoundOutcome | undefined): JourneyOutcome {
  if (outcome === true) return 'correct'
  if (outcome === false) return 'wrong'
  return 'timeout'
}

function roundPhotoFor(content: ContentManifest, cityId: string, outcome: JourneyOutcome): JourneyRoundPhoto {
  const city = content.cities.find((candidate) => candidate.id === cityId)
  return {
    cityId,
    cityName: city?.name ?? 'Cidade não encontrada',
    outcome,
    media: mediaFor(content, cityId, city?.name ?? 'Cidade não encontrada'),
  }
}

function mediaFor(content: ContentManifest, cityId: string, cityName: string): ClueMedia {
  try {
    return currentClueMedia(content, cityId, 0)
  } catch {
    return {
      ...MISSING_MEDIA,
      assetId: `missing-media-${cityId}`,
      alt: `Imagem de ${cityName} indisponível`,
    }
  }
}
