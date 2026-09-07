import type { GameResult, RoundOutcome } from '../game-core/types'
import type { ReplayCityStats, ReplayHistory } from '../game-core/selection'
import { capProcessedIds, PROCESSED_RESULT_ID_CAP, readJson, type StorageLike, writeJson } from './storage'

export const REPLAY_PROFILE_KEY = 'minasguess_replay_profile_v2'
export const LEGACY_REPLAY_PROFILE_KEY = 'minasguess_replay_profile_v1'

export type ReplayProfile = ReplayHistory & Readonly<{
  version: 2
  processedResultIds: readonly string[]
}>

type ReplayRoundContribution = Readonly<{
  cityId: string
  outcome: RoundOutcome
  initialImageIndex: number
  viewedImageIndices: readonly number[]
}>

type ReplayContribution = Readonly<{
  resultId: string
  sequence: number
  rounds: readonly ReplayRoundContribution[]
}>

type StoredReplayProfile = Readonly<{
  version: 2
  baseline: ReplayProfile
  /** Compact identity index prevents stale tabs from replaying folded contributions. */
  foldedResultIds: readonly string[]
  contributions: readonly ReplayContribution[]
}>

export function createReplayProfileRepository(
  storage: StorageLike | null | undefined,
  validCityIds: readonly string[],
) {
  const validIds = new Set(validCityIds)
  let sessionState = mergeStoredProfiles(
    legacyStoredProfile(readJson(storage, LEGACY_REPLAY_PROFILE_KEY), validIds),
    normaliseStoredProfile(readJson(storage, REPLAY_PROFILE_KEY), validIds),
  )

  const loadStoredState = (): StoredReplayProfile => mergeStoredProfiles(
    legacyStoredProfile(readJson(storage, LEGACY_REPLAY_PROFILE_KEY), validIds),
    normaliseStoredProfile(readJson(storage, REPLAY_PROFILE_KEY), validIds),
  )

  const read = (): ReplayProfile => {
    const persisted = mergeStoredProfiles(
      legacyStoredProfile(readJson(storage, LEGACY_REPLAY_PROFILE_KEY), validIds),
      normaliseStoredProfile(readJson(storage, REPLAY_PROFILE_KEY), validIds),
    )
    const merged = compactStoredProfile(mergeStoredProfiles(sessionState, persisted))
    if (!storedProfilesEqual(merged, persisted)) writeJson(storage, REPLAY_PROFILE_KEY, merged)
    sessionState = merged
    return projectProfile(sessionState)
  }

  const reset = (): ReplayProfile => {
    sessionState = loadStoredState()
    return projectProfile(sessionState)
  }

  const apply = (resultId: string, result: GameResult, suppressed = false): ReplayProfile => {
    const profile = read()
    if (suppressed || !resultId || profile.processedResultIds.includes(resultId)) return profile

    const contribution = contributionFor(resultId, profile.matchesPlayed + 1, result, validIds)
    sessionState = compactStoredProfile(mergeStoredProfiles(sessionState, {
      version: 2,
      baseline: emptyProfile(),
      foldedResultIds: [],
      contributions: [contribution],
    }))
    writeJson(storage, REPLAY_PROFILE_KEY, sessionState)
    return projectProfile(sessionState)
  }

  return { read, reset, apply }
}

function contributionFor(
  resultId: string,
  sequence: number,
  result: GameResult,
  validIds: ReadonlySet<string>,
): ReplayContribution {
  const roundsSeen = Math.min(
    result.cityOrder.length,
    Math.max(0, Math.floor(result.roundsSeen ?? result.history.length)),
  )
  const rounds: ReplayRoundContribution[] = []
  for (let index = 0; index < roundsSeen; index += 1) {
    const cityId = result.cityOrder[index]
    if (!cityId || !validIds.has(cityId)) continue
    const initialImageIndex = imageIndex(result.initialImageIndices?.[index]) ?? 0
    rounds.push({
      cityId,
      outcome: result.history[index] ?? null,
      initialImageIndex,
      viewedImageIndices: normaliseViewedImageIndices(result.viewedImageIndices?.[index], initialImageIndex),
    })
  }
  return { resultId, sequence, rounds }
}

