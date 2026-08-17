import { useCallback, useEffect, useRef, useState } from 'react'
import manifestJson from '../content/generated/content-manifest.json'
import { currentClueMedia, prefetchNextLikelyClue } from '../content/asset-loader'
import { contentManifestSchema, type ContentManifest } from '../content/schema'
import { createBrowserAudioAdapter, type AudioElementLike, type BrowserAudioAdapter } from '../audio'
import { FETIMONS, fetimonById, type FetimonId } from '../collectibles/catalog'
import { shouldGrantFetimonFreeHint } from '../collectibles/fetimon-reward'
import { CollectionNotice } from '../design-system/CollectionNotice'
import {
  batchProgressNotice,
  type CollectionNoticeMessage,
} from '../design-system/collection-notice-message'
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
import type { GameClock, GameEvent, GameMode, GameRng, GameState } from '../game-core'
import { finishMatch } from './commands/finish-match'
import { createAchievementRepository } from '../persistence/achievements'
import { createFetimonCollectionRepository } from '../persistence/fetimon-collection'
import { customRankingStorageKey } from '../persistence/ranking'
import { createReplayProfileRepository } from '../persistence/replay-profile'
import { SECRET_CATALOG, createSecretsRepository } from '../persistence/secrets'
import type { StorageLike } from '../persistence/storage'
import { createTravelStampRepository } from '../persistence/travel-stamp'
import { createGameSession, createReviewResult, type GameSession } from './session'
import {
  Collection,
  CompetitionHandoff,
  CompetitionSetup,
  CompetitionSummary,
  Credits,
  CustomSetup,
  Home,
  ModeSelection,
  Quiz,
  ResultExperience,
  ScreenShell,
  type CustomSetupValue,
  type ModeSelectionChoice,
  type RoundState,
} from '../screens'
import type { MatchRules } from '../game-core'

type CompetitionUi =
  | null
  | Readonly<{ kind: 'setup' }>
  | Readonly<{ kind: 'active'; state: CompetitionState }>

type CustomUi = null | 'setup'

type TechnicalScreen = 'home' | 'modes' | 'quiz' | 'result' | 'credits' | 'collection'
type InformationalScreen = 'credits' | 'collection' | null

const content = contentManifestSchema.parse(manifestJson)
const featureCity = content.cities.find((city) => city.id === 'pocos-de-caldas') ?? content.cities[0]!
const featureMedia = currentClueMedia(content, featureCity.id)
const secondaryFeatureMedia = currentClueMedia(content, featureCity.id, 1)

export type AppDependencies = Readonly<{
  storage?: StorageLike | null
  audio?: BrowserAudioAdapter
  clock?: GameClock
  rng?: GameRng
  resultId?: () => string
  date?: () => string
}>

type Runtime = Readonly<{
  content: typeof content
  session: GameSession
  storage: StorageLike | null
  audio: BrowserAudioAdapter
  clock: GameClock
  resultId: () => string
  date: () => string
  fetimons: ReturnType<typeof createFetimonCollectionRepository>
  travel: ReturnType<typeof createTravelStampRepository>
  achievements: ReturnType<typeof createAchievementRepository>
  replayProfile: ReturnType<typeof createReplayProfileRepository>
  secrets: ReturnType<typeof createSecretsRepository>
}>

type FinishOutput = ReturnType<typeof finishMatch>

