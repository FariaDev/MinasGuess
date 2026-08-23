import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { currentClueMedia } from '../content/asset-loader'
import { FETIMONS, fetimonById, type FetimonId } from '../collectibles/catalog'
import type { FetimonDiscoveryFeedback, UnlockedSecretFeedback } from '../collectibles/fetimon-feedback'
import { shouldGrantFetimonFreeHint } from '../collectibles/fetimon-reward'
import {
  advanceFromLegSummary,
  advanceFromMatchSummary,
  beginPlaying,
  createCompetition,
  recordLeg,
  type CompetitionSetup as CompetitionSetupValue,
  type CompetitionState,
} from '../competition'
import { canApplyFetimonFreeHint, currentCity } from '../game-core'
import type { GameEvent, GameMode, GameState } from '../game-core'
import { finishMatch } from './commands/finish-match'
import { createProgressBackupCommands } from './commands/progress-backup'
import { customRankingStorageKey } from '../persistence/ranking'
import { createReviewResult } from './session'
import type { CustomSetupValue } from '../screens/CustomSetup'
import { Home } from '../screens/Home'
import { ModeSelection } from '../screens/ModeSelection'
import type { ModeSelectionChoice } from '../screens/mode-copy'
import { Quiz } from '../screens/Quiz'
import { ScreenShell } from '../screens/ScreenShell'
import type { MatchRules } from '../game-core'
import { isResultState, isRoundState, screenForGameState, screenFromSearch } from './routes'
import { appContent, createAppRuntime, type AppDependencies, type AppRuntime } from './runtime'
import { prefetchFirstPlannedClue, useRoundRuntime } from './use-round-runtime'
import { useUserAudio } from './use-user-audio'
import {
  LazyCollection,
  LazyCompetitionHandoff,
  LazyCompetitionSetup,
  LazyCompetitionSummary,
  LazyCredits,
  LazyCustomSetup,
  LazyResultExperience,
  preloadResultExperience,
} from './lazy-screens'
import styles from './App.module.css'

export type { AppDependencies } from './runtime'

type CompetitionUi =
  | null
  | Readonly<{ kind: 'setup' }>
  | Readonly<{ kind: 'active'; state: CompetitionState }>

type CustomUi = null | 'setup'

type InformationalScreen = 'credits' | 'collection' | null

type SetupPrototypeRoute = Readonly<{
  target: 'competition' | 'custom'
  variant: 'tabletop' | 'ticket' | 'studio'
}>

export type ResultPrototypeRoute = Readonly<{
  variant: 'folha' | 'carimbo' | 'rota'
  state: 'perfect' | 'mixed' | 'timeout' | 'challenge'
}>

export type CollectionPrototypeRoute = Readonly<{
  variant: 'album' | 'destaque' | 'ritmos'
  state: 'vazio' | 'em-rota' | 'avancado' | 'real'
}>

const LazySetupPrototype = import.meta.env.DEV
  ? lazy(async () => ({
    default: (await import('../screens/setup-prototype/SetupPrototype')).SetupPrototype,
  }))
  : null

const LazyResultPrototype = import.meta.env.DEV
  ? lazy(async () => ({
    default: (await import('../screens/result-prototype/ResultPrototype')).ResultPrototype,
  }))
  : null

const LazyCollectionPrototype = import.meta.env.DEV
  ? lazy(async () => ({
    default: (await import('../screens/collection-prototype/CollectionPrototype')).CollectionPrototype,
  }))
  : null

const content = appContent
const featureClueSelection = [
  ['pocos-de-caldas', 0],
  ['pocos-de-caldas', 1],
  ['capitolio', 0],
  ['sao-thome-das-letras', 0],
] as const
const featureClues = featureClueSelection.map(([cityId, imageIndex]) => currentClueMedia(content, cityId, imageIndex))

type FinishOutput = ReturnType<typeof finishMatch>