function projectProfile(stored: StoredReplayProfile): ReplayProfile {
  const foldedResultIds = new Set(stored.foldedResultIds)
  return orderedContributions(stored.contributions)
    .filter((contribution) => !foldedResultIds.has(contribution.resultId))
    .reduce(applyContribution, stored.baseline)
}

function applyContribution(profile: ReplayProfile, contribution: ReplayContribution): ReplayProfile {
  if (profile.processedResultIds.includes(contribution.resultId)) return profile
  const matchNumber = profile.matchesPlayed + 1
  const cities = { ...profile.cities }
  for (const round of contribution.rounds) {
    const current = cities[round.cityId] ?? emptyCityStats()
    const imageViewCounts = [...current.imageViewCounts]
    for (const viewedImageIndex of round.viewedImageIndices) {
      while (imageViewCounts.length <= viewedImageIndex) imageViewCounts.push(0)
      imageViewCounts[viewedImageIndex] = (imageViewCounts[viewedImageIndex] ?? 0) + 1
    }
    cities[round.cityId] = {
      seen: current.seen + 1,
      correct: current.correct + (round.outcome === true ? 1 : 0),
      missed: current.missed + (round.outcome === true ? 0 : 1),
      lastMatch: matchNumber,
      imageViewCounts,
      lastInitialImageIndex: round.initialImageIndex,
    }
  }
  return {
    version: 2,
    matchesPlayed: matchNumber,
    cities,
    processedResultIds: capProcessedIds([...profile.processedResultIds, contribution.resultId]),
  }
}

function compactStoredProfile(stored: StoredReplayProfile): StoredReplayProfile {
  const foldedResultIds = new Set(stored.foldedResultIds)
  const ordered = orderedContributions(stored.contributions)
    .filter((contribution) => !foldedResultIds.has(contribution.resultId))
  if (ordered.length <= PROCESSED_RESULT_ID_CAP) return { ...stored, contributions: ordered }
  const foldCount = ordered.length - PROCESSED_RESULT_ID_CAP
  const folded = ordered.slice(0, foldCount)
  const baseline = folded.reduce(applyContribution, stored.baseline)
  for (const contribution of folded) foldedResultIds.add(contribution.resultId)
  return {
    version: 2,
    baseline,
    foldedResultIds: [...foldedResultIds],
    contributions: ordered.slice(foldCount),
  }
}

function orderedContributions(contributions: readonly ReplayContribution[]): ReplayContribution[] {
  return [...contributions].sort((first, second) => first.sequence - second.sequence
    || first.resultId.localeCompare(second.resultId))
}

function mergeStoredProfiles(first: StoredReplayProfile, second: StoredReplayProfile): StoredReplayProfile {
  const contributions = new Map<string, ReplayContribution>()
  for (const contribution of [...first.contributions, ...second.contributions]) {
    const current = contributions.get(contribution.resultId)
    if (!current || contribution.sequence < current.sequence) contributions.set(contribution.resultId, contribution)
  }
  return {
    version: 2,
    baseline: mergeProfiles(first.baseline, second.baseline),
    foldedResultIds: [...new Set([...first.foldedResultIds, ...second.foldedResultIds])],
    contributions: orderedContributions([...contributions.values()]),
  }
}

function storedProfilesEqual(first: StoredReplayProfile, second: StoredReplayProfile): boolean {
  return JSON.stringify(first) === JSON.stringify(second)
}

function legacyStoredProfile(value: unknown, validIds: ReadonlySet<string>): StoredReplayProfile {
  return { version: 2, baseline: normaliseProfile(value, validIds), foldedResultIds: [], contributions: [] }
}

function normaliseStoredProfile(value: unknown, validIds: ReadonlySet<string>): StoredReplayProfile {
  const item = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  if (!item.baseline || typeof item.baseline !== 'object' || Array.isArray(item.baseline)) {
    return legacyStoredProfile(value, validIds)
  }
  const baseline = normaliseProfile(item.baseline, validIds)
  const foldedResultIds = Array.isArray(item.foldedResultIds)
    ? [...new Set(item.foldedResultIds.filter((id): id is string => typeof id === 'string' && Boolean(id)))]
    : []
  const contributions = (Array.isArray(item.contributions) ? item.contributions : [])
    .map((entry) => normaliseContribution(entry, validIds))
    .filter((entry): entry is ReplayContribution => entry !== null)
  return { version: 2, baseline, foldedResultIds, contributions }
}

