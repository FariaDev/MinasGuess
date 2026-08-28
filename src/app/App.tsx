import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { currentClueMedia } from '../content/asset-loader'
import { FETIMONS, fetimonById, type FetimonId } from '../collectibles/catalog'
import type { FetimonDiscoveryFeedback, UnlockedSecretFeedback } from '../collectibles/fetimon-feedback'
import { shouldGrantFetimonFreeHint } from '../collectibles/fetimon-reward'
import {
  type CompetitionSetup as CompetitionSetupValue,
} from '../competition'
import { canApplyFetimonFreeHint, currentCity, THEMATIC_ROUTES, thematicRouteById, thematicRouteForCityPool, type ThematicRouteId } from '../game-core'
import type { GameEvent, GameMode, GameResult, GameState } from '../game-core'
import { createProgressBackupCommands } from './commands/progress-backup'
import { createBackupReminderRepository } from '../persistence/backup-reminder'
import { customRankingStorageKey } from '../persistence/ranking'
import { createReviewJourneyResult, createReviewQuizFeedback, createReviewResult } from './session'
import type { CityTravelIntent } from '../persistence/travel-intent'
import type { CustomSetupValue } from '../screens/CustomSetup'
import { Home, type HomeRoutePreviews } from '../screens/Home'
import type { HomeRoutePrototypeRoute } from '../screens/home-route-prototype/HomeRoutePrototype'
import { ModeSelection } from '../screens/ModeSelection'
import type { ModeSelectionChoice } from '../screens/mode-copy'
import { Quiz } from '../screens/Quiz'
import type { QuizTourismPrototypeRoute } from '../screens/quiz-tourism-prototype/QuizTourismPrototype'
import { ScreenShell } from '../screens/ScreenShell'
import type { MatchRules } from '../game-core'
import { isResultState, isRoundState, screenForGameState, screenFromSearch } from './routes'
import { readResumableResult, writeResumableResult } from './result-resume'
import { appContent, createAppRuntime, type AppDependencies, type AppRuntime } from './runtime'
import { prefetchFirstPlannedClue, useRoundRuntime } from './use-round-runtime'
import { useUserAudio } from './use-user-audio'
import { useCompetitionFlow, type ResultPolicy } from './use-competition-flow'
import { useMatchFinalization, type FinishOutput } from './use-match-finalization'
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

type ResultPreviewKind = 'board' | 'journey'

const LazyHomeRoutePrototype = import.meta.env.DEV
  ? lazy(async () => ({
    default: (await import('../screens/home-route-prototype/HomeRoutePrototype')).HomeRoutePrototype,
  }))
  : null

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

function buildRoutePreview(routeId: ThematicRouteId, featuredCityId: string, imageIndex: number) {
  const route = thematicRouteById(routeId)
  const featuredCity = content.cities.find((city) => city.id === featuredCityId)
  if (!route || !featuredCity) throw new Error(`Invalid Home route preview: ${routeId}/${featuredCityId}`)

  const cityNames = [featuredCityId, ...route.cityIds.filter((cityId) => cityId !== featuredCityId)]
    .slice(0, 4)
    .map((cityId) => content.cities.find((city) => city.id === cityId)?.name ?? cityId)

  return {
    media: currentClueMedia(content, featuredCityId, imageIndex),
    featuredCity: featuredCity.name,
    cityNames,
  }
}

const featureRoutePreviews = {
  aguas: buildRoutePreview('aguas', 'caxambu', 0),
  'serras-e-cachoeiras': buildRoutePreview('serras-e-cachoeiras', 'goncalves', 0),
  historia: buildRoutePreview('historia', 'passa-quatro', 0),
  'sabores-e-cafe': buildRoutePreview('sabores-e-cafe', 'conceicao-dos-ouros', 1),
  furnas: buildRoutePreview('furnas', 'capitolio', 0),
} satisfies HomeRoutePreviews