export function App({ dependencies = {} }: Readonly<{ dependencies?: AppDependencies }>) {
  const [runtime] = useState(() => createRuntime(dependencies))
  const [gameState, setGameState] = useState<GameState>(() => initialState(runtime))
  const [informationalScreen, setInformationalScreen] = useState<InformationalScreen>(() => {
    const route = screenFromLocation()
    return route === 'credits' || route === 'collection' ? route : null
  })
  // Deep-link review (?screen=quiz|result) must not write ranking/collections until the player leaves preview.
  const [suppressPersistence, setSuppressPersistence] = useState(() => {
    const route = screenFromLocation()
    return route === 'quiz' || route === 'result'
  })
  const [finishOutput, setFinishOutput] = useState<FinishOutput | null>(null)
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(null)
  const [fetimonProgress, setFetimonProgress] = useState(() => runtime.fetimons.read())
  const [travelProgress, setTravelProgress] = useState(() => runtime.travel.read())
  const [achievementProgress, setAchievementProgress] = useState(() => runtime.achievements.read())
  const [secretsProgress, setSecretsProgress] = useState(() => {
    // Deep-link ?screen=collection: silent catch-up before first paint.
    if (screenFromLocation() !== 'collection') return runtime.secrets.read()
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
  const [notices, setNotices] = useState<readonly CollectionNoticeMessage[]>([])
  const [competition, setCompetition] = useState<CompetitionUi>(null)
  const [customUi, setCustomUi] = useState<CustomUi>(null)
  const resultIdRef = useRef<string | null>(null)
  const finalizedResultIdRef = useRef<string | null>(null)
  const previousPhaseRef = useRef<GameState['phase'] | null>(null)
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
  const audioDisposeTimerRef = useRef<number | null>(null)
  const noticeSequenceRef = useRef(0)
  const userCueSequenceRef = useRef(0)
  const roundActive = isRoundState(gameState)
  // Single tick source for active-round and feedback (Challenge total must keep draining during feedback).
  const timerActive = roundActive
  const prefetchCityId = roundActive ? gameState.cityOrder[gameState.roundIndex + 1] : undefined
  const prefetchImageIndex = roundActive ? gameState.roundPlans[gameState.roundIndex + 1]?.initialImageIndex ?? 0 : 0

  const updateUrlFor = useCallback((state: GameState) => {
    const screen = technicalScreenFor(state)
    window.history.replaceState({}, '', `?screen=${screen}`)
  }, [])

  const dispatch = useCallback((event: GameEvent): GameState => {
    const next = runtime.session.dispatch(event)
    setGameState(next)
    updateUrlFor(next)
    return next
  }, [runtime, updateUrlFor])

  const userCue = useCallback((cue: Parameters<BrowserAudioAdapter['playCue']>[0], cueId: string) => {
    userCueSequenceRef.current += 1
    const occurrenceId = `${cueId}:interaction:${userCueSequenceRef.current}`
    void runtime.audio.unlock().then(() => runtime.audio.playCue(cue, occurrenceId))
  }, [runtime])

  const enqueueNotice = useCallback((notice: Omit<CollectionNoticeMessage, 'id'>) => {
    noticeSequenceRef.current += 1
    setNotices((current) => [...current, { ...notice, id: `collection-notice-${noticeSequenceRef.current}` }])
  }, [])

  const dismissNotice = useCallback(() => {
    setNotices((current) => current.slice(1))
  }, [])

  const clearNotices = useCallback(() => {
    setNotices([])
  }, [])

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
    clearNotices()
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
  }, [clearNotices, enablePersistence, resetMatchCollectibles, resetResultTracking, runtime, updateUrlFor, userCue])

  const goHome = useCallback(() => {
    setInformationalScreen(null)
    setCompetition(null)
    setCustomUi(null)
    skipRankingRef.current = false
    rankingStorageKeyRef.current = null
    clearNotices()
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    const next = runtime.session.home()
    setGameState(next)
    updateUrlFor(next)
  }, [clearNotices, enablePersistence, resetMatchCollectibles, resetResultTracking, runtime, updateUrlFor])

  const replay = useCallback(() => {
    clearNotices()
    enablePersistence()
    resetResultTracking()
    resetMatchCollectibles()
    userCue('click', 'result:replay')
    const next = runtime.session.replay()
    prefetchFirstPlannedClue(runtime.content, next)
    setGameState(next)
    updateUrlFor(next)
  }, [clearNotices, enablePersistence, resetMatchCollectibles, resetResultTracking, runtime, updateUrlFor, userCue])

  const playDeferredResultCue = useCallback(() => {
    resultBoardShownRef.current = true
    setResultBoardShown(true)
    const pending = pendingResultCueRef.current
    if (!pending) return
    pendingResultCueRef.current = null
    void runtime.audio.playCue(pending.cue, pending.cueId)
  }, [runtime])

  useEffect(() => {
    competitionRef.current = competition
  }, [competition])

  useEffect(() => {
    if (audioDisposeTimerRef.current !== null) {
      window.clearTimeout(audioDisposeTimerRef.current)
      audioDisposeTimerRef.current = null
    }
    return () => {
      audioDisposeTimerRef.current = window.setTimeout(() => runtime.audio.dispose(), 0)
    }
  }, [runtime])

  useEffect(() => {
    const removeListeners = () => {
      window.removeEventListener('pointerdown', unlockFromInteraction, true)
      window.removeEventListener('keydown', unlockFromInteraction, true)
    }
    const unlockFromInteraction = () => {
      removeListeners()
      void runtime.audio.unlock()
    }
    window.addEventListener('pointerdown', unlockFromInteraction, true)
    window.addEventListener('keydown', unlockFromInteraction, true)
    return removeListeners
  }, [runtime])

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
      suppressEffects: suppressPersistence,
      skipRanking: inCompetitionPlaying || skipRankingRef.current,
      skipReplayProfile: inCompetitionPlaying,
      rankingStorageKey: rankingStorageKeyRef.current ?? undefined,
    })
    setFinishOutput(output)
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
    const discoveredCount = output.travelProgress
      ? Object.keys(output.travelProgress.discoveredCities).length
      : Object.keys(runtime.travel.read().discoveredCities).length

    if (!suppressPersistence) {
      // Finish unlocks are celebrated in the Result reveal sequence (and board
      // discovery rows). Skip duplicate CollectionNotice toasts on match end.
      const secretsResult = runtime.secrets.applyMatch(
        {
          id: resultId,
          mode: gameState.result.mode,
          score: gameState.result.score,
          hits: gameState.result.hits,
          total: gameState.result.cityOrder.length,
          elapsed: gameState.result.elapsedMs / 1_000,
          remaining: (gameState.result.remainingMs ?? 0) / 1_000,
          bonus: gameState.result.speedBonus,
          status: gameState.result.status,
          history: gameState.result.history,
          cityOrder: gameState.result.cityOrder,
          date: runtime.date(),
        },
        {
          discoveredCount,
          fetimonCount: runtime.fetimons.read().foundIds.length,
        },
      )
      setSecretsProgress(secretsResult.progress)
      appendMatchSecrets(secretsResult.newlyUnlocked.map((item) => ({ id: item.id, title: item.title })))
    }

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

  useEffect(() => {
    // One interval for active-round + feedback. Do not also schedule a deadline tick — that double-drained Challenge.
    if (!timerActive) return
    let previousMs = runtime.clock.nowMs()
    const timerId = window.setInterval(() => {
      const nowMs = runtime.clock.nowMs()
      const deltaMs = nowMs - previousMs
      previousMs = nowMs
      if (deltaMs > 0) dispatch({ type: 'tick', deltaMs })
    }, 50)
    return () => window.clearInterval(timerId)
  }, [dispatch, timerActive, runtime])

  useEffect(() => {
    const previousPhase = previousPhaseRef.current
    if (previousPhase === 'active-round' && gameState.phase === 'answered-feedback' && gameState.outcome === null) {
      userCue('suspenseDefeat', `round-timeout:${gameState.roundIndex}`)
    }
    previousPhaseRef.current = gameState.phase
  }, [gameState, userCue])

  useEffect(() => {
    if (!prefetchCityId) return
    prefetchNextLikelyClue(runtime.content, prefetchCityId, {
      preload: (url) => {
        const image = new Image()
        image.src = url
      },
    }, prefetchImageIndex)
  }, [prefetchCityId, prefetchImageIndex, runtime.content])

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

  const currentScreen = informationalScreen ?? (
    competition?.kind === 'setup'
      || customUi === 'setup'
      || (competition?.kind === 'active' && competition.state.phase !== 'playing')
      ? 'modes'
      : visibleScreenFor(gameState)
  )
  const openModeSelection = () => {
    clearNotices()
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
      clearNotices()
      enablePersistence()
      setCustomUi(null)
      userCue('click', 'navigation:competition-setup')
      setCompetition({ kind: 'setup' })
      return
    }
    if (choice === 'custom') {
      clearNotices()
      enablePersistence()
      setCompetition(null)
      userCue('click', 'navigation:custom-setup')
      setCustomUi('setup')
      return
    }
    startMode(choice)
  }
  const confirmCompetitionSetup = (setup: CompetitionSetupValue) => {
    clearNotices()
    enablePersistence()
    setCustomUi(null)
    skipRankingRef.current = true
    rankingStorageKeyRef.current = null
    setCinematicResult(false)
    userCue('transition', 'competition:confirm-setup')
    setCompetition({ kind: 'active', state: createCompetition(setup) })
  }
  const confirmCustomSetup = (setup: CustomSetupValue) => {
    clearNotices()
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
    clearNotices()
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
    clearNotices()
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
    clearNotices()
    setInformationalScreen(screen)
    window.history.replaceState({}, '', `?screen=${screen}`)
  }
  const closeInformational = () => {
    setInformationalScreen(null)
    updateUrlFor(gameState)
  }
  const playFromCollection = () => {
    setInformationalScreen(null)
    clearNotices()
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
  const discoverFetimon = (id: FetimonId) => {
    const fetimon = fetimonById(id)
    let isNew = false
    let foundCount = runtime.fetimons.read().foundIds.length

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
        appendMatchSecrets(secretsResult.newlyUnlocked.map((item) => ({ id: item.id, title: item.title })))
        const secretBatch = batchProgressNotice({
          kind: 'segredos',
          titles: secretsResult.newlyUnlocked.map((item) => item.title),
          unlockedCount: secretsResult.progress.unlockedIds.length,
          total: SECRET_CATALOG.length,
        })
        if (secretBatch) enqueueNotice(secretBatch)
      }
    }

    if (!isRoundState(gameState) || gameState.mode !== 'classic') {
      if (isNew) {
        userCue('selectVictory', `fetimon:${id}`)
        enqueueNotice({
          title: `${fetimon.name} encontrado!`,
          message: `Adicionado à Coleção FETIN · ${foundCount}/${FETIMONS.length} encontrados.`,
        })
      }
      return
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
        if (isNew) {
          enqueueNotice({
            title: `${fetimon.name} encontrado!`,
            message: `Coleção FETIN ${foundCount}/${FETIMONS.length} · e liberou uma dica grátis.`,
          })
        } else {
          enqueueNotice({
            title: `${fetimon.name} te deu uma dica!`,
            message: 'Uma dica desta rodada foi liberada de graça.',
          })
        }
        return
      }
    }

    recordMatchFetimon(id, isNew, false)

    if (isNew) {
      userCue('selectVictory', `fetimon:${id}`)
      enqueueNotice({
        title: `${fetimon.name} encontrado!`,
        message: `Adicionado à Coleção FETIN · ${foundCount}/${FETIMONS.length} encontrados.`,
      })
      return
    }

    userCue('selectVictory', `fetimon:${id}`)
    enqueueNotice({
      title: `${fetimon.name} passou por aqui!`,
      message: 'Continue de olho — ele pode voltar a dar dicas.',
    })
  }
  const hearRareLine = useCallback((cityId: string) => {
    if (suppressPersistence) return
    if (runtime.secrets.read().rareLineCityIds.includes(cityId)) return
    const secretsResult = runtime.secrets.recordRareLine(cityId)
    setSecretsProgress(secretsResult.progress)
    appendMatchSecrets(secretsResult.newlyUnlocked.map((item) => ({ id: item.id, title: item.title })))
    const secretBatch = batchProgressNotice({
      kind: 'segredos',
      titles: secretsResult.newlyUnlocked.map((item) => item.title),
      unlockedCount: secretsResult.progress.unlockedIds.length,
      total: SECRET_CATALOG.length,
    })
    if (secretBatch) enqueueNotice(secretBatch)
  }, [appendMatchSecrets, enqueueNotice, runtime, suppressPersistence])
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
    {informationalScreen === 'credits' ? <Credits onBack={closeInformational} /> : null}
    {informationalScreen === 'collection' ? <Collection content={content} fetimons={fetimonProgress} travel={travelProgress} achievements={achievementProgress} secrets={secretsProgress} onBack={closeInformational} onPlay={playFromCollection} /> : null}
    {!informationalScreen && !competition && customUi === null && gameState.phase === 'menu' ? <Home featureMedia={featureMedia} secondaryMedia={secondaryFeatureMedia} onChooseMode={openModeSelection} onCollection={() => openInformational('collection')} onCredits={() => openInformational('credits')} /> : null}
    {!informationalScreen && !competition && customUi === null && gameState.phase === 'mode-selection' ? <ModeSelection onSelect={handleModeSelect} onBack={goHome} /> : null}
    {!informationalScreen && competition?.kind === 'setup' ? <CompetitionSetup onBack={() => setCompetition(null)} onConfirm={confirmCompetitionSetup} /> : null}
    {!informationalScreen && customUi === 'setup' ? <CustomSetup onBack={() => setCustomUi(null)} onConfirm={confirmCustomSetup} /> : null}
    {!informationalScreen && competitionActive?.phase === 'handoff' ? <CompetitionHandoff state={competitionActive} onStartTurn={startCompetitionTurn} onAbort={goHome} /> : null}
    {!informationalScreen && competitionActive && (competitionActive.phase === 'leg-summary' || competitionActive.phase === 'match-summary' || competitionActive.phase === 'final') ? <CompetitionSummary state={competitionActive} onContinue={continueCompetition} onHome={goHome} onPlayAgain={replayCompetition} /> : null}
    {showQuiz ? <Quiz content={content} state={gameState} interactionLocked={fetimonCaughtImageIds.includes(currentCity(gameState, content).imageIds[gameState.imageIndex]!)} hintGiftToken={hintGiftToken} onDiscoverFetimon={discoverFetimon} onRareLineHeard={hearRareLine} onHome={goHome} onAnswer={(optionIndex) => { const city = currentCity(gameState, content); userCue(city.correctOptionIndex === optionIndex ? 'selectVictory' : 'selectDefeat', `answer:${gameState.roundIndex}:${optionIndex}`); dispatch({ type: 'answer', optionIndex, atMs: runtime.clock.nowMs() }) }} onHint={() => { userCue('click', `hint:${gameState.roundIndex}:${gameState.hintIndex}`); dispatch({ type: 'hint' }) }} onNavigateImage={(direction) => { userCue('click', `image:${gameState.roundIndex}:${gameState.imageIndex}:${direction}`); dispatch({ type: 'navigate-image', direction, atMs: runtime.clock.nowMs() }) }} onContinue={continueRound} /> : null}
    {showSoloResult ? <ResultExperience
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
      onResultBoardShown={playDeferredResultCue}
      onReplay={replay}
      onCollection={() => openInformational('collection')}
      onHome={goHome}
    /> : null}
    {notices[0] ? <CollectionNotice key={notices[0].id} notice={notices[0]} onDone={dismissNotice} /> : null}
  </ScreenShell>
}


