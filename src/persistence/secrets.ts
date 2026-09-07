import type { RankingAttempt } from './ranking'
import { capProcessedIds, readJson, type StorageLike, writeJson } from './storage'

export const SECRETS_KEY = 'minasguess_secrets_v1'

export type SecretId =
  | 'rare-first'
  | 'rare-five'
  | 'rare-ten'
  | 'passport-ten'
  | 'passport-thirty'
  | 'all-fetimons'
  | 'both-modes'
  | 'perfect-secret'

export type SecretDefinition = Readonly<{
  id: SecretId
  title: string
  description: string
}>

export const SECRET_CATALOG: readonly SecretDefinition[] = [
  { id: 'rare-first', title: 'Primeira fala da estrada', description: 'Ouviu a primeira fala rara de uma cidade.' },
  { id: 'rare-five', title: 'Cinco falas na estrada', description: 'Coletou falas raras de cinco cidades diferentes.' },
  { id: 'rare-ten', title: 'Dez falas na estrada', description: 'Coletou falas raras de dez cidades diferentes.' },
  { id: 'passport-ten', title: 'Dez carimbos no bolso', description: 'Descobriu dez cidades no Passaporte MG.' },
  { id: 'passport-thirty', title: 'Sul de Minas no bolso', description: 'Completou as trinta cidades do Passaporte.' },
  { id: 'all-fetimons', title: 'Trio FETIN completo', description: 'Encontrou Lobino, Tourelo e Capirina.' },
  { id: 'both-modes', title: 'Dois jeitos de viajar', description: 'Terminou partidas no Clássico e no Desafio.' },
  {
    id: 'perfect-secret',
    title: 'Arquivo da rota perfeita',
    description: 'Guardou no navegador uma partida com todas as cidades certas.',
  },
] as const

const SECRET_IDS = SECRET_CATALOG.map((item) => item.id)

export type SecretsProgress = Readonly<{
  version: 1
  unlockedIds: readonly SecretId[]
  rareLineCityIds: readonly string[]
  modesCompleted: Readonly<{ classic?: true; challenge?: true }>
  processedResultIds: readonly string[]
}>

export type SecretsMutation = Readonly<{
  progress: SecretsProgress
  newlyUnlocked: readonly SecretDefinition[]
}>

export function secretById(id: SecretId): SecretDefinition {
  return SECRET_CATALOG.find((item) => item.id === id)!
}

export function createSecretsRepository(storage: StorageLike | null | undefined) {
  let sessionProgress = normaliseProgress(readJson(storage, SECRETS_KEY))

  const read = (): SecretsProgress => {
    sessionProgress = mergeProgress(sessionProgress, normaliseProgress(readJson(storage, SECRETS_KEY)))
    return sessionProgress
  }

  const reset = (): SecretsProgress => {
    sessionProgress = normaliseProgress(readJson(storage, SECRETS_KEY))
    return sessionProgress
  }

  const commit = (next: SecretsProgress, previousUnlocked: readonly SecretId[]): SecretsMutation => {
    const newlyUnlocked = SECRET_IDS
      .filter((id) => next.unlockedIds.includes(id) && !previousUnlocked.includes(id))
      .map((id) => secretById(id))
    sessionProgress = next
    writeJson(storage, SECRETS_KEY, next)
    return { progress: next, newlyUnlocked }
  }

  const recordRareLine = (cityId: string): SecretsMutation => {
    const progress = read()
    if (!cityId || progress.rareLineCityIds.includes(cityId)) {
      return { progress, newlyUnlocked: [] }
    }
    const rareLineCityIds = [...progress.rareLineCityIds, cityId]
    const unlockedIds = recomputeUnlocked({
      ...progress,
      rareLineCityIds,
    }, {
      discoveredCount: null,
      fetimonCount: null,
    })
    return commit({
      ...progress,
      rareLineCityIds,
      unlockedIds,
    }, progress.unlockedIds)
  }

  const applyMatch = (
    attempt: RankingAttempt,
    context: Readonly<{ discoveredCount: number; fetimonCount: number }>,
  ): SecretsMutation => {
    const progress = read()
    if (progress.processedResultIds.includes(attempt.id)) {
      return { progress, newlyUnlocked: [] }
    }

    const completedMatch = attempt.status === 'completed'
    const modesCompleted = {
      ...progress.modesCompleted,
      ...(completedMatch && attempt.mode === 'classic' ? { classic: true as const } : {}),
      ...(completedMatch && attempt.mode === 'challenge' ? { challenge: true as const } : {}),
    }
    const base: SecretsProgress = {
      ...progress,
      modesCompleted,
      processedResultIds: capProcessedIds([...progress.processedResultIds, attempt.id]),
    }
    const unlockedIds = recomputeUnlocked(base, {
      discoveredCount: context.discoveredCount,
      fetimonCount: context.fetimonCount,
      perfectMatch: attempt.status === 'completed' && attempt.total > 0 && attempt.hits === attempt.total,
    })
    return commit({ ...base, unlockedIds }, progress.unlockedIds)
  }

  const syncCollections = (context: Readonly<{
    discoveredCount: number
    fetimonCount: number
  }>): SecretsMutation => {
    const progress = read()
    const unlockedIds = recomputeUnlocked(progress, {
      discoveredCount: context.discoveredCount,
      fetimonCount: context.fetimonCount,
    })
    if (unlockedIds.length === progress.unlockedIds.length
      && unlockedIds.every((id, index) => id === progress.unlockedIds[index])) {
      return { progress, newlyUnlocked: [] }
    }
    return commit({ ...progress, unlockedIds }, progress.unlockedIds)
  }

  return { read, reset, recordRareLine, applyMatch, syncCollections }
}