export function App({ dependencies = {} }: Readonly<{ dependencies?: AppDependencies }>) {
  const [runtime] = useState(() => createAppRuntime(dependencies))
  const [quizTourismPrototype] = useState(() => quizTourismPrototypeFromSearch(window.location.search))
  const [initialResultRoute] = useState(() => {
    const previewKind = resultPreviewFromSearch(window.location.search)
    return {
      preview: previewKind !== null,
      journeyPreview: previewKind === 'journey',
      prototype: resultPrototypeFromSearch(window.location.search),
      resume: readResumableResult(window.location.search, window.history.state, content),
    }
  })
  const [gameState, setGameState] = useState<GameState>(() => initialState(runtime, {
    preview: initialResultRoute.preview || initialResultRoute.prototype !== null,
    journeyPreview: initialResultRoute.journeyPreview,
    resume: initialResultRoute.resume,
    quizTourismPrototype,
  }))
  const [informationalScreen, setInformationalScreen] = useState<InformationalScreen>(() => {
    const route = screenFromSearch(window.location.search)
    return route === 'credits' || route === 'collection' ? route : null
  })
  // Explicit DEV review routes must not write ranking/collections until the player leaves preview.
  const [suppressPersistence, setSuppressPersistence] = useState(() => {
    const route = screenFromSearch(window.location.search)
    return route === 'quiz' || initialResultRoute.preview || initialResultRoute.prototype !== null
  })
  const [fetimonProgress, setFetimonProgress] = useState(() => runtime.fetimons.read())
  const [travelProgress, setTravelProgress] = useState(() => runtime.travel.read())
  const [travelIntentProgress, setTravelIntentProgress] = useState(() => runtime.travelIntent.read())
  const [replayProgress, setReplayProgress] = useState(() => runtime.replayProfile.read())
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
  const [customUi, setCustomUi] = useState<CustomUi>(null)
  const [customRouteId, setCustomRouteId] = useState<ThematicRouteId | null>(null)
  /** Ranking stays off only for competition legs. */
  const skipRankingRef = useRef(false)
  /** Personalizado solo ranks only against matches with the same rules. */
  const rankingStorageKeyRef = useRef<string | null>(rankingStorageKeyForResumedResult(initialResultRoute.resume?.state.result))
  /** Competition legs bypass the cinematic result; solo matches keep the journey. */
  const [cinematicResult, setCinematicResult] = useState(() => initialResultRoute.resume === null)
  const resultPreviewRef = useRef(initialResultRoute.preview || initialResultRoute.prototype !== null)
  const resultPreviewUrlRef = useRef(window.location.search)
  const resultAttemptIdRef = useRef(initialResultRoute.resume?.resultId ?? null)
  const resumedResultStateRef = useRef(initialResultRoute.resume?.state ?? null)
  const userCue = useUserAudio(runtime.audio)
  const [backupCommands] = useState(() => createProgressBackupCommands(runtime.storage))
  const [backupReminder] = useState(() => createBackupReminderRepository(runtime.storage))
  const [backupReminderDue, setBackupReminderDue] = useState(() => (
    backupReminder?.isDue(runtime.travel.read().partidasJogadas) ?? false
  ))
  const setupPrototype = setupPrototypeFromSearch(window.location.search)
  const resultPrototype = resultPrototypeFromSearch(window.location.search)
  const collectionPrototype = collectionPrototypeFromSearch(window.location.search)
  const homeRoutePrototype = homeRoutePrototypeFromSearch(window.location.search)

  const updateUrlFor = useCallback((state: GameState) => {
    const screen = screenForGameState(state)
    if (quizTourismPrototype && isRoundState(state)) return
    if (isResultState(state)) {
      if (resultPreviewRef.current) {
        window.history.replaceState({}, '', resultPreviewUrlRef.current)
      } else {
        writeResumableResult(state, resultAttemptIdRef.current)
      }
      return
    }
    resultAttemptIdRef.current = null
    resumedResultStateRef.current = null
    window.history.replaceState({}, '', `?screen=${screen}`)
  }, [quizTourismPrototype])

  useEffect(() => {
    if (screenFromSearch(window.location.search) !== 'result'
      || initialResultRoute.resume
      || initialResultRoute.preview
      || initialResultRoute.prototype) return
    window.history.replaceState({}, '', '?screen=home')
  }, [initialResultRoute])

  const dispatch = useCallback((event: GameEvent): GameState => {
    const next = runtime.session.dispatch(event)
    setGameState(next)
    updateUrlFor(next)
    return next
  }, [runtime, updateUrlFor])

  const commitGameState = useCallback((next: GameState) => {
    setGameState(next)
    updateUrlFor(next)
  }, [updateUrlFor])

  useRoundRuntime({ state: gameState, runtime, dispatch, userCue })

  const shouldPreloadResult = isRoundState(gameState)
  useEffect(() => {
    if (shouldPreloadResult) preloadResultExperience()
  }, [shouldPreloadResult])

  const enablePersistence = useCallback(() => {
    resultPreviewRef.current = false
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

  const configureResult = useCallback((policy: ResultPolicy) => {
    skipRankingRef.current = policy.skipRanking
    rankingStorageKeyRef.current = policy.rankingStorageKey
    setCinematicResult(policy.cinematicResult)
  }, [])

  const closeCustomSetup = useCallback(() => {
    setCustomUi(null)
    setCustomRouteId(null)
  }, [])

  const competitionFlow = useCompetitionFlow({
    runtime,
    userCue,
    enablePersistence,
    resetMatchCollectibles,
    configureResult,
    closeCustomSetup,
    commitGameState,
  })
  const { competition } = competitionFlow

  const handleFinishProgress = useCallback((output: FinishOutput) => {
    if (output.secretsProgress) setSecretsProgress(output.secretsProgress)
    appendMatchSecrets(output.newlyUnlockedSecrets.map((item) => ({ id: item.id, title: item.title })))
    if (output.travelProgress) setTravelProgress(output.travelProgress)
    if (output.travelProgress) setBackupReminderDue(backupReminder?.isDue(output.travelProgress.partidasJogadas) ?? false)
    if (output.achievements) setAchievementProgress(output.achievements)
    if (output.replayProfile) setReplayProgress(output.replayProfile)
  }, [appendMatchSecrets, backupReminder])

  const getResultPolicy = useCallback(() => ({
    skipRanking: skipRankingRef.current,
    rankingStorageKey: rankingStorageKeyRef.current,
  }), [])

  const finalization = useMatchFinalization({
    state: gameState,
    runtime,
    competition,
    suppressPersistence,
    cinematicResult,
    resumedResult: initialResultRoute.resume !== null,
    initialResultId: initialResultRoute.resume?.resultId ?? null,
    getResultPolicy,
    onProgress: handleFinishProgress,
    onCompetitionResult: competitionFlow.recordResult,
  })
  const {
    finishOutput,
    currentAttemptId,
    resultBoardShown,
    reset: resetResultTracking,
    consumePendingResultCue,
    playDeferredResultCue,
  } = finalization

  useEffect(() => {
    if (!isResultState(gameState) || resultPreviewRef.current) return
    resultAttemptIdRef.current = currentAttemptId
    writeResumableResult(gameState, currentAttemptId)
  }, [currentAttemptId, gameState])

  const startMode = useCallback((mode: GameMode, rules?: MatchRules, options?: Readonly<{
    skipRanking?: boolean
    cinematicResult?: boolean
    rankingStorageKey?: string
    cityPool?: readonly string[]
  }>) => {
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    configureResult({
      skipRanking: options?.skipRanking === true,
      rankingStorageKey: options?.rankingStorageKey ?? null,
      cinematicResult: options?.cinematicResult !== false,
    })
    setCustomUi(null)
    userCue('transition', `start:${mode}`)
    const next = runtime.session.start(mode, rules, options?.cityPool)
    prefetchFirstPlannedClue(runtime.content, next)
    setGameState(next)
    updateUrlFor(next)
  }, [configureResult, enablePersistence, resetMatchCollectibles, resetResultTracking, runtime, updateUrlFor, userCue])

  const goHome = useCallback(() => {
    setInformationalScreen(null)
    competitionFlow.clear()
    setCustomUi(null)
    setCustomRouteId(null)
    configureResult({ skipRanking: false, rankingStorageKey: null, cinematicResult: true })
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    const next = runtime.session.home()
    setGameState(next)
    updateUrlFor(next)
  }, [competitionFlow, configureResult, enablePersistence, resetMatchCollectibles, resetResultTracking, runtime, updateUrlFor])

  const replay = useCallback(() => {
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    userCue('click', 'result:replay')
    const resumedState = resumedResultStateRef.current
    const next = resumedState
      ? runtime.session.start(resumedState.result.mode, resumedState.result.rules, resumedState.result.cityPool)
      : runtime.session.replay()
    resumedResultStateRef.current = null
    prefetchFirstPlannedClue(runtime.content, next)
    setGameState(next)
    updateUrlFor(next)
  }, [enablePersistence, resetMatchCollectibles, resetResultTracking, runtime, updateUrlFor, userCue])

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
    setTravelIntentProgress(runtime.travelIntent.read())
    setReplayProgress(runtime.replayProfile.read())
    setSecretsProgress(synced.progress)
    setBackupReminderDue(backupReminder?.isDue(travel.partidasJogadas) ?? false)
    return travel
  }, [backupReminder, runtime])

  const updateTravelIntent = useCallback((cityId: string, intent: CityTravelIntent | null) => {
    if (suppressPersistence) return
    setTravelIntentProgress(runtime.travelIntent.set(cityId, intent))
  }, [runtime, suppressPersistence])

  const handleBackupExport = useCallback(() => {
    const succeeded = backupCommands.downloadBackup()
    if (!succeeded) return false
    backupReminder?.recordCheckpoint(travelProgress.partidasJogadas)
    setBackupReminderDue(false)
    return true
  }, [backupCommands, backupReminder, travelProgress.partidasJogadas])

  const handleBackupRestore = useCallback(async (file: File) => {
    const result = await backupCommands.restoreFromFile(file)
    if (result.ok) {
      const travel = refreshCollectionState()
      backupReminder?.recordCheckpoint(travel.partidasJogadas)
      setBackupReminderDue(false)
    }
    return result
  }, [backupCommands, backupReminder, refreshCollectionState])

  const collectionBackup = backupCommands.available
    ? { onExport: handleBackupExport, onRestoreFile: handleBackupRestore, reminderDue: backupReminderDue }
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
    competitionFlow.clear()
    setCustomUi(null)
    setCustomRouteId(null)
    configureResult({ skipRanking: false, rankingStorageKey: null, cinematicResult: true })
    userCue('click', 'navigation:mode-selection')
    dispatch({ type: 'open-mode-selection' })
  }
  const handleModeSelect = (choice: ModeSelectionChoice) => {
    if (choice === 'competition') {
      competitionFlow.openSetup()
      return
    }
    if (choice === 'custom') {
      enablePersistence()
      competitionFlow.clear()
      userCue('click', 'navigation:custom-setup')
      setCustomRouteId(null)
      setCustomUi('setup')
      return
    }
    startMode(choice)
  }
  const confirmCompetitionSetup = (setup: CompetitionSetupValue) => {
    competitionFlow.confirmSetup(setup)
  }
  const confirmCustomSetup = (setup: CustomSetupValue) => {
    enablePersistence()
    setCustomRouteId(null)
    if (setup.playMode === 'solo') {
      setCustomUi(null)
      const thematicRoute = thematicRouteById(setup.thematicRouteId)
      startMode(setup.rulesMode, setup.rules, {
        rankingStorageKey: customRankingStorageKey(setup.rulesMode, setup.rules, thematicRoute?.id),
        cityPool: setup.cityPool ?? thematicRoute?.cityIds,
      })
      return
    }
    setCustomUi(null)
    confirmCompetitionSetup(setup.competition)
  }
  const openThematicRoute = (routeId: ThematicRouteId) => {
    enablePersistence()
    competitionFlow.clear()
    resetResultTracking()
    configureResult({ skipRanking: false, rankingStorageKey: null, cinematicResult: true })
    userCue('click', `navigation:thematic-route:${routeId}`)
    setCustomRouteId(routeId)
    setCustomUi('setup')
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
  const competitionActive = competitionFlow.activeCompetition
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
        : <LazyCollection content={content} fetimons={fetimonProgress} travel={travelProgress} travelIntent={travelIntentProgress} replayProfile={replayProgress} achievements={achievementProgress} secrets={secretsProgress} backup={collectionBackup} onBack={closeInformational} onPlay={playFromCollection} onTravelIntentChange={updateTravelIntent} />}
    </DeferredScreen> : null}
    {!informationalScreen && !competition && customUi === null && gameState.phase === 'menu'
      ? homeRoutePrototype && LazyHomeRoutePrototype
        ? <DeferredScreen><LazyHomeRoutePrototype
          prototype={homeRoutePrototype}
          clues={featureClues}
          routePreviews={featureRoutePreviews}
          onChooseMode={openModeSelection}
          onCollection={() => openInformational('collection')}
          onCredits={() => openInformational('credits')}
        /></DeferredScreen>
        : <Home clues={featureClues} routePreviews={featureRoutePreviews} onChooseMode={openModeSelection} onChooseRoute={openThematicRoute} onCollection={() => openInformational('collection')} onCredits={() => openInformational('credits')} />
      : null}
    {!setupPrototype && !informationalScreen && !competition && customUi === null && gameState.phase === 'mode-selection' ? <ModeSelection onSelect={handleModeSelect} onBack={goHome} /> : null}
    {!informationalScreen && competition?.kind === 'setup' ? <DeferredScreen><LazyCompetitionSetup onBack={competitionFlow.closeSetup} onConfirm={confirmCompetitionSetup} /></DeferredScreen> : null}
    {!informationalScreen && customUi === 'setup' ? <DeferredScreen><LazyCustomSetup initialThematicRouteId={customRouteId ?? undefined} onBack={closeCustomSetup} onConfirm={confirmCustomSetup} /></DeferredScreen> : null}
    {!informationalScreen && competitionActive?.phase === 'handoff' ? <DeferredScreen><LazyCompetitionHandoff state={competitionActive} onStartTurn={competitionFlow.startTurn} onAbort={goHome} /></DeferredScreen> : null}
    {!informationalScreen && competitionActive && (competitionActive.phase === 'leg-summary' || competitionActive.phase === 'match-summary' || competitionActive.phase === 'final') ? <DeferredScreen><LazyCompetitionSummary state={competitionActive} onContinue={competitionFlow.continueSummary} onHome={goHome} onPlayAgain={competitionFlow.replay} /></DeferredScreen> : null}
    {showQuiz ? <Quiz content={content} state={gameState} tourismPrototype={quizTourismPrototype} travelIntent={travelIntentProgress.intents} interactionLocked={fetimonCaughtImageIds.includes(currentCity(gameState, content).imageIds[gameState.imageIndex]!)} hintGiftToken={hintGiftToken} onTravelIntentChange={updateTravelIntent} onDiscoverFetimon={discoverFetimon} onRareLineHeard={hearRareLine} onHome={goHome} onAnswer={(optionIndex) => { const city = currentCity(gameState, content); userCue(city.correctOptionIndex === optionIndex ? 'selectVictory' : 'selectDefeat', `answer:${gameState.roundIndex}:${optionIndex}`); dispatch({ type: 'answer', optionIndex, atMs: runtime.clock.nowMs() }) }} onHint={() => { userCue('click', `hint:${gameState.roundIndex}:${gameState.hintIndex}`); dispatch({ type: 'hint' }) }} onNavigateImage={(direction) => { userCue('click', `image:${gameState.roundIndex}:${gameState.imageIndex}:${direction}`); dispatch({ type: 'navigate-image', direction, atMs: runtime.clock.nowMs() }) }} onContinue={continueRound} /> : null}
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
          previewMode={suppressPersistence}
          travelIntent={travelIntentProgress}
          cinematic={cinematicResult && !resultBoardShown}
          journeyPreview={initialResultRoute.journeyPreview}
          onJourneyContinue={consumePendingResultCue}
          onResultBoardShown={playDeferredResultCue}
          onReplay={replay}
          onCollection={() => openInformational('collection')}
          onHome={goHome}
          onTravelIntentChange={updateTravelIntent}
        />}
    </DeferredScreen> : null}
  </ScreenShell>
}