export function App({ dependencies = {} }: Readonly<{ dependencies?: AppDependencies }>) {
  const [runtime] = useState(() => createAppRuntime(dependencies))
  const [gameState, setGameState] = useState<GameState>(() => initialState(runtime))
  const [informationalScreen, setInformationalScreen] = useState<InformationalScreen>(() => {
    const route = screenFromSearch(window.location.search)
    return route === 'credits' || route === 'collection' ? route : null
  })
  // Deep-link review (?screen=quiz|result) must not write ranking/collections until the player leaves preview.
  const [suppressPersistence, setSuppressPersistence] = useState(() => {
    const route = screenFromSearch(window.location.search)
    return route === 'quiz' || route === 'result'
  })
  const [finishOutput, setFinishOutput] = useState<FinishOutput | null>(null)
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(null)
  const [fetimonProgress, setFetimonProgress] = useState(() => runtime.fetimons.read())
  const [travelProgress, setTravelProgress] = useState(() => runtime.travel.read())
  const [achievementProgress, setAchievementProgress] = useState(() => runtime.achievements.read())
  const [secretsProgress, setSecretsProgress] = useState(() => {
    // Deep-link ?screen=collection: silent catch-up before first paint.
    if (screenFromSearch(window.location.search) !== 'collection') return runtime.secrets.read()
    const fetimons = runtime.fetimons.read()
    const travel = runtime.travel.read()
    return runtime.secrets.syncCollections({
      discoveredCount: Object.keys(travel.discoveredCities).length,
      fetimonCount: fetimons.foundIds.length,
    }).progress
  })
  // Image ids where a Fetimon was clicked this match (re-meetings stay visible, locked until the round advances).
  const [fetimonCaughtImageIds, setFetimonCaughtImageIds] = useState<readonly string[]>([])
  /** Fetimon taps in this match — shown on the Result screen (reencontro conta). */
  const [matchFetimonFinds, setMatchFetimonFinds] = useState<readonly {
    id: FetimonId
    isNew: boolean
    freeHint: boolean
  }[]>([])
  /** Secrets unlocked during this match (mid-round + finish) — Result screen. */
  const [matchUnlockedSecrets, setMatchUnlockedSecrets] = useState<readonly {
    id: string
    title: string
  }[]>([])
  /** Bumps only when a free hint is actually applied — opens the hint sheet in Quiz. */
  const [hintGiftToken, setHintGiftToken] = useState(0)
  const [competition, setCompetition] = useState<CompetitionUi>(null)
  const [customUi, setCustomUi] = useState<CustomUi>(null)
  const resultIdRef = useRef<string | null>(null)
  const finalizedResultIdRef = useRef<string | null>(null)
  const competitionRef = useRef<CompetitionUi>(null)
  /** Ranking stays off only for competition legs. */
  const skipRankingRef = useRef(false)
  /** Personalizado solo ranks only against matches with the same rules. */
  const rankingStorageKeyRef = useRef<string | null>(null)
  /** Competition legs bypass the cinematic result; solo matches keep the journey. */
  const [cinematicResult, setCinematicResult] = useState(true)
  const pendingResultCueRef = useRef<Readonly<{
    cue: 'suspenseDefeat' | 'finalVictory' | 'finalDefeat'
    cueId: string
  }> | null>(null)
  const resultBoardShownRef = useRef(false)
  const [resultBoardShown, setResultBoardShown] = useState(false)
  const userCue = useUserAudio(runtime.audio)
  const [backupCommands] = useState(() => createProgressBackupCommands(runtime.storage))
  const setupPrototype = setupPrototypeFromSearch(window.location.search)
  const resultPrototype = resultPrototypeFromSearch(window.location.search)
  const collectionPrototype = collectionPrototypeFromSearch(window.location.search)

  const updateUrlFor = useCallback((state: GameState) => {
    const screen = screenForGameState(state)
    window.history.replaceState({}, '', `?screen=${screen}`)
  }, [])

  const dispatch = useCallback((event: GameEvent): GameState => {
    const next = runtime.session.dispatch(event)
    setGameState(next)
    updateUrlFor(next)
    return next
  }, [runtime, updateUrlFor])

  useRoundRuntime({ state: gameState, runtime, dispatch, userCue })

  const shouldPreloadResult = isRoundState(gameState)
  useEffect(() => {
    if (shouldPreloadResult) preloadResultExperience()
  }, [shouldPreloadResult])

  const enablePersistence = useCallback(() => {
    setSuppressPersistence(false)
  }, [])

  const resetMatchCollectibles = useCallback(() => {
    setFetimonCaughtImageIds([])
    setMatchFetimonFinds([])
    setMatchUnlockedSecrets([])
    setHintGiftToken(0)
  }, [])

  const appendMatchSecrets = useCallback((unlocked: readonly { id: string; title: string }[]) => {
    if (unlocked.length === 0) return
    setMatchUnlockedSecrets((current) => {
      const seen = new Set(current.map((item) => item.id))
      const next = [...current]
      for (const item of unlocked) {
        if (seen.has(item.id)) continue
        seen.add(item.id)
        next.push({ id: item.id, title: item.title })
      }
      return next
    })
  }, [])

  const resetResultTracking = useCallback(() => {
    resultIdRef.current = null
    finalizedResultIdRef.current = null
    pendingResultCueRef.current = null
    resultBoardShownRef.current = false
    setResultBoardShown(false)
    setCurrentAttemptId(null)
    setFinishOutput(null)
  }, [])

  const startMode = useCallback((mode: GameMode, rules?: MatchRules, options?: Readonly<{
    skipRanking?: boolean
    cinematicResult?: boolean
    rankingStorageKey?: string
  }>) => {
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    skipRankingRef.current = options?.skipRanking === true
    rankingStorageKeyRef.current = options?.rankingStorageKey ?? null
    setCinematicResult(options?.cinematicResult !== false)
    setCustomUi(null)
    userCue('transition', `start:${mode}`)
    const next = runtime.session.start(mode, rules)
    prefetchFirstPlannedClue(runtime.content, next)
    setGameState(next)
    updateUrlFor(next)
  }, [enablePersistence, resetMatchCollectibles, resetResultTracking, runtime, updateUrlFor, userCue])

  const goHome = useCallback(() => {
    setInformationalScreen(null)
    setCompetition(null)
    setCustomUi(null)
    skipRankingRef.current = false
    rankingStorageKeyRef.current = null
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    const next = runtime.session.home()
    setGameState(next)
    updateUrlFor(next)
  }, [enablePersistence, resetMatchCollectibles, resetResultTracking, runtime, updateUrlFor])

  const replay = useCallback(() => {
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    userCue('click', 'result:replay')
    const next = runtime.session.replay()
    prefetchFirstPlannedClue(runtime.content, next)
    setGameState(next)
    updateUrlFor(next)
  }, [enablePersistence, resetMatchCollectibles, resetResultTracking, runtime, updateUrlFor, userCue])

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
    competitionRef.current = competition
  }, [competition])

  useEffect(() => {
    if (!isResultState(gameState)) return
    const resultId = resultIdRef.current ?? runtime.resultId()
    resultIdRef.current = resultId
    setCurrentAttemptId(resultId)
    if (finalizedResultIdRef.current === resultId) return

    const activeCompetition = competitionRef.current
    const inCompetitionPlaying = activeCompetition?.kind === 'active'
      && activeCompetition.state.phase === 'playing'

    const output = finishMatch({
      result: gameState.result,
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
      skipRanking: inCompetitionPlaying || skipRankingRef.current,
      skipReplayProfile: inCompetitionPlaying,
      rankingStorageKey: rankingStorageKeyRef.current ?? undefined,
    })
    setFinishOutput(output)
    if (output.secretsProgress) setSecretsProgress(output.secretsProgress)
    appendMatchSecrets(output.newlyUnlockedSecrets.map((item) => ({ id: item.id, title: item.title })))
    if (output.resultCue) {
      const pendingCue = { cue: output.resultCue, cueId: `result:${resultId}` } as const
      const shouldDeferCue = cinematicResult && !inCompetitionPlaying
      if (shouldDeferCue && !resultBoardShownRef.current) {
        pendingResultCueRef.current = pendingCue
      } else {
        void runtime.audio.playCue(pendingCue.cue, pendingCue.cueId)
      }
    }
    if (output.travelProgress) setTravelProgress(output.travelProgress)
    if (output.achievements) setAchievementProgress(output.achievements)

    if (inCompetitionPlaying && activeCompetition.kind === 'active') {
      const nextCompetition = recordLeg(activeCompetition.state, gameState.result)
      if (nextCompetition === activeCompetition.state) {
        // recordLeg no-op (orphan/duplicate) — leave playing shell; return to handoff.
        setCompetition({
          kind: 'active',
          state: { ...activeCompetition.state, phase: 'handoff' },
        })
      } else {
        setCompetition({ kind: 'active', state: nextCompetition })
      }
    }

    // Mark finalized only after side effects succeed so StrictMode can retry after a throw.
    finalizedResultIdRef.current = resultId
  }, [appendMatchSecrets, cinematicResult, gameState, runtime, suppressPersistence])

  const refreshCollectionState = useCallback(() => {
    const fetimons = runtime.fetimons.read()
    const travel = runtime.travel.read()
    // Silent catch-up for passport/Fetimon secrets from progress already on this browser.
    const synced = runtime.secrets.syncCollections({
      discoveredCount: Object.keys(travel.discoveredCities).length,
      fetimonCount: fetimons.foundIds.length,
    })
    setFetimonProgress(fetimons)
    setAchievementProgress(runtime.achievements.read())
    setTravelProgress(travel)
    setSecretsProgress(synced.progress)
  }, [runtime])

  const handleBackupRestore = useCallback(async (file: File) => {
    const result = await backupCommands.restoreFromFile(file)
    if (result.ok) refreshCollectionState()
    return result
  }, [backupCommands, refreshCollectionState])

  const collectionBackup = backupCommands.available
    ? { onExport: backupCommands.downloadBackup, onRestoreFile: handleBackupRestore }
    : undefined

  const currentScreen = informationalScreen ?? (
    competition?.kind === 'setup'
      || customUi === 'setup'
      || (competition?.kind === 'active' && competition.state.phase !== 'playing')
      ? 'modes'
      : screenForGameState(gameState)
  )
  const openModeSelection = () => {
    enablePersistence()
    resetResultTracking()
    setCompetition(null)
    setCustomUi(null)
    skipRankingRef.current = false
    rankingStorageKeyRef.current = null
    userCue('click', 'navigation:mode-selection')
    dispatch({ type: 'open-mode-selection' })
  }
  const handleModeSelect = (choice: ModeSelectionChoice) => {
    if (choice === 'competition') {
      enablePersistence()
      setCustomUi(null)
      userCue('click', 'navigation:competition-setup')
      setCompetition({ kind: 'setup' })
      return
    }
    if (choice === 'custom') {
      enablePersistence()
      setCompetition(null)
      userCue('click', 'navigation:custom-setup')
      setCustomUi('setup')
      return
    }
    startMode(choice)
  }
  const confirmCompetitionSetup = (setup: CompetitionSetupValue) => {
    enablePersistence()
    setCustomUi(null)
    skipRankingRef.current = true
    rankingStorageKeyRef.current = null
    setCinematicResult(false)
    userCue('transition', 'competition:confirm-setup')
    setCompetition({ kind: 'active', state: createCompetition(setup) })
  }
  const confirmCustomSetup = (setup: CustomSetupValue) => {
    enablePersistence()
    if (setup.playMode === 'solo') {
      setCustomUi(null)
      startMode(setup.rulesMode, setup.rules, {
        rankingStorageKey: customRankingStorageKey(setup.rulesMode, setup.rules),
      })
      return
    }
    setCustomUi(null)
    confirmCompetitionSetup(setup.competition)
  }
  const startCompetitionTurn = () => {
    const active = competitionRef.current
    if (active?.kind !== 'active' || active.state.phase !== 'handoff') return
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    skipRankingRef.current = true
    rankingStorageKeyRef.current = null
    setCinematicResult(false)
    const nextCompetition = beginPlaying(active.state)
    // After P1 the core phase is result; home() then start() boots a fresh leg.
    // Keep competition on handoff until start succeeds (do not leave menu + playing shell).
    runtime.session.home()
    const next = runtime.session.startIndependent(nextCompetition.setup.rulesMode, nextCompetition.setup.rules)
    prefetchFirstPlannedClue(runtime.content, next)
    if (next.phase !== 'active-round') {
      const menu = runtime.session.home()
      setGameState(menu)
      updateUrlFor(menu)
      return
    }
    setCompetition({ kind: 'active', state: nextCompetition })
    userCue('transition', `competition:turn:${nextCompetition.currentPlayer}`)
    setGameState(next)
    updateUrlFor(next)
  }
  const continueCompetition = () => {
    const active = competitionRef.current
    if (active?.kind !== 'active') return
    if (active.state.phase === 'leg-summary') {
      setCompetition({ kind: 'active', state: advanceFromLegSummary(active.state) })
      return
    }
    if (active.state.phase === 'match-summary') {
      setCompetition({ kind: 'active', state: advanceFromMatchSummary(active.state) })
    }
  }
  const replayCompetition = () => {
    const active = competitionRef.current
    if (active?.kind !== 'active') return
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    const nextHome = runtime.session.home()
    setGameState(nextHome)
    setCompetition({ kind: 'active', state: createCompetition(active.state.setup) })
    updateUrlFor(nextHome)
  }
  const openInformational = (screen: Exclude<InformationalScreen, null>) => {
    if (screen === 'collection') refreshCollectionState()
    setInformationalScreen(screen)
    window.history.replaceState({}, '', `?screen=${screen}`)
  }
  const closeInformational = () => {
    setInformationalScreen(null)
    updateUrlFor(gameState)
  }
  const playFromCollection = () => {
    setInformationalScreen(null)
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    userCue('click', 'collection:play')
    runtime.session.home()
    const next = runtime.session.dispatch({ type: 'open-mode-selection' })
    setGameState(next)
    updateUrlFor(next)
  }
  const recordMatchFetimon = (id: FetimonId, isNew: boolean, freeHint: boolean) => {
    setMatchFetimonFinds((current) => [...current, { id, isNew, freeHint }])
  }
  const discoverFetimon = (id: FetimonId): FetimonDiscoveryFeedback => {
    const fetimon = fetimonById(id)
    let isNew = false
    let foundCount = runtime.fetimons.read().foundIds.length
    let unlockedSecrets: readonly UnlockedSecretFeedback[] = []

    if (!suppressPersistence) {
      const discovery = runtime.fetimons.discover(id)
      isNew = discovery.isNew
      foundCount = discovery.progress.foundIds.length
      if (discovery.isNew) {
        setFetimonProgress(discovery.progress)
        const secretsResult = runtime.secrets.syncCollections({
          discoveredCount: Object.keys(runtime.travel.read().discoveredCities).length,
          fetimonCount: discovery.progress.foundIds.length,
        })
        setSecretsProgress(secretsResult.progress)
        unlockedSecrets = secretsResult.newlyUnlocked.map((item) => ({ id: item.id, title: item.title }))
        appendMatchSecrets(unlockedSecrets)
      }
    }

    const feedback = (freeHint: boolean): FetimonDiscoveryFeedback => ({
      fetimonId: id,
      fetimonName: fetimon.name,
      discovery: isNew ? 'new' : 'repeat',
      freeHint,
      foundCount,
      totalCount: FETIMONS.length,
      unlockedSecrets,
    })

    if (!isRoundState(gameState) || gameState.mode !== 'classic') {
      if (isNew) userCue('selectVictory', `fetimon:${id}`)
      return feedback(false)
    }

    const city = currentCity(gameState, content)
    const imageId = city.imageIds[gameState.imageIndex]!
    setFetimonCaughtImageIds((current) => (current.includes(imageId) ? current : [...current, imageId]))

    const eligible = canApplyFetimonFreeHint({
      maxHints: gameState.rules.maxHints,
      phase: gameState.phase,
      fetimonFreeHintUsed: gameState.fetimonFreeHintUsed,
      hintIndex: gameState.hintIndex,
      hintsLength: city.hints.length,
    })
    const wantFreeHint = shouldGrantFetimonFreeHint({
      cityId: city.id,
      roundIndex: gameState.roundIndex,
      imageId,
      fetimonId: id,
      eligible,
    })

    if (wantFreeHint) {
      const previousHintIndex = gameState.hintIndex
      const next = dispatch({ type: 'fetimon-free-hint' })
      const granted = isRoundState(next)
        && next.fetimonFreeHintUsed
        && next.hintIndex > previousHintIndex
      if (granted) {
        recordMatchFetimon(id, isNew, true)
        userCue('selectVictory', `fetimon-free-hint:${gameState.roundIndex}`)
        setHintGiftToken((token) => token + 1)
        return feedback(true)
      }
    }

    recordMatchFetimon(id, isNew, false)

    userCue('selectVictory', `fetimon:${id}`)
    return feedback(false)
  }
  const hearRareLine = useCallback((cityId: string): readonly UnlockedSecretFeedback[] => {
    if (suppressPersistence) return []
    if (runtime.secrets.read().rareLineCityIds.includes(cityId)) return []
    const secretsResult = runtime.secrets.recordRareLine(cityId)
    setSecretsProgress(secretsResult.progress)
    const unlocked = secretsResult.newlyUnlocked.map((item) => ({ id: item.id, title: item.title }))
    appendMatchSecrets(unlocked)
    return unlocked
  }, [appendMatchSecrets, runtime, suppressPersistence])
  const continueRound = () => {
    if (!isRoundState(gameState)) return
    const atMs = gameState.phase === 'answered-feedback'
      ? Math.max(runtime.clock.nowMs(), gameState.continueAvailableAtMs)
      : runtime.clock.nowMs()
    const isLastRound = gameState.roundIndex === gameState.cityOrder.length - 1
    if (!isLastRound) userCue('transition', `round:${gameState.roundIndex + 1}`)
    dispatch({ type: isLastRound ? 'finish' : 'continue', atMs })
  }
  const competitionActive = competition?.kind === 'active' ? competition.state : null
  const competitionOverlay = competition?.kind === 'setup'
    || (competitionActive !== null && competitionActive.phase !== 'playing')
  const setupOverlay = competitionOverlay || customUi === 'setup'
  const showSoloResult = !informationalScreen
    && !competition
    && customUi === null
    && isResultState(gameState)
  const showQuiz = !informationalScreen
    && !setupOverlay
    && isRoundState(gameState)
    && (competition === null || (competition.kind === 'active' && competition.state.phase === 'playing'))

  return <ScreenShell screen={currentScreen} onHome={goHome}>
    {setupPrototype && LazySetupPrototype ? <DeferredScreen>
      <LazySetupPrototype
        target={setupPrototype.target}
        variant={setupPrototype.variant}
        onBack={() => window.location.assign('?screen=modes')}
        onConfirmCompetition={(setup) => {
          window.history.replaceState({}, '', '?screen=modes')
          confirmCompetitionSetup(setup)
        }}
        onConfirmCustom={(setup) => {
          window.history.replaceState({}, '', '?screen=modes')
          confirmCustomSetup(setup)
        }}
      />
    </DeferredScreen> : null}
    {informationalScreen === 'credits' ? <DeferredScreen><LazyCredits onBack={closeInformational} /></DeferredScreen> : null}
    {informationalScreen === 'collection' ? <DeferredScreen>
      {collectionPrototype && LazyCollectionPrototype
        ? <LazyCollectionPrototype
          prototype={collectionPrototype}
          content={content}
          fetimons={fetimonProgress}
          travel={travelProgress}
          achievements={achievementProgress}
          secrets={secretsProgress}
          backup={collectionBackup}
          onBack={closeInformational}
          onPlay={playFromCollection}
        />
        : <LazyCollection content={content} fetimons={fetimonProgress} travel={travelProgress} achievements={achievementProgress} secrets={secretsProgress} backup={collectionBackup} onBack={closeInformational} onPlay={playFromCollection} />}
    </DeferredScreen> : null}
    {!informationalScreen && !competition && customUi === null && gameState.phase === 'menu' ? <Home clues={featureClues} onChooseMode={openModeSelection} onCollection={() => openInformational('collection')} onCredits={() => openInformational('credits')} /> : null}
    {!setupPrototype && !informationalScreen && !competition && customUi === null && gameState.phase === 'mode-selection' ? <ModeSelection onSelect={handleModeSelect} onBack={goHome} /> : null}
    {!informationalScreen && competition?.kind === 'setup' ? <DeferredScreen><LazyCompetitionSetup onBack={() => setCompetition(null)} onConfirm={confirmCompetitionSetup} /></DeferredScreen> : null}
    {!informationalScreen && customUi === 'setup' ? <DeferredScreen><LazyCustomSetup onBack={() => setCustomUi(null)} onConfirm={confirmCustomSetup} /></DeferredScreen> : null}
    {!informationalScreen && competitionActive?.phase === 'handoff' ? <DeferredScreen><LazyCompetitionHandoff state={competitionActive} onStartTurn={startCompetitionTurn} onAbort={goHome} /></DeferredScreen> : null}
    {!informationalScreen && competitionActive && (competitionActive.phase === 'leg-summary' || competitionActive.phase === 'match-summary' || competitionActive.phase === 'final') ? <DeferredScreen><LazyCompetitionSummary state={competitionActive} onContinue={continueCompetition} onHome={goHome} onPlayAgain={replayCompetition} /></DeferredScreen> : null}
    {showQuiz ? <Quiz content={content} state={gameState} interactionLocked={fetimonCaughtImageIds.includes(currentCity(gameState, content).imageIds[gameState.imageIndex]!)} hintGiftToken={hintGiftToken} onDiscoverFetimon={discoverFetimon} onRareLineHeard={hearRareLine} onHome={goHome} onAnswer={(optionIndex) => { const city = currentCity(gameState, content); userCue(city.correctOptionIndex === optionIndex ? 'selectVictory' : 'selectDefeat', `answer:${gameState.roundIndex}:${optionIndex}`); dispatch({ type: 'answer', optionIndex, atMs: runtime.clock.nowMs() }) }} onHint={() => { userCue('click', `hint:${gameState.roundIndex}:${gameState.hintIndex}`); dispatch({ type: 'hint' }) }} onNavigateImage={(direction) => { userCue('click', `image:${gameState.roundIndex}:${gameState.imageIndex}:${direction}`); dispatch({ type: 'navigate-image', direction, atMs: runtime.clock.nowMs() }) }} onContinue={continueRound} /> : null}
    {showSoloResult ? <DeferredScreen>
      {resultPrototype && LazyResultPrototype
        ? <LazyResultPrototype
          content={content}
          state={gameState}
          currentAttemptId={currentAttemptId}
          ranking={finishOutput?.ranking ?? null}
          travelStamp={finishOutput?.travelStamp ?? null}
          matchFetimons={matchFetimonFinds.map((find) => ({
            id: find.id,
            name: fetimonById(find.id).name,
            isNew: find.isNew,
            freeHint: find.freeHint,
          }))}
          newlyUnlockedAchievements={finishOutput?.newlyUnlockedAchievements.map((item) => ({
            id: item.id,
            title: item.title,
          })) ?? []}
          newlyUnlockedSecrets={matchUnlockedSecrets}
          achievementsPending={!suppressPersistence && finishOutput === null}
          secretsPending={!suppressPersistence && finishOutput === null}
          previewMode={suppressPersistence}
          prototype={resultPrototype}
          onReplay={replay}
          onCollection={() => openInformational('collection')}
          onHome={goHome}
        />
        : <LazyResultExperience
          content={content}
          state={gameState}
          currentAttemptId={currentAttemptId}
          ranking={finishOutput?.ranking ?? null}
          travelStamp={finishOutput?.travelStamp ?? null}
          matchFetimons={matchFetimonFinds.map((find) => ({
            id: find.id,
            name: fetimonById(find.id).name,
            isNew: find.isNew,
            freeHint: find.freeHint,
          }))}
          newlyUnlockedAchievements={finishOutput?.newlyUnlockedAchievements.map((item) => ({
            id: item.id,
            title: item.title,
          })) ?? []}
          newlyUnlockedSecrets={matchUnlockedSecrets}
          achievementsPending={!suppressPersistence && finishOutput === null}
          secretsPending={!suppressPersistence && finishOutput === null}
          previewMode={suppressPersistence}
          cinematic={cinematicResult && !resultBoardShown}
          onJourneyContinue={consumePendingResultCue}
          onResultBoardShown={playDeferredResultCue}
          onReplay={replay}
          onCollection={() => openInformational('collection')}
          onHome={goHome}
        />}
    </DeferredScreen> : null}
  </ScreenShell>
}

