import type { CompetitionFormat } from '../competition'
import type { ContentManifest } from '../content/schema'
import { mediaFromAsset } from '../content/asset-loader'
import { preferredImageUrl } from '../content/image-delivery'
import { decodeMatchPlan, isValidMatchRules, type GameMode, type MatchPlan, type MatchRules } from '../game-core'
import { currentNetworkPolicy, supportsAvif, type NetworkPolicy, type NetworkTier } from './network-policy'

export type PreparationScope =
  | Readonly<{ kind: 'solo'; mode: GameMode; rules: MatchRules; cityPool?: readonly string[] }>
  | Readonly<{ kind: 'competition'; format: CompetitionFormat; mode: GameMode; rules: MatchRules; cityPool?: readonly string[] }>

export type PreparedMatchSession = Readonly<{
  version: 2
  id: string
  buildFingerprint: string
  scopeFingerprint: string
  scope: PreparationScope
  plans: readonly MatchPlan[]
  nextPlanIndex: number
  packageId: string
  estimatedBytes: number
  createdAt: string
}>

export type OfflinePreparationProgress = Readonly<{
  completed: number
  total: number
  transferredBytes: number
  storedBytes: number
}>

export type OfflinePreparationRequest = Readonly<{
  requestKey: string
  estimatedBytes: number
  run(signal: AbortSignal, onProgress: (progress: OfflinePreparationProgress) => void): Promise<PreparedMatchSession>
}>

export type OfflineMatchCoordinator = Readonly<{
  createPreparation(scope: PreparationScope, plans: readonly MatchPlan[]): Promise<OfflinePreparationRequest>
  restore(): Promise<PreparedMatchSession | null>
  find(scope: PreparationScope): Promise<PreparedMatchSession | null>
  takeNext(sessionId: string): MatchPlan
  clear(sessionId: string): void
  getSnapshot(): PreparedMatchSession | null
  subscribe(listener: () => void): () => void
}>

type WorkerPackageRequest = Readonly<{
  profile: 'solo' | 'competition'
  tier: NetworkTier
  urls: readonly string[]
}>

type WorkerPackageQuote = Readonly<{
  packageId: string
  buildFingerprint: string
  estimatedBytes: number
  assetCount: number
}>

export type OfflineWorkerClient = Readonly<{
  currentVersion(): Promise<string>
  quote(request: WorkerPackageRequest): Promise<WorkerPackageQuote>
  prepare(
    request: WorkerPackageRequest & Readonly<{ packageId: string }>,
    signal: AbortSignal,
    onProgress: (progress: OfflinePreparationProgress) => void,
  ): Promise<WorkerPackageQuote>
}>

const PREPARED_MATCH_KEY_V1 = 'minasguess:prepared-match:v1'
const PREPARED_MATCH_KEY = 'minasguess:prepared-match:v2'

