import { useEffect, useRef } from 'react'
import { currentNetworkPolicy, supportsAvif, useNetworkPolicy } from './network-policy'
import { prefetchNextLikelyClue } from '../content/asset-loader'
import type { ImagePrefetchRequest } from '../content/asset-loader'
import type { ContentManifest } from '../content/schema'
import type { GameEvent, GameState } from '../game-core'
import { isRoundState } from './routes'
import type { AppRuntime } from './runtime'
import type { UserCue } from './use-user-audio'

type RoundRuntimeInput = Readonly<{
  state: GameState
  runtime: Pick<AppRuntime, 'clock' | 'content'>
  dispatch(event: GameEvent): GameState
  userCue: UserCue
  readyClueAssetId?: string | null
}>

const MAX_TICK_DELAY_MS = 120

function nextTickDelayMs(state: Extract<GameState, { phase: 'active-round' | 'answered-feedback' }>): number {
  const deadlines = [MAX_TICK_DELAY_MS]
  if (state.phase === 'active-round') deadlines.push(state.roundRemainingMs)
  const freezesChallengeTotal = state.phase === 'answered-feedback'
    && state.roundIndex === state.cityOrder.length - 1
  if (state.totalRemainingMs !== null && !freezesChallengeTotal) deadlines.push(state.totalRemainingMs)
  if (state.phase === 'answered-feedback' && state.continueAvailableAtMs > state.nowMs) {
    deadlines.push(state.continueAvailableAtMs - state.nowMs)
  }
  return Math.max(1, Math.min(...deadlines.filter((delay) => delay > 0)))
}

function preloadImage(request: ImagePrefetchRequest): void {
  const image = new Image()
  image.fetchPriority = 'low'
  image.sizes = request.sizes
  image.srcset = request.srcSet
  image.src = request.src
}

/** Owns the active-round clock, timeout transition cue, and next-clue prefetch. */
export function useRoundRuntime({ state, runtime, dispatch, userCue, readyClueAssetId = null }: RoundRuntimeInput): void {
  const previousPhaseRef = useRef<GameState['phase'] | null>(null)
  const lastTickMsRef = useRef<number | null>(null)
  const stateRef = useRef(state)
  const roundActive = isRoundState(state)
  const networkPolicy = useNetworkPolicy()
  const currentClueAssetId = roundActive
    ? runtime.content.cities.find((city) => city.id === state.cityOrder[state.roundIndex])?.imageIds[state.imageIndex]
    : undefined
  const prefetchCityId = roundActive ? state.cityOrder[state.roundIndex + 1] : undefined
  const prefetchImageIndex = roundActive
    ? state.roundPlans[state.roundIndex + 1]?.initialImageIndex ?? 0
    : 0

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    if (!roundActive) {
      lastTickMsRef.current = null
      return
    }
    lastTickMsRef.current ??= runtime.clock.nowMs()
    let timerId: number | undefined
    let cancelled = false

    const schedule = (current: GameState) => {
      if (cancelled || !isRoundState(current)) return
      timerId = window.setTimeout(runTick, nextTickDelayMs(current))
    }
    const runTick = () => {
      if (cancelled) return
      const nowMs = runtime.clock.nowMs()
      const previousMs = lastTickMsRef.current ?? nowMs
      const deltaMs = nowMs - previousMs
      let current = stateRef.current
      if (deltaMs > 0) {
        lastTickMsRef.current = nowMs
        current = dispatch({ type: 'tick', deltaMs, atMs: nowMs })
      }
      schedule(current)
    }

    schedule(stateRef.current)
    return () => {
      cancelled = true
      if (timerId !== undefined) window.clearTimeout(timerId)
    }
  }, [dispatch, roundActive, runtime.clock])

  useEffect(() => {
    const previousPhase = previousPhaseRef.current
    if (previousPhase === 'active-round' && state.phase === 'answered-feedback' && state.outcome === null) {
      userCue('suspenseDefeat', `round-timeout:${state.roundIndex}`)
    }
    previousPhaseRef.current = state.phase
  }, [state, userCue])

  useEffect(() => {
    if (!prefetchCityId || readyClueAssetId !== currentClueAssetId) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      void supportsAvif().then((avif) => {
        if (cancelled) return
        prefetchNextLikelyClue(runtime.content, prefetchCityId, {
          preload: preloadImage,
        }, prefetchImageIndex, networkPolicy.imageWidthCap, avif ? 'avif' : 'webp')
      })
    }, networkPolicy.speculativeDelayMs)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [currentClueAssetId, networkPolicy, prefetchCityId, prefetchImageIndex, readyClueAssetId, runtime.content])
}

export function prefetchFirstPlannedClue(content: ContentManifest, state: GameState): void {
  if (state.phase !== 'active-round') return
  const cityId = state.cityOrder[0]
  if (!cityId) return
  void supportsAvif().then((avif) => prefetchNextLikelyClue(content, cityId, {
    preload: preloadImage,
  }, state.roundPlans[0]?.initialImageIndex ?? 0, currentNetworkPolicy().imageWidthCap, avif ? 'avif' : 'webp'))
}
