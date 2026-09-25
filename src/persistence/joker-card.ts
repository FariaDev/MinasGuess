import { createPersistedReader, noPendingDiscard, parseJson, readJson, type PendingDiscard, type PersistedReader, type StorageLike, writeJson } from './storage'

/**
 * The Joker Card is a local-progress item: it belongs to the browser snapshot
 * (or to a restored copy), not to a global account. The game has no accounts.
 */
export const JOKER_CARD_KEY = 'minasguess_joker_card_v1'

export const JOKER_CARD_VERSION = 1

/**
 * Web Locks name of the section that serializes every spend of the card across
 * the tabs of this origin. The repository itself does not touch it: the command
 * runs inside it (see `src/app/commands/joker-card.ts`).
 */
export const JOKER_CARD_LOCK_NAME = 'minasguess_joker_card_v1'

/**
 * Reads tried to confirm an accepted write before the attempt answers with
 * `unconfirmed`. The write already landed, so a temporary refusal of the read
 * must not become a refusal of the spend.
 */
const CONFIRMATION_READ_ATTEMPTS = 3

export type JokerCardProgress = Readonly<{
  version: typeof JOKER_CARD_VERSION
  /** City stamped by the card, or `null` while the card is still available. */
  usedCityId: string | null
  usedAt: string | null
  /**
   * Unique per spend. The undo only clears the record that carries this token,
   * so a tab can never erase a use confirmed by another tab — nor a card that a
   * restored copy brought back.
   */
  usedToken: string | null
}>

export type JokerCardUseStatus =
  | 'used'
  | 'already-used'
  | 'already-discovered'
  | 'all-discovered'
  /** The browser refused the write; the card stays available (see the release outcome). */
  | 'storage-failed'
  /** The stamp failed and the browser did not confirm the card came back. */
  | 'undo-failed'
  /**
   * The browser never confirmed the state of the card: the shared record could
   * not be read before the attempt, the write was accepted but could not be read
   * back, or a refused write could not be checked. The caller must not claim the
   * card is available, and the next confirmed read completes or clears it (see
   * the command `reconcile`).
   */
  | 'unconfirmed'
  /** The browser has no cross-tab lock, so the single use cannot be guaranteed. */
  | 'unsupported'

export type JokerCardUseResult =
  | Readonly<{ status: 'used'; progress: JokerCardProgress; token: string }>
  | Readonly<{ status: Exclude<JokerCardUseStatus, 'used'>; progress: JokerCardProgress; token: null }>

export type JokerCardReleaseOutcome =
  /** This attempt owned the record and the browser confirmed it is available again. */
  | 'released'
  /** Another tab or a restored copy owns the record: it was adopted, never erased. */
  | 'not-ours'
  /** The browser did not confirm the undo: the caller must not claim the card is back. */
  | 'unconfirmed'

export type JokerCardReleaseResult = Readonly<{
  outcome: JokerCardReleaseOutcome
  progress: JokerCardProgress
}>

export type JokerCardContext = Readonly<{
  discoveredCities: Readonly<Record<string, string>>
  /** Cities of the catalog in force: ids from older copies never count here. */
  catalogCityIds: readonly string[]
}>

/**
 * Serializes one section across the tabs of the same origin (Web Locks API).
 * Callers must refuse to mutate when it is absent instead of falling back to a
 * read-then-write, which two tabs can interleave.
 */
export type JokerCardLocks = Readonly<{
  runExclusive: <T>(task: () => Promise<T>) => Promise<T>
}>

export type JokerCardRepositoryOptions = Readonly<{
  now?: () => string
  /** Value the browser holds, shared by every tab; defaults to this storage. */
  persisted?: PersistedReader
  /**
   * Drops an unsaved change of this tab when the browser contradicts it, so a
   * refused spend never shows up as a confirmed one (see `createSessionStorage`).
   */
  discardPending?: PendingDiscard
  /** Injectable for deterministic tests. */
  nextToken?: () => string
}>

/**
 * Storage of the single-use card.
 *
 * Every decision reads the persisted value, never the merged or pending one:
 * a tab whose write failed keeps its own overlay, and that overlay must not
 * look like a confirmed spend when another tab already stamped the card.
 * Combined with the lock held by the command, only one attempt can win, and the
 * undo is limited to the token this attempt created.
 */
