import type { GameResult } from '../game-core/types'
import type { ReplayCityStats, ReplayHistory } from '../game-core/selection'
import { capProcessedIds, readJson, type StorageLike, writeJson } from './storage'

export const REPLAY_PROFILE_KEY = 'minasguess_replay_profile_v1'

export type ReplayProfile = ReplayHistory & Readonly<{
  version: 1
  processedResultIds: readonly string[]
}>

export function createReplayProfileRepository(
  storage: StorageLike | null | undefined,
  validCityIds: readonly string[],
) {
  const validIds = new Set(validCityIds)
  let sessionProfile = normaliseProfile(readJson(storage, REPLAY_PROFILE_KEY), validIds)

  const read = (): ReplayProfile => {
    sessionProfile = mergeProfiles(sessionProfile, normaliseProfile(readJson(storage, REPLAY_PROFILE_KEY), validIds))
    return sessionProfile
  }

  const apply = (resultId: string, result: GameResult, suppressed = false): ReplayProfile => {
    const profile = read()
    if (suppressed || !resultId || profile.processedResultIds.includes(resultId)) return profile

    const matchNumber = profile.matchesPlayed + 1
    const roundsSeen = Math.min(
      result.cityOrder.length,
      Math.max(0, Math.floor(result.roundsSeen ?? result.history.length)),
    )
    const cities = { ...profile.cities }
    for (let index = 0; index < roundsSeen; index += 1) {
      const cityId = result.cityOrder[index]
      if (!cityId || !validIds.has(cityId)) continue
      const current = cities[cityId] ?? emptyCityStats()
      const outcome = result.history[index] ?? null
      const initialImageIndex = nonNegativeInteger(result.initialImageIndices?.[index])
      const imageStartCounts = [...current.imageStartCounts]
      while (imageStartCounts.length <= initialImageIndex) imageStartCounts.push(0)
      imageStartCounts[initialImageIndex] = (imageStartCounts[initialImageIndex] ?? 0) + 1
      cities[cityId] = {
        seen: current.seen + 1,
        correct: current.correct + (outcome === true ? 1 : 0),
        missed: current.missed + (outcome === true ? 0 : 1),
        lastMatch: matchNumber,
        imageStartCounts,
        lastInitialImageIndex: initialImageIndex,
      }
    }

    sessionProfile = {
      version: 1,
      matchesPlayed: matchNumber,
      cities,
      processedResultIds: capProcessedIds([...profile.processedResultIds, resultId]),
    }
    writeJson(storage, REPLAY_PROFILE_KEY, sessionProfile)
    return sessionProfile
  }

  return { read, apply }
}

function emptyCityStats(): ReplayCityStats {
  return { seen: 0, correct: 0, missed: 0, lastMatch: 0, imageStartCounts: [], lastInitialImageIndex: null }
}

function normaliseProfile(value: unknown, validIds: ReadonlySet<string>): ReplayProfile {
  const item = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const rawCities = item.cities && typeof item.cities === 'object' && !Array.isArray(item.cities)
    ? item.cities as Record<string, unknown>
    : {}
  const cities: Record<string, ReplayCityStats> = {}
  for (const [cityId, raw] of Object.entries(rawCities)) {
    if (!validIds.has(cityId) || !raw || typeof raw !== 'object' || Array.isArray(raw)) continue
    const stats = raw as Record<string, unknown>
    cities[cityId] = {
      seen: nonNegativeInteger(stats.seen),
      correct: nonNegativeInteger(stats.correct),
      missed: nonNegativeInteger(stats.missed),
      lastMatch: nonNegativeInteger(stats.lastMatch),
      imageStartCounts: Array.isArray(stats.imageStartCounts)
        ? stats.imageStartCounts.slice(0, 8).map(nonNegativeInteger)
        : [],
      lastInitialImageIndex: Number.isInteger(stats.lastInitialImageIndex) && Number(stats.lastInitialImageIndex) >= 0 ? Number(stats.lastInitialImageIndex) : null,
    }
  }
  const processedResultIds = capProcessedIds(Array.isArray(item.processedResultIds)
    ? item.processedResultIds.filter((id): id is string => typeof id === 'string' && Boolean(id))
    : [])
  return {
    version: 1,
    matchesPlayed: nonNegativeInteger(item.matchesPlayed),
    cities,
    processedResultIds,
  }
}

function mergeProfiles(first: ReplayProfile, second: ReplayProfile): ReplayProfile {
  const cities: Record<string, ReplayCityStats> = { ...first.cities }
  for (const [cityId, candidate] of Object.entries(second.cities)) {
    const current = cities[cityId]
    if (!current || candidate.lastMatch > current.lastMatch || candidate.seen > current.seen) cities[cityId] = candidate
  }
  return {
    version: 1,
    matchesPlayed: Math.max(first.matchesPlayed, second.matchesPlayed),
    cities,
    processedResultIds: capProcessedIds([...new Set([...first.processedResultIds, ...second.processedResultIds])]),
  }
}

function nonNegativeInteger(value: unknown): number {
  const number = Number(value)
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0
}