function createRuntime(overrides: AppDependencies): Runtime {
  const storage = overrides.storage === undefined ? browserStorage() : overrides.storage
  const clock = overrides.clock ?? { nowMs: () => Date.now() }
  const replayProfile = createReplayProfileRepository(storage, content.cities.map((city) => city.id))
  const session = createGameSession(content, {
    clock,
    rng: overrides.rng ?? { next: () => Math.random() },
    replayHistory: () => replayProfile.read(),
  })
  return {
    content,
    session,
    storage,
    audio: overrides.audio ?? createDefaultAudio(),
    clock,
    resultId: overrides.resultId ?? defaultResultId,
    date: overrides.date ?? (() => new Date().toISOString()),
    // Collection repos always use real storage; preview routes suppress writes via suppressPersistence.
    fetimons: createFetimonCollectionRepository(storage),
    travel: createTravelStampRepository(storage, content.cities.length),
    achievements: createAchievementRepository(storage),
    replayProfile,
    secrets: createSecretsRepository(storage),
  }
}

function prefetchFirstPlannedClue(content: ContentManifest, state: GameState): void {
  if (state.phase !== 'active-round') return
  const cityId = state.cityOrder[0]
  if (!cityId) return
  prefetchNextLikelyClue(content, cityId, {
    preload: (url) => {
      const image = new Image()
      image.src = url
    },
  }, state.roundPlans[0]?.initialImageIndex ?? 0)
}

