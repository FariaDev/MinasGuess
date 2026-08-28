import { useCallback, useEffect, useRef, useState, type ComponentProps } from 'react'
import { ResultCarimbo } from './ResultCarimbo'
import { PostMatchJourney } from './PostMatchJourney'
import { buildPostMatchJourney } from './post-match-journey-data'

type ResultProps = ComponentProps<typeof ResultCarimbo>

export function ResultExperience({
  cinematic,
  onResultBoardShown,
  onJourneyContinue,
  currentAttemptId,
  journeyPreview = false,
  ...resultProps
}: Readonly<ResultProps & {
  /** False for preview and competition; solo modes use the journey. */
  cinematic: boolean
  onResultBoardShown?: () => void
  /** Fires in the same turn as Pular/auto-end so the result cue can use the click gesture. */
  onJourneyContinue?: () => void
  /** Identifies the current attempt in the journey and in the Carimbo ranking. */
  currentAttemptId?: string | null
  /** DEV-only review route: plays the journey while Result remains non-persistent. */
  journeyPreview?: boolean
}>) {
  const shouldPlayJourney = cinematic && (!resultProps.previewMode || journeyPreview)
  const [stage, setStage] = useState<'journey' | 'standard-result'>(() => (
    shouldPlayJourney ? 'journey' : 'standard-result'
  ))
  const boardNotifiedRef = useRef(false)
  const resultHeadingRef = useRef<HTMLHeadingElement>(null)
  const showStandardResult = useCallback(() => {
    onJourneyContinue?.()
    setStage('standard-result')
  }, [onJourneyContinue])

  useEffect(() => {
    if (!shouldPlayJourney || stage !== 'standard-result' || boardNotifiedRef.current) return
    boardNotifiedRef.current = true
    resultHeadingRef.current?.focus()
    onResultBoardShown?.()
  }, [onResultBoardShown, shouldPlayJourney, stage])

  if (stage === 'journey') {
    return <PostMatchJourney
      model={buildPostMatchJourney({
        result: resultProps.state.result,
        ranking: resultProps.ranking,
        content: resultProps.content,
        currentAttemptId: currentAttemptId ?? null,
      })}
      overviewHoldMs={journeyPreview ? 6_000 : undefined}
      onContinue={showStandardResult}
    />
  }

  return <ResultCarimbo
    {...resultProps}
    currentAttemptId={currentAttemptId ?? null}
    headingRef={shouldPlayJourney ? resultHeadingRef : undefined}
  />
}