function recomputeUnlocked(
  progress: SecretsProgress,
  context: Readonly<{
    discoveredCount: number | null
    fetimonCount: number | null
    perfectMatch?: boolean
  }>,
): readonly SecretId[] {
  const rareCount = progress.rareLineCityIds.length
  const unlocked = new Set<SecretId>(progress.unlockedIds)

  if (rareCount >= 1) unlocked.add('rare-first')
  if (rareCount >= 5) unlocked.add('rare-five')
  if (rareCount >= 10) unlocked.add('rare-ten')

  if (context.discoveredCount !== null) {
    if (context.discoveredCount >= 10) unlocked.add('passport-ten')
    if (context.discoveredCount >= 30) unlocked.add('passport-thirty')
  }
  if (context.fetimonCount !== null && context.fetimonCount >= 3) {
    unlocked.add('all-fetimons')
  }
  if (progress.modesCompleted.classic && progress.modesCompleted.challenge) {
    unlocked.add('both-modes')
  }
  if (context.perfectMatch) unlocked.add('perfect-secret')

  return SECRET_IDS.filter((id) => unlocked.has(id))
}

function normaliseProgress(value: unknown): SecretsProgress {
  const item = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const rawUnlocked = Array.isArray(item.unlockedIds) ? item.unlockedIds : []
  // Migrate pre-release id if a local draft still stored rare-fifteen.
  const normalisedRaw = rawUnlocked.map((id) => id === 'rare-fifteen' ? 'rare-ten' : id)
  const unlockedIds = SECRET_IDS.filter((id) => normalisedRaw.includes(id))
  const rareLineCityIds = Array.isArray(item.rareLineCityIds)
    ? item.rareLineCityIds.filter((id): id is string => typeof id === 'string' && Boolean(id))
    : []
  const rawModes = item.modesCompleted && typeof item.modesCompleted === 'object' && !Array.isArray(item.modesCompleted)
    ? item.modesCompleted as Record<string, unknown>
    : {}
  const modesCompleted: SecretsProgress['modesCompleted'] = {
    ...(rawModes.classic === true ? { classic: true as const } : {}),
    ...(rawModes.challenge === true ? { challenge: true as const } : {}),
  }
  const processedResultIds = capProcessedIds(
    Array.isArray(item.processedResultIds)
      ? item.processedResultIds.filter((id): id is string => typeof id === 'string' && Boolean(id))
      : [],
  )
  return { version: 1, unlockedIds, rareLineCityIds, modesCompleted, processedResultIds }
}

function mergeProgress(first: SecretsProgress, second: SecretsProgress): SecretsProgress {
  return {
    version: 1,
    unlockedIds: SECRET_IDS.filter((id) => first.unlockedIds.includes(id) || second.unlockedIds.includes(id)),
    rareLineCityIds: [...new Set([...first.rareLineCityIds, ...second.rareLineCityIds])],
    modesCompleted: {
      ...(first.modesCompleted.classic || second.modesCompleted.classic ? { classic: true as const } : {}),
      ...(first.modesCompleted.challenge || second.modesCompleted.challenge ? { challenge: true as const } : {}),
    },
    processedResultIds: capProcessedIds([...new Set([...first.processedResultIds, ...second.processedResultIds])]),
  }
}