export function createOfflineMatchCoordinator(content: ContentManifest, dependencies: Readonly<{
  storage?: Storage | null
  worker?: OfflineWorkerClient
  now?: () => string
  id?: () => string
  networkPolicy?: () => NetworkPolicy
  supportsAvif?: () => Promise<boolean>
}> = {}): OfflineMatchCoordinator {
  const storage = dependencies.storage === undefined ? browserSessionStorage() : dependencies.storage
  const worker = dependencies.worker ?? browserOfflineWorkerClient()
  const listeners = new Set<() => void>()
  storage?.removeItem(PREPARED_MATCH_KEY_V1)
  // Stored sessions remain hidden until the active worker confirms the same build.
  let snapshot: PreparedMatchSession | null = null

  const publish = (next: PreparedMatchSession | null) => {
    snapshot = next
    if (next) storage?.setItem(PREPARED_MATCH_KEY, JSON.stringify(next))
    else storage?.removeItem(PREPARED_MATCH_KEY)
    for (const listener of listeners) listener()
  }

  const restore = async (): Promise<PreparedMatchSession | null> => {
    const stored = decodePreparedSession(storage?.getItem(PREPARED_MATCH_KEY), content)
    if (!stored) {
      publish(null)
      return null
    }
    let currentVersion: string
    try {
      currentVersion = await worker.currentVersion()
    } catch {
      publish(null)
      return null
    }
    if (stored.buildFingerprint !== currentVersion) {
      publish(null)
      return null
    }
    if (stored !== snapshot) publish(stored)
    return stored
  }

  return {
    restore,
    createPreparation: async (scope, plans) => {
      const decodedPlans = plans.map((plan) => decodeMatchPlan(plan, content))
      if (decodedPlans.length === 0 || decodedPlans.some((plan) => plan === null)) {
        throw new Error('Não foi possível planejar esta partida.')
      }
      const policy = dependencies.networkPolicy?.() ?? currentNetworkPolicy()
      const format = await (dependencies.supportsAvif?.() ?? supportsAvif()) ? 'avif' : 'webp'
      const request: WorkerPackageRequest = {
        profile: scope.kind,
        tier: policy.tier,
        urls: contentAssetUrls(content, decodedPlans as readonly MatchPlan[], policy.tier, format),
      }
      const quote = await worker.quote(request)
      const scopeFingerprint = preparationScopeFingerprint(scope)
      return {
        requestKey: scopeFingerprint,
        estimatedBytes: quote.estimatedBytes,
        run: async (signal, onProgress) => {
          await assertStorageCapacity(quote.estimatedBytes)
          const result = await worker.prepare({ ...request, packageId: quote.packageId }, signal, onProgress)
          if (result.packageId !== quote.packageId || result.buildFingerprint !== quote.buildFingerprint) {
            throw new Error('O pacote offline mudou durante a preparação. Tente novamente.')
          }
          const session: PreparedMatchSession = {
            version: 2,
            id: dependencies.id?.() ?? createId(),
            buildFingerprint: result.buildFingerprint,
            scopeFingerprint,
            scope,
            plans: decodedPlans as readonly MatchPlan[],
            nextPlanIndex: 0,
            packageId: result.packageId,
            estimatedBytes: result.estimatedBytes,
            createdAt: dependencies.now?.() ?? new Date().toISOString(),
          }
          publish(session)
          return session
        },
      }
    },
    find: async (scope) => {
      const current = await restore()
      return current?.scopeFingerprint === preparationScopeFingerprint(scope) ? current : null
    },
    takeNext: (sessionId) => {
      const current = decodePreparedSession(storage?.getItem(PREPARED_MATCH_KEY), content)
      if (!current || current.id !== sessionId) throw new Error('A partida preparada não está mais disponível.')
      const plan = current.plans[current.nextPlanIndex]
      if (!plan) throw new Error('A partida preparada não possui outra rodada planejada.')
      const nextIndex = current.nextPlanIndex + 1
      publish(nextIndex >= current.plans.length ? null : { ...current, nextPlanIndex: nextIndex })
      return plan
    },
    clear: (sessionId) => {
      if (snapshot?.id === sessionId) publish(null)
    },
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export function preparationScopeFingerprint(scope: PreparationScope): string {
  const rules = scope.rules
  const fields = [
    scope.kind,
    scope.kind === 'competition' ? scope.format : '-',
    scope.mode,
    rules.roundDurationMs,
    rules.totalDurationMs ?? 'none',
    rules.cityCount,
    rules.maxHints,
    rules.maxImages,
    ...(scope.cityPool ?? []),
  ]
  return fields.join('|')
}

export function decodePreparedSession(raw: string | null | undefined, content: ContentManifest): PreparedMatchSession | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Record<string, unknown>
    const scope = decodePreparationScope(value.scope)
    if (value.version !== 2 || !scope || typeof value.id !== 'string' || !value.id
      || typeof value.buildFingerprint !== 'string' || !value.buildFingerprint.startsWith('minasguess-')
      || typeof value.scopeFingerprint !== 'string' || value.scopeFingerprint !== preparationScopeFingerprint(scope)
      || !Array.isArray(value.plans) || value.plans.length === 0
      || !Number.isInteger(value.nextPlanIndex) || Number(value.nextPlanIndex) < 0 || Number(value.nextPlanIndex) >= value.plans.length
      || typeof value.packageId !== 'string' || !/^[a-f0-9]{64}$/.test(value.packageId)
      || typeof value.estimatedBytes !== 'number' || !Number.isFinite(value.estimatedBytes) || value.estimatedBytes <= 0
      || typeof value.createdAt !== 'string' || Number.isNaN(Date.parse(value.createdAt))) return null
    const plans = value.plans.map((plan) => decodeMatchPlan(plan, content))
    if (plans.some((plan) => plan === null)) return null
    return {
      version: 2,
      id: value.id,
      buildFingerprint: value.buildFingerprint,
      scopeFingerprint: value.scopeFingerprint,
      scope,
      plans: plans as readonly MatchPlan[],
      nextPlanIndex: Number(value.nextPlanIndex),
      packageId: value.packageId,
      estimatedBytes: value.estimatedBytes,
      createdAt: value.createdAt,
    }
  } catch {
    return null
  }
}