function initialState(runtime: Runtime): GameState {
  const route = screenFromLocation()
  if (route === 'modes') return runtime.session.dispatch({ type: 'open-mode-selection' })
  // Legacy deep-link: old instructions URL now starts that mode immediately.
  if (route === 'quiz' || route === 'instructions') {
    const mode = new URLSearchParams(window.location.search).get('mode') === 'challenge' ? 'challenge' : 'classic'
    return runtime.session.start(mode)
  }
  if (route === 'result') return createReviewResult(runtime.session, runtime.content)
  return runtime.session.getState()
}

function browserStorage(): StorageLike | null {
  try { return window.localStorage } catch { return null }
}

function createDefaultAudio(): BrowserAudioAdapter {
  return createBrowserAudioAdapter({
    createAudio: (src): AudioElementLike => {
      if (typeof Audio === 'function') return new Audio(src)
      return { loop: false, volume: 1, play: async () => undefined, pause: () => undefined }
    },
  })
}

function defaultResultId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function screenFromLocation(): TechnicalScreen | 'instructions' {
  const screen = new URLSearchParams(window.location.search).get('screen')
  if (screen === 'instructions') return 'instructions'
  return screen === 'modes' || screen === 'quiz' || screen === 'result' || screen === 'credits' || screen === 'collection' ? screen : 'home'
}

function technicalScreenFor(state: GameState): TechnicalScreen {
  return state.phase === 'mode-selection'
    ? 'modes'
    : state.phase === 'active-round' || state.phase === 'answered-feedback'
      ? 'quiz'
      : isResultState(state) ? 'result' : 'home'
}

function visibleScreenFor(state: GameState): TechnicalScreen {
  return technicalScreenFor(state)
}

function isRoundState(state: GameState): state is RoundState {
  return state.phase === 'active-round' || state.phase === 'answered-feedback'
}

function isResultState(state: GameState): state is Extract<GameState, { phase: 'result-completed' | 'result-timeout' }> {
  return state.phase === 'result-completed' || state.phase === 'result-timeout'
}