export function createJokerCardRepository(
  storage: StorageLike | null | undefined,
  options: JokerCardRepositoryOptions = {},
) {
  const now = options.now ?? (() => new Date().toISOString())
  const persisted = options.persisted ?? createPersistedReader(storage)
  const discardPending = options.discardPending ?? noPendingDiscard
  const nextToken = options.nextToken ?? defaultToken

  /** What this tab shows: the persisted record plus its own unsaved changes. */
  const read = (): JokerCardProgress => normaliseProgress(readJson(storage, JOKER_CARD_KEY))

  const readPersisted = (): Readonly<{ ok: boolean; progress: JokerCardProgress }> => {
    const result = persisted(JOKER_CARD_KEY)
    return { ok: result.ok, progress: normaliseProgress(parseJson(result.value)) }
  }

  /**
   * Reads the shared record right after an accepted write. The card is already
   * spent, so a refusal the tab cannot back (saying the card is still available)
   * would be worse than reading again: a transient failure is retried before the
   * attempt answers.
   */
  const confirmWrite = (): Readonly<{ ok: boolean; progress: JokerCardProgress }> => {
    let result = readPersisted()
    for (let attempt = 1; !result.ok && attempt < CONFIRMATION_READ_ATTEMPTS; attempt += 1) result = readPersisted()
    return result
  }

  const use = (cityId: string, context: JokerCardContext): JokerCardUseResult => {
    const truth = readPersisted()
    // Without a confirmed read there is nothing to compare against and nothing
    // can be spent: the tab says the state is unknown instead of guessing that
    // the card is still available.
    if (!truth.ok) return { status: 'unconfirmed', progress: read(), token: null }
    const current = truth.progress
    if (current.usedCityId) return { status: 'already-used', progress: current, token: null }
    if (!cityId || context.discoveredCities[cityId]) {
      return { status: 'already-discovered', progress: current, token: null }
    }
    const catalog = context.catalogCityIds.filter(Boolean)
    const discoveredInCatalog = catalog.filter((id) => Boolean(context.discoveredCities[id])).length
    if (catalog.length > 0 && discoveredInCatalog >= catalog.length) {
      return { status: 'all-discovered', progress: current, token: null }
    }

    const token = nextToken()
    const next: JokerCardProgress = { version: JOKER_CARD_VERSION, usedCityId: cityId, usedAt: now(), usedToken: token }
    if (!writeJson(storage, JOKER_CARD_KEY, next)) {
      // The refused record leaves no pending entry behind, because the tab (and
      // the exported copy) would otherwise show a card the shared progress still
      // has available. Dropping it re-reads the browser, which may already hold
      // a use another tab confirmed: the answer follows that value instead of
      // the record this tab read before trying to write.
      discardPending(JOKER_CARD_KEY)
      const after = readPersisted()
      if (!after.ok) return { status: 'unconfirmed', progress: read(), token: null }
      return after.progress.usedCityId
        ? { status: 'already-used', progress: after.progress, token: null }
        : { status: 'storage-failed', progress: after.progress, token: null }
    }
    const confirmed = confirmWrite()
    // The write landed but the browser never showed the value again: neither
    // “usada” nor “disponível” can be claimed, so the attempt says so and the
    // next confirmed read finishes the discovery.
    if (!confirmed.ok) return { status: 'unconfirmed', progress: read(), token: null }
    if (confirmed.progress.usedToken === token) return { status: 'used', progress: next, token }
    // Another writer took the record (or cleared it) before the confirmation:
    // its value is the shared truth from now on.
    if (confirmed.progress.usedCityId) return { status: 'already-used', progress: confirmed.progress, token: null }
    return { status: 'storage-failed', progress: confirmed.progress, token: null }
  }

  /**
   * Undoes a spend that this tab just made because its stamp could not be
   * saved. It clears the persisted record only when it still carries our token;
   * any other record (another tab, or a restored copy) is adopted as the truth
   * of this tab instead of being erased.
   */
  const release = (token: string): JokerCardReleaseResult => {
    const truth = readPersisted()
    if (!truth.ok) return { outcome: 'unconfirmed', progress: read() }
    const current = truth.progress
    if (current.usedCityId === null) {
      // Nothing to clear: normalize this tab's view of a refused spend.
      writeJson(storage, JOKER_CARD_KEY, emptyProgress())
      return { outcome: 'released', progress: emptyProgress() }
    }
    if (current.usedToken !== token) {
      writeJson(storage, JOKER_CARD_KEY, current)
      return { outcome: 'not-ours', progress: current }
    }
    const available = emptyProgress()
    if (!writeJson(storage, JOKER_CARD_KEY, available)) {
      // The browser refused the undo: the record stays used, so this tab cannot
      // keep claiming the card came back — neither on screen nor in the export.
      discardPending(JOKER_CARD_KEY)
      const after = readPersisted()
      return { outcome: 'unconfirmed', progress: after.ok ? after.progress : current }
    }
    const confirmed = readPersisted()
    if (confirmed.ok && confirmed.progress.usedCityId === null) return { outcome: 'released', progress: available }
    return { outcome: 'unconfirmed', progress: read() }
  }

  /**
   * The repository keeps no cache: every read goes to storage. The runtime still
   * calls this after a restore, and it stays as the contract for that.
   */
  const reset = (): JokerCardProgress => read()

  return { read, readPersisted, reset, use, release }
}

export type JokerCardRepository = ReturnType<typeof createJokerCardRepository>

export function isJokerCardAvailable(progress: JokerCardProgress): boolean {
  return progress.usedCityId === null
}

export function emptyProgress(): JokerCardProgress {
  return { version: JOKER_CARD_VERSION, usedCityId: null, usedAt: null, usedToken: null }
}

function defaultToken(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function normaliseProgress(value: unknown): JokerCardProgress {
  const item = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  const usedCityId = typeof item.usedCityId === 'string' && item.usedCityId ? item.usedCityId : null
  const usedAt = usedCityId && typeof item.usedAt === 'string' && item.usedAt ? item.usedAt : null
  // Snapshots written before the token existed stay readable: they simply have
  // no undo of their own, which is the conservative side of the rule.
  const usedToken = usedCityId && typeof item.usedToken === 'string' && item.usedToken ? item.usedToken : null
  return { version: JOKER_CARD_VERSION, usedCityId, usedAt, usedToken }
}
