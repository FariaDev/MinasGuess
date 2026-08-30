import { useCallback, useEffect, useRef, useState } from 'react'
import {
  advanceFromLegSummary,
  advanceFromMatchSummary,
  beginPlaying,
  createCompetition,
  recordLeg,
  type CompetitionSetup,
  type CompetitionState,
} from '../competition'
import type { GameResult, GameState } from '../game-core'
import { prefetchFirstPlannedClue } from './use-round-runtime'
import type { AppRuntime } from './runtime'
import type { UserCue } from './use-user-audio'
import type { OfflineMatchCoordinator } from './offline-match'

export type CompetitionUi =
  | null
  | Readonly<{ kind: 'setup' }>
  | Readonly<{ kind: 'active'; state: CompetitionState; preparedSessionId?: string; preparedError?: string }>

export type ResultPolicy = Readonly<{
  skipRanking: boolean
  rankingStorageKey: string | null
  cinematicResult: boolean
}>

type CompetitionFlowOptions = Readonly<{
  runtime: Pick<AppRuntime, 'content' | 'session'>
  userCue: UserCue
  enablePersistence: () => void
  resetMatchCollectibles: () => void
  configureResult: (policy: ResultPolicy) => void
  closeCustomSetup: () => void
  commitGameState: (next: GameState) => void
  offlineCoordinator: Pick<OfflineMatchCoordinator, 'takeNext' | 'clear'>
}>

export function useCompetitionFlow({
  runtime,
  userCue,
  enablePersistence,
  resetMatchCollectibles,
  configureResult,
  closeCustomSetup,
  commitGameState,
  offlineCoordinator,
}: CompetitionFlowOptions) {
  const [competition, setCompetition] = useState<CompetitionUi>(null)
  const competitionRef = useRef<CompetitionUi>(null)

  useEffect(() => {
    competitionRef.current = competition
  }, [competition])

  const clear = useCallback(() => {
    const current = competitionRef.current
    if (current?.kind === 'active' && current.preparedSessionId) offlineCoordinator.clear(current.preparedSessionId)
    setCompetition(null)
  }, [offlineCoordinator])

  const openSetup = useCallback(() => {
    enablePersistence()
    closeCustomSetup()
    userCue('click', 'navigation:competition-setup')
    setCompetition({ kind: 'setup' })
  }, [closeCustomSetup, enablePersistence, userCue])

  const confirmSetup = useCallback((setup: CompetitionSetup, preparedSessionId?: string) => {
    enablePersistence()
    closeCustomSetup()
    configureResult({ skipRanking: true, rankingStorageKey: null, cinematicResult: false })
    userCue('transition', 'competition:confirm-setup')
    setCompetition({ kind: 'active', state: createCompetition(setup), ...(preparedSessionId ? { preparedSessionId } : {}) })
  }, [closeCustomSetup, configureResult, enablePersistence, userCue])

  const startTurn = useCallback(() => {
    const active = competitionRef.current
    if (active?.kind !== 'active' || active.state.phase !== 'handoff') return
    enablePersistence()
    resetMatchCollectibles()
    configureResult({ skipRanking: true, rankingStorageKey: null, cinematicResult: false })
    const nextCompetition = beginPlaying(active.state)
    runtime.session.home()
    let next: GameState
    if (active.preparedSessionId) {
      try {
        next = runtime.session.startPlanned(offlineCoordinator.takeNext(active.preparedSessionId))
      } catch (error) {
        setCompetition({
          ...active,
          preparedError: error instanceof Error ? error.message : 'A partida preparada não pôde continuar.',
        })
        return
      }
    } else {
      next = runtime.session.startIndependent(
        nextCompetition.setup.rulesMode,
        nextCompetition.setup.rules,
        nextCompetition.setup.cityPool,
      )
    }
    prefetchFirstPlannedClue(runtime.content, next)
    if (next.phase !== 'active-round') {
      commitGameState(runtime.session.home())
      return
    }
    setCompetition({ kind: 'active', state: nextCompetition, ...(active.preparedSessionId ? { preparedSessionId: active.preparedSessionId } : {}) })
    userCue('transition', `competition:turn:${nextCompetition.currentPlayer}`)
    commitGameState(next)
  }, [commitGameState, configureResult, enablePersistence, offlineCoordinator, resetMatchCollectibles, runtime, userCue])

  const continueSummary = useCallback(() => {
    const active = competitionRef.current
    if (active?.kind !== 'active') return
    if (active.state.phase === 'leg-summary') {
      setCompetition({ kind: 'active', state: advanceFromLegSummary(active.state) })
      return
    }
    if (active.state.phase === 'match-summary') {
      setCompetition({ kind: 'active', state: advanceFromMatchSummary(active.state) })
    }
  }, [])

  const replay = useCallback(() => {
    const active = competitionRef.current
    if (active?.kind !== 'active') return
    enablePersistence()
    resetMatchCollectibles()
    const nextHome = runtime.session.home()
    if (active.preparedSessionId) offlineCoordinator.clear(active.preparedSessionId)
    setCompetition({ kind: 'active', state: createCompetition(active.state.setup) })
    commitGameState(nextHome)
  }, [commitGameState, enablePersistence, offlineCoordinator, resetMatchCollectibles, runtime])

  const recordResult = useCallback((result: GameResult) => {
    const active = competitionRef.current
    if (active?.kind !== 'active' || active.state.phase !== 'playing') return
    const nextCompetition = recordLeg(active.state, result)
    if (active.preparedSessionId && nextCompetition.champion !== null) offlineCoordinator.clear(active.preparedSessionId)
    setCompetition({
      kind: 'active',
      state: nextCompetition === active.state
        ? { ...active.state, phase: 'handoff' }
        : nextCompetition,
      ...(active.preparedSessionId && nextCompetition.champion === null ? { preparedSessionId: active.preparedSessionId } : {}),
    })
  }, [offlineCoordinator])

  return {
    competition,
    activeCompetition: competition?.kind === 'active' ? competition.state : null,
    clear,
    closeSetup: clear,
    openSetup,
    confirmSetup,
    startTurn,
    continueSummary,
    replay,
    recordResult,
  } as const
}
