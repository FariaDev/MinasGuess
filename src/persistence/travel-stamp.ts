import type { RankingAttempt } from './ranking'
import {
  capProcessedIds,
  createPersistedReader,
  noPendingDiscard,
  parseJson,
  readJson,
  type PendingDiscard,
  type PersistedReader,
  type StorageLike,
  writeJson,
} from './storage'

export const TRAVEL_PROGRESS_KEY = 'minasguess_travel_progress_v1'

export type TravelProgress = Readonly<{
  version: 1
  partidasJogadas: number
  discoveredCities: Readonly<Record<string, string>>
  processedResultIds: readonly string[]
}>

export type TravelStampSummary = Readonly<{
  title: string
  city: string
  progress: string
  newCityIds: readonly string[]
}>

export type TravelCityDiscovery = Readonly<{
  progress: TravelProgress
  isNew: boolean
  /** False when the browser refused the write; the caller must not confirm the discovery. */
  persisted: boolean
}>

export type TravelRestore = Readonly<{
  progress: TravelProgress
  /** False when another tab already moved the passport (adopted) or the write was refused. */
  persisted: boolean
}>

/** The passport the browser really holds, without the unsaved changes of this tab. */
export type TravelPersistedRead = Readonly<{ ok: boolean; progress: TravelProgress }>

export function createTravelStampRepository(
  storage: StorageLike | null | undefined,
  totalCities: number,
  persisted: PersistedReader = createPersistedReader(storage),
  /**
   * Drops an unsaved stamp of this tab when the browser contradicts it, so an
   * adopted passport never comes back mixed with a refused attempt
   * (see `createSessionStorage`).
   */
  discardPending: PendingDiscard = noPendingDiscard,
) {
  let sessionProgress = normaliseProgress(readJson(storage, TRAVEL_PROGRESS_KEY))

  const read = (): TravelProgress => {
    sessionProgress = mergeProgress(sessionProgress, normaliseProgress(readJson(storage, TRAVEL_PROGRESS_KEY)))
    return sessionProgress
  }

  const readPersisted = (): TravelPersistedRead => {
    const result = persisted(TRAVEL_PROGRESS_KEY)
    return { ok: result.ok, progress: normaliseProgress(parseJson(result.value)) }
  }

  const reset = (): TravelProgress => {
    sessionProgress = normaliseProgress(readJson(storage, TRAVEL_PROGRESS_KEY))
    return sessionProgress
  }

  const apply = (attempt: RankingAttempt, cityNames: Readonly<Record<string, string>>, suppressed = false): TravelStampSummary => {
    const progress = read()
    if (suppressed || progress.processedResultIds.includes(attempt.id)) return summary(progress, [], totalCities)

    const discoveredCities = { ...progress.discoveredCities }
    const newCityIds: string[] = []
    for (const [index, hit] of attempt.history.entries()) {
      if (hit !== true) continue
      const cityId = attempt.history[index] === true ? attemptCityId(attempt, index) : ''
      const cityName = cityNames[cityId]
      if (cityId && cityName && !discoveredCities[cityId]) {
        discoveredCities[cityId] = cityName
        newCityIds.push(cityId)
      }
    }
    const next: TravelProgress = {
      version: 1,
      partidasJogadas: progress.partidasJogadas + 1,
      discoveredCities,
      processedResultIds: capProcessedIds([...progress.processedResultIds, attempt.id]),
    }
    sessionProgress = next
    writeJson(storage, TRAVEL_PROGRESS_KEY, next)
    return summary(next, newCityIds, totalCities)
  }

  /**
   * Grant a stamp without registering a match: the Joker Card discovery must
   * never change hits, score, ranking or the number of matches played.
   */
  const discoverCity = (cityId: string, cityName: string): TravelCityDiscovery => {
    const progress = read()
    if (!cityId || !cityName || progress.discoveredCities[cityId]) {
      return { progress, isNew: false, persisted: true }
    }
    const next: TravelProgress = {
      version: 1,
      partidasJogadas: progress.partidasJogadas,
      discoveredCities: { ...progress.discoveredCities, [cityId]: cityName },
      processedResultIds: progress.processedResultIds,
    }
    sessionProgress = next
    return { progress: next, isNew: true, persisted: writeJson(storage, TRAVEL_PROGRESS_KEY, next) }
  }

  /**
   * Writes a previous snapshot back when a write was refused, so the passport
   * keeps showing what the browser really holds (and the exported copy keeps the
   * same picture). It only touches the persisted record that still matches the
   * snapshot: when another tab already moved the passport, that value wins and is
   * adopted instead of being overwritten.
   */
  const restore = (snapshot: TravelProgress): TravelRestore => {
    const truth = persisted(TRAVEL_PROGRESS_KEY)
    const persistedProgress = normaliseProgress(parseJson(truth.value))
    const adopt = truth.ok && !sameProgress(persistedProgress, snapshot)
    if (adopt) {
      // The confirmed passport replaces the snapshot: the refused stamp of this
      // tab leaves the pending queue, so reads and the export adopt it whole
      // instead of merging it back with an attempt the browser never took.
      discardPending(TRAVEL_PROGRESS_KEY)
    }
    const next = adopt ? persistedProgress : snapshot
    sessionProgress = next
    return { progress: next, persisted: !adopt && writeJson(storage, TRAVEL_PROGRESS_KEY, next) }
  }

  /**
   * Grants a stamp the browser never received, taking the persisted passport as
   * the base. It completes an interrupted spend (the persisted card record is
   * the proof of the spend), and it never writes an unsaved change of this tab
   * back as if the browser had accepted it.
   */
  const reconcileStamp = (cityId: string, cityName: string): TravelCityDiscovery => {
    const truth = readPersisted()
    if (!truth.ok) return { progress: read(), isNew: false, persisted: false }
    const base = truth.progress
    if (!cityId || !cityName || base.discoveredCities[cityId]) {
      return { progress: base, isNew: false, persisted: true }
    }
    const next: TravelProgress = {
      version: 1,
      partidasJogadas: base.partidasJogadas,
      discoveredCities: { ...base.discoveredCities, [cityId]: cityName },
      processedResultIds: base.processedResultIds,
    }
    if (!writeJson(storage, TRAVEL_PROGRESS_KEY, next)) {
      // The refused stamp leaves no pending entry behind: reads and the export
      // keep showing the passport the browser really holds.
      discardPending(TRAVEL_PROGRESS_KEY)
      sessionProgress = base
      return { progress: base, isNew: true, persisted: false }
    }
    sessionProgress = next
    return { progress: next, isNew: true, persisted: true }
  }

  return { read, readPersisted, reset, apply, discoverCity, reconcileStamp, restore }
}