function normaliseContribution(value: unknown, validIds: ReadonlySet<string>): ReplayContribution | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const item = value as Record<string, unknown>
  if (typeof item.resultId !== 'string' || !item.resultId || !Array.isArray(item.rounds)) return null
  const rounds = item.rounds.flatMap((raw): ReplayRoundContribution[] => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return []
    const round = raw as Record<string, unknown>
    if (typeof round.cityId !== 'string' || !validIds.has(round.cityId)) return []
    const initialImageIndex = imageIndex(round.initialImageIndex) ?? 0
    return [{
      cityId: round.cityId,
      outcome: round.outcome === true ? true : round.outcome === false ? false : null,
      initialImageIndex,
      viewedImageIndices: normaliseViewedImageIndices(round.viewedImageIndices, initialImageIndex),
    }]
  })
  return {
    resultId: item.resultId,
    sequence: nonNegativeInteger(item.sequence),
    rounds,
  }
}

function emptyProfile(): ReplayProfile {
  return { version: 2, matchesPlayed: 0, cities: {}, processedResultIds: [] }
}

function emptyCityStats(): ReplayCityStats {
  return { seen: 0, correct: 0, missed: 0, lastMatch: 0, imageViewCounts: [], lastInitialImageIndex: null }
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
      imageViewCounts: imageCounts(stats.imageViewCounts ?? stats.imageStartCounts),
      lastInitialImageIndex: imageIndex(stats.lastInitialImageIndex),
    }
  }
  const processedResultIds = capProcessedIds(Array.isArray(item.processedResultIds)
    ? item.processedResultIds.filter((id): id is string => typeof id === 'string' && Boolean(id))
    : [])
  return {
    version: 2,
    matchesPlayed: nonNegativeInteger(item.matchesPlayed),
    cities,
    processedResultIds,
  }
}

function mergeProfiles(first: ReplayProfile, second: ReplayProfile): ReplayProfile {
  const cities: Record<string, ReplayCityStats> = { ...first.cities }
  for (const [cityId, candidate] of Object.entries(second.cities)) {
    const current = cities[cityId]
    cities[cityId] = current ? mergeCityStats(current, candidate) : candidate
  }
  return {
    version: 2,
    matchesPlayed: Math.max(first.matchesPlayed, second.matchesPlayed),
    cities,
    processedResultIds: capProcessedIds([...new Set([...first.processedResultIds, ...second.processedResultIds])]),
  }
}

function mergeCityStats(first: ReplayCityStats, second: ReplayCityStats): ReplayCityStats {
  const imageCount = Math.max(first.imageViewCounts.length, second.imageViewCounts.length)
  return {
    seen: Math.max(first.seen, second.seen),
    correct: Math.max(first.correct, second.correct),
    missed: Math.max(first.missed, second.missed),
    lastMatch: Math.max(first.lastMatch, second.lastMatch),
    imageViewCounts: Array.from({ length: imageCount }, (_, index) => Math.max(
      first.imageViewCounts[index] ?? 0,
      second.imageViewCounts[index] ?? 0,
    )),
    lastInitialImageIndex: second.lastMatch >= first.lastMatch
      ? second.lastInitialImageIndex
      : first.lastInitialImageIndex,
  }
}

function imageCounts(value: unknown): readonly number[] {
  return Array.isArray(value) ? value.slice(0, 8).map(nonNegativeInteger) : []
}

function normaliseViewedImageIndices(value: unknown, fallback: number): readonly number[] {
  const indices = Array.isArray(value)
    ? value.map(imageIndex).filter((index): index is number => index !== null)
    : []
  const unique = [...new Set([fallback, ...indices])]
  return unique
}

function imageIndex(value: unknown): number | null {
  const number = Number(value)
  return Number.isInteger(number) && number >= 0 && number < 8 ? number : null
}

function nonNegativeInteger(value: unknown): number {
  const number = Number(value)
  return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0
}
