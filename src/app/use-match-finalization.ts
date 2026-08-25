import { useCallback, useEffect, useRef, useState } from 'react'
import type { GameResult, GameState } from '../game-core'
import { isResultState } from './routes'
import { finishMatch } from './commands/finish-match'
import type { AppRuntime } from './runtime'
import type { CompetitionUi } from './use-competition-flow'

export type FinishOutput = ReturnType<typeof finishMatch>

type MatchResultPolicy = Readonly<{
  skipRanking: boolean
  rankingStorageKey: string | null
}>

type MatchFinalizationOptions = Readonly<{
  state: GameState
  runtime: AppRuntime
  competition: CompetitionUi
  suppressPersistence: boolean
  cinematicResult: boolean
  resumedResult: boolean
  initialResultId: string | null
  getResultPolicy: () => MatchResultPolicy
  onProgress: (output: FinishOutput) => void
  onCompetitionResult: (result: GameResult) => void
}>

export function useMatchFinalization({
  state,
  runtime,
  competition,
  suppressPersistence,
  cinematicResult,
  resumedResult,
  initialResultId,
  getResultPolicy,
  onProgress,
  onCompetitionResult,
}: MatchFinalizationOptions) {
  const [finishOutput, setFinishOutput] = useState<FinishOutput | null>(null)
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(initialResultId)
  const [resultBoardShown, setResultBoardShown] = useState(resumedResult)
  const resultIdRef = useRef<string | null>(initialResultId)
  const finalizedResultIdRef = useRef<string | null>(null)
  const resumedResultRef = useRef(resumedResult)
  const pendingResultCueRef = useRef<Readonly<{
    cue: 'suspenseDefeat' | 'finalVictory' | 'finalDefeat'
    cueId: string
  }> | null>(null)
  const resultBoardShownRef = useRef(resumedResult)
  const wasResultRef = useRef(isResultState(state))

  const reset = useCallback(() => {
    resultIdRef.current = null
    finalizedResultIdRef.current = null
    pendingResultCueRef.current = null
    resumedResultRef.current = false
    resultBoardShownRef.current = false
    setResultBoardShown(false)
    setCurrentAttemptId(null)
    setFinishOutput(null)
  }, [])

  const consumePendingResultCue = useCallback(() => {
    const pending = pendingResultCueRef.current
    if (!pending) return
    pendingResultCueRef.current = null
    void runtime.audio.playCue(pending.cue, pending.cueId)
  }, [runtime])

  const playDeferredResultCue = useCallback(() => {
    resultBoardShownRef.current = true
    setResultBoardShown(true)
    consumePendingResultCue()
  }, [consumePendingResultCue])

  useEffect(() => {
    const isResult = isResultState(state)
    if (wasResultRef.current && !isResult) reset()
    wasResultRef.current = isResult
  }, [reset, state])

  useEffect(() => {
    if (!isResultState(state)) return
    const resultId = resultIdRef.current ?? runtime.resultId()
    resultIdRef.current = resultId
    setCurrentAttemptId(resultId)
    if (finalizedResultIdRef.current === resultId) return

    const inCompetitionPlaying = competition?.kind === 'active'
      && competition.state.phase === 'playing'
    const resultPolicy = getResultPolicy()
    const output = finishMatch({
      result: state.result,
      resultId,
      date: runtime.date(),
      content: runtime.content,
      storage: suppressPersistence ? null : runtime.storage,
      travel: runtime.travel,
      achievements: runtime.achievements,
      replayProfile: runtime.replayProfile,
      secrets: runtime.secrets,
      fetimonCount: runtime.fetimons.read().foundIds.length,
      suppressEffects: suppressPersistence,
      skipRanking: inCompetitionPlaying || resultPolicy.skipRanking,
      skipReplayProfile: inCompetitionPlaying,
      rankingStorageKey: resultPolicy.rankingStorageKey ?? undefined,
    })
    setFinishOutput(output)
    onProgress(output)

    if (output.resultCue && !resumedResultRef.current) {
      const pendingCue = { cue: output.resultCue, cueId: `result:${resultId}` } as const
      const shouldDeferCue = cinematicResult && !inCompetitionPlaying
      if (shouldDeferCue && !resultBoardShownRef.current) {
        pendingResultCueRef.current = pendingCue
      } else {
        void runtime.audio.playCue(pendingCue.cue, pendingCue.cueId)
      }
    }

    if (inCompetitionPlaying) onCompetitionResult(state.result)

    // Keep retries possible when one of the side effects above throws in StrictMode.
    finalizedResultIdRef.current = resultId
    resumedResultRef.current = false
  }, [cinematicResult, competition, getResultPolicy, onCompetitionResult, onProgress, runtime, state, suppressPersistence])

  return {
    finishOutput,
    currentAttemptId,
    resultBoardShown,
    reset,
    consumePendingResultCue,
    playDeferredResultCue,
  } as const
}