function sameProgress(first: TravelProgress, second: TravelProgress): boolean {
  return first.partidasJogadas === second.partidasJogadas
    && orderedCities(first.discoveredCities) === orderedCities(second.discoveredCities)
    && JSON.stringify(first.processedResultIds) === JSON.stringify(second.processedResultIds)
}

function orderedCities(cities: Readonly<Record<string, string>>): string {
  return JSON.stringify(Object.entries(cities).sort(([first], [second]) => (first < second ? -1 : first > second ? 1 : 0)))
}

function mergeProgress(first: TravelProgress, second: TravelProgress): TravelProgress {
  return {
    version: 1,
    partidasJogadas: Math.max(first.partidasJogadas, second.partidasJogadas),
    discoveredCities: { ...first.discoveredCities, ...second.discoveredCities },
    processedResultIds: capProcessedIds([...new Set([...first.processedResultIds, ...second.processedResultIds])]),
  }
}

function attemptCityId(attempt: RankingAttempt, index: number): string {
  return attempt.cityOrder[index] ?? ''
}

function normaliseProgress(value: unknown): TravelProgress {
  const item = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const rawCities = item.discoveredCities && typeof item.discoveredCities === 'object' && !Array.isArray(item.discoveredCities)
    ? item.discoveredCities as Record<string, unknown>
    : {}
  const discoveredCities = Object.fromEntries(Object.entries(rawCities).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && Boolean(entry[0])))
  const processedResultIds = capProcessedIds(
    Array.isArray(item.processedResultIds)
      ? item.processedResultIds.filter((id): id is string => typeof id === 'string' && Boolean(id))
      : [],
  )
  return { version: 1, partidasJogadas: Math.max(0, Math.floor(Number(item.partidasJogadas) || 0)), discoveredCities, processedResultIds }
}

function summary(progress: TravelProgress, newCityIds: readonly string[], totalCities: number): TravelStampSummary {
  const count = Object.keys(progress.discoveredCities).length
  const first = newCityIds[0]
  return {
    title: newCityIds.length === 1 ? 'Novo carimbo' : newCityIds.length > 1 ? `Novos carimbos: ${newCityIds.length}` : 'Passaporte MG',
    city: first ? progress.discoveredCities[first] ?? first : count ? 'Continue descobrindo Minas' : 'Acerte uma cidade para carimbar',
    progress: `Cidades descobertas: ${count}/${Math.max(totalCities, count)}`,
    newCityIds,
  }
}