function rankingStorageKeyForResumedResult(result: GameResult | undefined): string | null {
  if (!result?.cityPool) return null
  const thematicRoute = thematicRouteForCityPool(result.cityPool)
  return customRankingStorageKey(result.mode, result.rules, thematicRoute?.id)
}

function DeferredScreen({ children }: Readonly<{ children: ReactNode }>) {
  return <Suspense fallback={<div className={styles.deferredScreenFallback} role="status">Carregando…</div>}>
    {children}
  </Suspense>
}

function initialState(runtime: AppRuntime, resultRoute: Readonly<{
  preview: boolean
  journeyPreview: boolean
  resume: ReturnType<typeof readResumableResult>
  quizTourismPrototype: QuizTourismPrototypeRoute | null
}>): GameState {
  const route = screenFromSearch(window.location.search)
  if (route === 'modes') return runtime.session.dispatch({ type: 'open-mode-selection' })
  // Legacy deep-link: old instructions URL now starts that mode immediately.
  if (route === 'quiz' || route === 'instructions') {
    if (resultRoute.quizTourismPrototype) return createReviewQuizFeedback(runtime.session, runtime.content)
    const mode = new URLSearchParams(window.location.search).get('mode') === 'challenge' ? 'challenge' : 'classic'
    return runtime.session.start(mode)
  }
  if (route === 'result') {
    if (resultRoute.resume) return resultRoute.resume.state
    if (resultRoute.preview) return resultRoute.journeyPreview
      ? createReviewJourneyResult(runtime.session, runtime.content)
      : createReviewResult(runtime.session, runtime.content)
  }
  return runtime.session.getState()
}