function DeferredScreen({ children }: Readonly<{ children: ReactNode }>) {
  return <Suspense fallback={<div className={styles.deferredScreenFallback} role="status">Carregando…</div>}>
    {children}
  </Suspense>
}

function initialState(runtime: AppRuntime): GameState {
  const route = screenFromSearch(window.location.search)
  if (route === 'modes') return runtime.session.dispatch({ type: 'open-mode-selection' })
  // Legacy deep-link: old instructions URL now starts that mode immediately.
  if (route === 'quiz' || route === 'instructions') {
    const mode = new URLSearchParams(window.location.search).get('mode') === 'challenge' ? 'challenge' : 'classic'
    return runtime.session.start(mode)
  }
  if (route === 'result') return createReviewResult(runtime.session, runtime.content)
  return runtime.session.getState()
}

function setupPrototypeFromSearch(search: string): SetupPrototypeRoute | null {
  if (!import.meta.env.DEV) return null
  const params = new URLSearchParams(search)
  if (params.get('screen') !== 'modes') return null
  const target = params.get('prototype')
  const variant = params.get('variant')
  if ((target !== 'competition' && target !== 'custom')
    || (variant !== 'tabletop' && variant !== 'ticket' && variant !== 'studio')) return null
  return { target, variant }
}

function resultPrototypeFromSearch(search: string): ResultPrototypeRoute | null {
  if (!import.meta.env.DEV) return null
  const params = new URLSearchParams(search)
  if (params.get('screen') !== 'result' || params.get('prototype') !== 'board') return null
  const rawVariant = params.get('variant')
  const variant = rawVariant === 'carimbo' || rawVariant === 'passaporte'
    ? 'carimbo'
    : rawVariant === 'rota' || rawVariant === 'caderno'
      ? 'rota'
      : 'folha'
  const rawState = params.get('state')
  const state = rawState === 'mixed' || rawState === 'timeout' || rawState === 'challenge'
    ? rawState
    : 'perfect'
  return { variant, state }
}

function collectionPrototypeFromSearch(search: string): CollectionPrototypeRoute | null {
  if (!import.meta.env.DEV) return null
  const params = new URLSearchParams(search)
  if (params.get('screen') !== 'collection' || params.get('prototype') !== 'page') return null
  const rawVariant = params.get('variant')
  const variant = rawVariant === 'destaque' || rawVariant === 'ritmos' ? rawVariant : 'album'
  const rawState = params.get('state')
  const state = rawState === 'vazio' || rawState === 'avancado' || rawState === 'real'
    ? rawState
    : 'em-rota'
  return { variant, state }
}


