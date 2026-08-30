import { describe, expect, it, vi } from 'vitest'
import type { CompetitionFormat } from '../competition'
import manifestJson from '../content/generated/content-manifest.json'
import type { ContentManifest } from '../content/schema'
import { createGameCore, type MatchPlan } from '../game-core'
import { resolveNetworkPolicy } from './network-policy'
import {
  createOfflineMatchCoordinator,
  decodePreparedSession,
  preparationScopeFingerprint,
  type OfflineWorkerClient,
  type PreparationScope,
  type PreparedMatchSession,
} from './offline-match'

const content = manifestJson as ContentManifest
const core = createGameCore(content, { clock: { nowMs: () => 0 }, rng: { next: () => 0.5 } })
const plan = core.plan('classic')
const soloScope: PreparationScope = { kind: 'solo', mode: 'classic', rules: plan.rules }

describe('OfflineMatchCoordinator', () => {
  it('quotes, prepares and consumes the exact v2 session', async () => {
    const storage = memoryStorage()
    const worker = workerClient()
    const coordinator = coordinatorFor(storage, worker)
    const request = await coordinator.createPreparation(soloScope, [plan])
    expect(request.estimatedBytes).toBe(1_234_567)
    expect(worker.quote).toHaveBeenCalledWith(expect.objectContaining({ profile: 'solo', tier: 'normal' }))
    expect((worker.quote as ReturnType<typeof vi.fn>).mock.calls[0]?.[0].urls).toHaveLength(12)

    const session = await request.run(new AbortController().signal, vi.fn())
    expect(session.version).toBe(2)
    expect(coordinator.getSnapshot()?.id).toBe('session-1')
    expect(coordinator.takeNext(session.id)).toEqual(plan)
    expect(coordinator.getSnapshot()).toBeNull()
  })

  it('keeps competition format in the preparation scope', async () => {
    const storage = memoryStorage()
    const worker = workerClient()
    const coordinator = coordinatorFor(storage, worker)
    const single: PreparationScope = { kind: 'competition', format: 'single', mode: 'classic', rules: plan.rules }
    const bestOfThree: PreparationScope = { ...single, format: 'best-of-3' }
    const request = await coordinator.createPreparation(single, [plan, plan])
    await request.run(new AbortController().signal, vi.fn())
    expect(await coordinator.find(single)).not.toBeNull()
    expect(await coordinator.find(bestOfThree)).toBeNull()
    expect(preparationScopeFingerprint(single)).not.toBe(preparationScopeFingerprint(bestOfThree))
  })

  it.each([
    ['single', 2],
    ['best-of-3', 6],
    ['best-of-5', 10],
    ['best-of-7', 14],
  ] satisfies readonly [CompetitionFormat, number][])('consumes every %s plan in deterministic order', async (format, planCount) => {
    const coordinator = coordinatorFor(memoryStorage(), workerClient())
    const scope: PreparationScope = { kind: 'competition', format, mode: 'classic', rules: plan.rules }
    const plans = Array.from({ length: planCount }, () => plan)
    const request = await coordinator.createPreparation(scope, plans)
    const session = await request.run(new AbortController().signal, vi.fn())

    for (let index = 0; index < planCount; index += 1) {
      expect(coordinator.takeNext(session.id)).toEqual(plans[index])
    }
    expect(coordinator.getSnapshot()).toBeNull()
    expect(() => coordinator.takeNext(session.id)).toThrow('não está mais disponível')
  })

  it('never falls back after a prepared session is exhausted', async () => {
    const coordinator = coordinatorFor(memoryStorage(), workerClient())
    const request = await coordinator.createPreparation(soloScope, [plan])
    const session = await request.run(new AbortController().signal, vi.fn())
    coordinator.takeNext(session.id)
    expect(() => coordinator.takeNext(session.id)).toThrow('não está mais disponível')
  })

  it('rejects another build and malformed persisted plans', async () => {
    const storage = memoryStorage()
    const worker = workerClient({ version: 'minasguess-new-build' })
    storage.setItem('minasguess:prepared-match:v2', JSON.stringify(sessionFor(plan)))
    const coordinator = coordinatorFor(storage, worker)
    expect(await coordinator.restore()).toBeNull()
    expect(storage.getItem('minasguess:prepared-match:v2')).toBeNull()

    expect(decodePreparedSession(JSON.stringify({ ...sessionFor(plan), plans: [{ ...plan, cityOrder: [] }] }), content)).toBeNull()
  })

  it('does not expose a stored session before the active worker validates its build', async () => {
    const storage = memoryStorage()
    storage.setItem('minasguess:prepared-match:v2', JSON.stringify(sessionFor(plan)))
    const coordinator = coordinatorFor(storage, workerClient())
    expect(coordinator.getSnapshot()).toBeNull()
    await expect(coordinator.restore()).resolves.toMatchObject({ id: 'session-1' })
    expect(coordinator.getSnapshot()?.id).toBe('session-1')
  })

  it('keeps the previous complete session when replacement preparation fails', async () => {
    const storage = memoryStorage()
    const worker = workerClient()
    const coordinator = coordinatorFor(storage, worker)
    const first = await coordinator.createPreparation(soloScope, [plan])
    await first.run(new AbortController().signal, vi.fn())
    vi.mocked(worker.prepare).mockRejectedValueOnce(new Error('download failed'))

    const replacement = await coordinator.createPreparation(soloScope, [plan])
    await expect(replacement.run(new AbortController().signal, vi.fn())).rejects.toThrow('download failed')
    expect(coordinator.getSnapshot()?.id).toBe('session-1')
    expect(storage.getItem('minasguess:prepared-match:v2')).not.toBeNull()
  })

  it('removes only the obsolete v1 descriptor', () => {
    const storage = memoryStorage()
    storage.setItem('minasguess:prepared-match:v1', '{}')
    storage.setItem('unrelated-progress', 'keep')
    coordinatorFor(storage, workerClient())
    expect(storage.getItem('minasguess:prepared-match:v1')).toBeNull()
    expect(storage.getItem('unrelated-progress')).toBe('keep')
  })

  it('fails before preparation when storage is insufficient', async () => {
    const previous = Object.getOwnPropertyDescriptor(navigator, 'storage')
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { estimate: async () => ({ quota: 1_000, usage: 900 }) },
    })
    try {
      const worker = workerClient()
      const coordinator = coordinatorFor(memoryStorage(), worker)
      const request = await coordinator.createPreparation(soloScope, [plan])
      await expect(request.run(new AbortController().signal, vi.fn())).rejects.toThrow('Não há espaço suficiente')
      expect(worker.prepare).not.toHaveBeenCalled()
    } finally {
      if (previous) Object.defineProperty(navigator, 'storage', previous)
      else Reflect.deleteProperty(navigator, 'storage')
    }
  })
})