function quizTourismPrototypeFromSearch(search: string): QuizTourismPrototypeRoute | null {
  if (!import.meta.env.DEV) return null
  const params = new URLSearchParams(search)
  if (params.get('screen') !== 'quiz' || params.get('prototype') !== 'tourism') return null
  const rawVariant = params.get('variant')
  const variant = rawVariant === 'roteiro' || rawVariant === 'postal' ? rawVariant : 'passaporte'
  return { variant }
}

function resultPreviewFromSearch(search: string): ResultPreviewKind | null {
  if (!import.meta.env.DEV) return null
  const params = new URLSearchParams(search)
  if (params.get('screen') !== 'result') return null
  const preview = params.get('preview')
  return preview === 'board' || preview === 'journey' ? preview : null
}

function homeRoutePrototypeFromSearch(search: string): HomeRoutePrototypeRoute | null {
  if (!import.meta.env.DEV) return null
  const params = new URLSearchParams(search)
  if (params.get('screen') !== 'home' || params.get('prototype') !== 'routes') return null
  const rawVariant = params.get('variant')
  const variant = rawVariant === 'galeria' || rawVariant === 'caderno' ? rawVariant : 'continuidade'
  const rawRouteId = params.get('route')
  const routeId = THEMATIC_ROUTES.some((route) => route.id === rawRouteId)
    ? rawRouteId as ThematicRouteId
    : THEMATIC_ROUTES[0].id
  return { variant, routeId }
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
