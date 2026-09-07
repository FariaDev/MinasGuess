import { FETIMON_IDS, isFetimonId, type FetimonId } from '../collectibles/catalog'
import { readJson, type StorageLike, writeJson } from './storage'

export const FETIMON_COLLECTION_KEY = 'minasguess_fetimon_collection_v1'

export type FetimonCollectionProgress = Readonly<{
  version: 1
  foundIds: readonly FetimonId[]
}>

export type FetimonDiscovery = Readonly<{
  progress: FetimonCollectionProgress
  isNew: boolean
}>

export function createFetimonCollectionRepository(storage: StorageLike | null | undefined) {
  let sessionProgress = normaliseProgress(readJson(storage, FETIMON_COLLECTION_KEY))

  const read = (): FetimonCollectionProgress => {
    const persisted = normaliseProgress(readJson(storage, FETIMON_COLLECTION_KEY))
    sessionProgress = mergeProgress(sessionProgress, persisted)
    return sessionProgress
  }

  const reset = (): FetimonCollectionProgress => {
    sessionProgress = normaliseProgress(readJson(storage, FETIMON_COLLECTION_KEY))
    return sessionProgress
  }

  const discover = (candidate: FetimonId): FetimonDiscovery => {
    if (!isFetimonId(candidate)) return { progress: read(), isNew: false }
    const current = read()
    if (current.foundIds.includes(candidate)) return { progress: current, isNew: false }

    sessionProgress = {
      version: 1,
      foundIds: FETIMON_IDS.filter((id) => current.foundIds.includes(id) || id === candidate),
    }
    writeJson(storage, FETIMON_COLLECTION_KEY, sessionProgress)
    return { progress: sessionProgress, isNew: true }
  }

  return { read, reset, discover }
}

function normaliseProgress(value: unknown): FetimonCollectionProgress {
  const item = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const rawFoundIds = Array.isArray(item.foundIds) ? item.foundIds : []
  const foundIds = rawFoundIds.length > 0
    ? FETIMON_IDS.filter((id) => rawFoundIds.includes(id))
    : []
  return { version: 1, foundIds }
}

function mergeProgress(first: FetimonCollectionProgress, second: FetimonCollectionProgress): FetimonCollectionProgress {
  return {
    version: 1,
    foundIds: FETIMON_IDS.filter((id) => first.foundIds.includes(id) || second.foundIds.includes(id)),
  }
}