function decodePreparationScope(value: unknown): PreparationScope | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const scope = value as Partial<PreparationScope>
  if ((scope.kind !== 'solo' && scope.kind !== 'competition')
    || (scope.mode !== 'classic' && scope.mode !== 'challenge')
    || !scope.rules || !isValidMatchRules(scope.rules)
    || (scope.cityPool !== undefined && (!Array.isArray(scope.cityPool) || !scope.cityPool.every((city) => typeof city === 'string')))) return null
  if (scope.kind === 'competition' && !isCompetitionFormat(scope.format)) return null
  return scope as PreparationScope
}

function contentAssetUrls(
  content: ContentManifest,
  plans: readonly MatchPlan[],
  tier: NetworkTier,
  format: 'avif' | 'webp',
): readonly string[] {
  const preferredWidth = tier === 'constrained' ? 480 : 720
  const urls = new Set<string>()
  for (const plan of plans) {
    for (const [roundIndex, cityId] of plan.cityOrder.entries()) {
      const city = content.cities.find((candidate) => candidate.id === cityId)
      if (!city) throw new Error(`Cidade ausente do catálogo: ${cityId}`)
      const imageIds = new Set(city.imageIds.slice(0, plan.rules.maxImages))
      const initialImageId = city.imageIds[plan.roundPlans[roundIndex]?.initialImageIndex ?? -1]
      if (initialImageId) imageIds.add(initialImageId)
      for (const imageId of imageIds) {
        const asset = content.assets.find((candidate) => candidate.id === imageId)
        if (!asset) throw new Error(`Imagem ausente do catálogo: ${imageId}`)
        urls.add(preferredImageUrl(mediaFromAsset(asset), preferredWidth, format))
      }
    }
  }
  return [...urls].sort()
}

function browserOfflineWorkerClient(): OfflineWorkerClient {
  const call = <T>(message: Record<string, unknown>, signal?: AbortSignal, onProgress?: (progress: OfflinePreparationProgress) => void): Promise<T> => {
    if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller) {
      return Promise.reject(new Error(import.meta.env.DEV
        ? 'A preparação offline fica disponível em npm run build + npm run preview.'
        : 'Este navegador ainda não ativou o modo offline. Recarregue a página e tente novamente.'))
    }
    return new Promise((resolve, reject) => {
      const channel = new MessageChannel()
      const abort = () => channel.port1.postMessage({ type: 'cancel' })
      signal?.addEventListener('abort', abort, { once: true })
      channel.port1.onmessage = (event: MessageEvent) => {
        const response = event.data as Record<string, unknown>
        if (response.type === 'progress') {
          onProgress?.({
            completed: Number(response.completed),
            total: Number(response.total),
            transferredBytes: Number(response.transferredBytes),
            storedBytes: Number(response.storedBytes),
          })
          return
        }
        signal?.removeEventListener('abort', abort)
        channel.port1.close()
        if (response.type === 'error' || response.type === 'cancelled') {
          reject(new Error(response.type === 'cancelled' ? 'Preparação cancelada.' : String(response.message ?? 'Não foi possível preparar a partida.')))
        } else {
          resolve(response as T)
        }
      }
      navigator.serviceWorker.controller!.postMessage(message, [channel.port2])
    })
  }
  return {
    currentVersion: async () => {
      const result = await call<{ type: 'version'; version: string }>({ type: 'GET_OFFLINE_VERSION' })
      return result.version
    },
    quote: async (request) => {
      const result = await call<WorkerPackageQuote & { type: 'quote' }>({ type: 'QUOTE_MATCH', ...request })
      return result
    },
    prepare: async (request, signal, onProgress) => {
      const result = await call<WorkerPackageQuote & { type: 'done' }>({ type: 'PREPARE_MATCH', ...request }, signal, onProgress)
      return result
    },
  }
}

async function assertStorageCapacity(estimatedBytes: number): Promise<void> {
  const estimate = await navigator.storage?.estimate?.()
  if (!estimate || estimate.quota === undefined || estimate.usage === undefined) return
  if (estimate.quota - estimate.usage < estimatedBytes * 1.15) {
    throw new Error('Não há espaço suficiente neste aparelho para preparar a partida.')
  }
}

function isCompetitionFormat(value: unknown): value is CompetitionFormat {
  return value === 'single' || value === 'best-of-3' || value === 'best-of-5' || value === 'best-of-7'
}

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function browserSessionStorage(): Storage | null {
  try { return window.sessionStorage } catch { return null }
}
