import type { ContentManifest } from '../../content/schema'
import type { GameResult } from '../../game-core/types'
import {
  createAchievementRepository,
  type AchievementApplyResult,
} from '../../persistence/achievements'
import type { RankingAttempt } from '../../persistence/ranking'
import { createRankingRepository } from '../../persistence/ranking'
import { createTravelStampRepository } from '../../persistence/travel-stamp'
import { createReplayProfileRepository } from '../../persistence/replay-profile'
import { createSecretsRepository } from '../../persistence/secrets'
import type { StorageLike } from '../../persistence/storage'
import { isVictoryResult } from '../../game-core/rules'

export type FinishMatchRequest = Readonly<{
  result: GameResult
  resultId: string
  date: string
  content: ContentManifest
  storage?: StorageLike | null
  travel?: ReturnType<typeof createTravelStampRepository>
  achievements?: ReturnType<typeof createAchievementRepository>
  replayProfile?: ReturnType<typeof createReplayProfileRepository>
  secrets?: ReturnType<typeof createSecretsRepository>
  fetimonCount?: number
  /** Preview/deep-link: skip all persistence and the result cue. */
  suppressEffects?: boolean
  /** Competition: keep collection side effects, skip local ranking only. */
  skipRanking?: boolean
  /** Shared-device competition must not read or update the solo learning profile. */
  skipReplayProfile?: boolean
  /** Personalizado solo: isolates attempts with the same rule combination. */
  rankingStorageKey?: string
}>

export function finishMatch(request: FinishMatchRequest) {
  if (request.suppressEffects) {
    return {
      ranking: null,
      travelStamp: null,
      travelProgress: null,
      achievements: null,
      newlyUnlockedAchievements: [],
      secretsProgress: null,
      newlyUnlockedSecrets: [],
      replayProfile: null,
      resultCue: null,
    }
  }
  const attempt = attemptFor(request)
  const ranking = request.skipRanking
    ? null
    : createRankingRepository(request.storage).record(attempt, request.rankingStorageKey)
  const cityNames = Object.fromEntries(request.content.cities.map((city) => [city.id, city.name]))
  const travelRepository = request.travel ?? createTravelStampRepository(request.storage, request.content.cities.length)
  const travelStamp = travelRepository.apply(attempt, cityNames)
  const travelProgress = travelRepository.read()
  const achievementRepository = request.achievements ?? createAchievementRepository(request.storage)
  const achievementResult: AchievementApplyResult = achievementRepository.apply(attempt, {
    partidasJogadas: travelProgress.partidasJogadas,
  })
  const secretsResult = (request.secrets ?? createSecretsRepository(request.storage)).applyMatch(attempt, {
    discoveredCount: Object.keys(travelProgress.discoveredCities).length,
    fetimonCount: request.fetimonCount ?? 0,
  })
  const replayProfile = request.skipReplayProfile
    ? null
    : (request.replayProfile
        ?? createReplayProfileRepository(request.storage, request.content.cities.map((city) => city.id)))
      .apply(request.resultId, request.result)
  return {
    ranking,
    travelStamp,
    travelProgress,
    achievements: achievementResult.progress,
    newlyUnlockedAchievements: achievementResult.newlyUnlocked,
    secretsProgress: secretsResult.progress,
    newlyUnlockedSecrets: secretsResult.newlyUnlocked,
    replayProfile,
    resultCue: resultCue(request.result),
  }
}

export function resultCue(result: GameResult): 'suspenseDefeat' | 'finalVictory' | 'finalDefeat' {
  if (result.status === 'timeout') return 'suspenseDefeat'
  return isVictoryResult(result) ? 'finalVictory' : 'finalDefeat'
}

function attemptFor(request: FinishMatchRequest): RankingAttempt {
  const result = request.result
  return {
    id: request.resultId,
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
    date: request.date,
  }
}
