import type { RankingAttempt } from './ranking'
import { capProcessedIds, readJson, type StorageLike, writeJson } from './storage'

export const ACHIEVEMENTS_KEY = 'minasguess_achievements_v1'

export type AchievementId =
  | 'first-trip'
  | 'challenge-once'
  | 'three-hits'
  | 'five-matches'
  | 'perfect-run'

export type AchievementDefinition = Readonly<{
  id: AchievementId
  title: string
  description: string
}>

export const ACHIEVEMENT_CATALOG: readonly AchievementDefinition[] = [
  { id: 'first-trip', title: 'Primeira viagem', description: 'Terminou a primeira partida neste navegador.' },
  { id: 'challenge-once', title: 'Desafio aceito', description: 'Completou uma partida no modo Desafio.' },
  { id: 'three-hits', title: 'Três na rota', description: 'Acertou pelo menos três cidades em uma partida.' },
  { id: 'five-matches', title: 'Teimoso da serra', description: 'Jogou cinco partidas neste navegador.' },
  { id: 'perfect-run', title: 'Queijim Supremo', description: 'Acertou todas as rodadas de uma partida.' },
] as const

const ACHIEVEMENT_IDS = ACHIEVEMENT_CATALOG.map((item) => item.id)

export type AchievementProgress = Readonly<{
  version: 1
  unlockedIds: readonly AchievementId[]
  processedResultIds: readonly string[]
}>

export type AchievementApplyResult = Readonly<{
  progress: AchievementProgress
  newlyUnlocked: readonly AchievementDefinition[]
}>

export function achievementById(id: AchievementId): AchievementDefinition {
  return ACHIEVEMENT_CATALOG.find((item) => item.id === id)!
}

export function createAchievementRepository(storage: StorageLike | null | undefined) {
  let sessionProgress = normaliseProgress(readJson(storage, ACHIEVEMENTS_KEY))

  const read = (): AchievementProgress => {
    sessionProgress = mergeProgress(sessionProgress, normaliseProgress(readJson(storage, ACHIEVEMENTS_KEY)))
    return sessionProgress
  }

  const reset = (): AchievementProgress => {
    sessionProgress = normaliseProgress(readJson(storage, ACHIEVEMENTS_KEY))
    return sessionProgress
  }

  const apply = (attempt: RankingAttempt, context: Readonly<{ partidasJogadas: number }>): AchievementApplyResult => {
    const progress = read()
    if (progress.processedResultIds.includes(attempt.id)) {
      return { progress, newlyUnlocked: [] }
    }

    const candidates = evaluateAchievements(attempt, context.partidasJogadas)
    const newlyUnlocked = candidates
      .filter((id) => !progress.unlockedIds.includes(id))
      .map((id) => achievementById(id))
    const unlockedIds = ACHIEVEMENT_IDS.filter((id) => (
      progress.unlockedIds.includes(id) || newlyUnlocked.some((item) => item.id === id)
    ))
    const next: AchievementProgress = {
      version: 1,
      unlockedIds,
      processedResultIds: capProcessedIds([...progress.processedResultIds, attempt.id]),
    }
    sessionProgress = next
    writeJson(storage, ACHIEVEMENTS_KEY, next)
    return { progress: next, newlyUnlocked }
  }

  return { read, reset, apply }
}

export function evaluateAchievements(
  attempt: RankingAttempt,
  partidasJogadas: number,
): readonly AchievementId[] {
  const unlocked: AchievementId[] = []
  if (partidasJogadas >= 1) unlocked.push('first-trip')
  if (attempt.mode === 'challenge' && attempt.status === 'completed') unlocked.push('challenge-once')
  if (attempt.hits >= 3) unlocked.push('three-hits')
  if (partidasJogadas >= 5) unlocked.push('five-matches')
  if (attempt.status === 'completed' && attempt.total > 0 && attempt.hits === attempt.total) {
    unlocked.push('perfect-run')
  }
  return unlocked
}

function normaliseProgress(value: unknown): AchievementProgress {
  const item = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const rawUnlocked = Array.isArray(item.unlockedIds) ? item.unlockedIds : []
  const unlockedIds = ACHIEVEMENT_IDS.filter((id) => rawUnlocked.includes(id))
  const processedResultIds = capProcessedIds(
    Array.isArray(item.processedResultIds)
      ? item.processedResultIds.filter((id): id is string => typeof id === 'string' && Boolean(id))
      : [],
  )
  return { version: 1, unlockedIds, processedResultIds }
}

function mergeProgress(first: AchievementProgress, second: AchievementProgress): AchievementProgress {
  return {
    version: 1,
    unlockedIds: ACHIEVEMENT_IDS.filter((id) => first.unlockedIds.includes(id) || second.unlockedIds.includes(id)),
    processedResultIds: capProcessedIds([...new Set([...first.processedResultIds, ...second.processedResultIds])]),
  }
}