function coordinatorFor(storage: Storage, worker: OfflineWorkerClient) {
  return createOfflineMatchCoordinator(content, {
    storage,
    worker,
    id: () => 'session-1',
    now: () => '2026-08-30T12:00:00.000Z',
    networkPolicy: () => resolveNetworkPolicy(),
    supportsAvif: async () => true,
  })
}

function workerClient({ version = 'minasguess-build-1' } = {}): OfflineWorkerClient {
  const quote = vi.fn(async () => ({ packageId: 'a'.repeat(64), buildFingerprint: version, estimatedBytes: 1_234_567, assetCount: 20 }))
  return {
    currentVersion: vi.fn(async () => version),
    quote,
    prepare: vi.fn(async (_request, _signal, onProgress) => {
      onProgress({ completed: 20, total: 20, transferredBytes: 900_000, storedBytes: 1_234_567 })
      return { packageId: 'a'.repeat(64), buildFingerprint: version, estimatedBytes: 1_234_567, assetCount: 20 }
    }),
  }
}

function sessionFor(matchPlan: MatchPlan): PreparedMatchSession {
  return {
    version: 2,
    id: 'session-1',
    buildFingerprint: 'minasguess-build-1',
    scopeFingerprint: preparationScopeFingerprint(soloScope),
    scope: soloScope,
    plans: [matchPlan],
    nextPlanIndex: 0,
    packageId: 'a'.repeat(64),
    estimatedBytes: 1_234_567,
    createdAt: '2026-08-30T12:00:00.000Z',
  }
}

function memoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() { return values.size },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => { values.delete(key) },
    setItem: (key, value) => { values.set(key, value) },
  }
}
