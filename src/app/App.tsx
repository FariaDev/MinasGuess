import { useCallback, useEffect, useRef, useState } from 'react'
import manifestJson from '../content/generated/content-manifest.json'
import { currentClueMedia, prefetchNextLikelyClue } from '../content/asset-loader'
import { contentManifestSchema } from '../content/schema'
import { createBrowserAudioAdapter, type AudioElementLike, type BrowserAudioAdapter } from '../audio'
import { FETIMONS, fetimonById, type FetimonId } from '../collectibles/catalog'
import { CollectionNotice } from '../design-system/CollectionNotice'
import {
  batchProgressNotice,
  travelStampNotice,
  type CollectionNoticeMessage,
} from '../design-system/collection-notice-message'
import { currentCity } from '../game-core'
import type { GameClock, GameEvent, GameMode, GameRng, GameState } from '../game-core'
import { finishMatch } from './commands/finish-match'
import { ACHIEVEMENT_CATALOG, createAchievementRepository } from '../persistence/achievements'
import { createFetimonCollectionRepository } from '../persistence/fetimon-collection'
import { SECRET_CATALOG, createSecretsRepository } from '../persistence/secrets'
import type { StorageLike } from '../persistence/storage'
import { createTravelStampRepository } from '../persistence/travel-stamp'
import { createGameSession, createReviewResult, type GameSession } from './session'
import { Collection, Credits, Home, Instructions, ModeSelection, Quiz, Result, ScreenShell, type RoundState } from '../screens'

type TechnicalScreen = 'home' | 'modes' | 'instructions' | 'quiz' | 'result' | 'credits' | 'collection'
type InformationalScreen = 'credits' | 'collection' | null

const content = contentManifestSchema.parse(manifestJson)
const featureCity = content.cities.find((city) => city.id === 'pocos-de-caldas') ?? content.cities[0]!
const featureMedia = currentClueMedia(content, featureCity.id)
const secondaryFeatureMedia = currentClueMedia(content, featureCity.id, 1)
const homeShowcase = ['pocos-de-caldas', 'varginha', 'itajuba', 'lavras', 'caxambu', 'passa-quatro'].map((cityId) => {
  const city = content.cities.find((candidate) => candidate.id === cityId) ?? content.cities[0]!
  return { city, media: currentClueMedia(content, city.id) }
})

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
  const [notices, setNotices] = useState<readonly CollectionNoticeMessage[]>([])
  const resultIdRef = useRef<string | null>(null)
  const finalizedResultIdRef = useRef<string | null>(null)
  const previousPhaseRef = useRef<GameState['phase'] | null>(null)
  const audioDisposeTimerRef = useRef<number | null>(null)
  const noticeSequenceRef = useRef(0)
  const userCueSequenceRef = useRef(0)
  const roundActive = isRoundState(gameState)
  // Single tick source for active-round and feedback (Challenge total must keep draining during feedback).
  const timerActive = roundActive
  const prefetchCityId = roundActive ? gameState.cityOrder[gameState.roundIndex + 1] : undefined

  const updateUrlFor = useCallback((state: GameState) => {
    const screen = technicalScreenFor(state)
    const mode = state.phase === 'instructions' ? `&mode=${state.mode}` : ''
    window.history.replaceState({}, '', `?screen=${screen}${mode}`)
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

  const selectMode = useCallback((mode: GameMode) => {
    setInformationalScreen(null)
    clearNotices()
    enablePersistence()
    userCue('select', `mode:${mode}`)
    const next = runtime.session.selectMode(mode)
    setGameState(next)
    updateUrlFor(next)
  }, [clearNotices, enablePersistence, runtime, updateUrlFor, userCue])

  const startMode = useCallback((mode: GameMode) => {
    clearNotices()
    enablePersistence()
    userCue('transition', `start:${mode}`)
    const next = runtime.session.start(mode)
    setGameState(next)
    updateUrlFor(next)
  }, [clearNotices, enablePersistence, runtime, updateUrlFor, userCue])

  const goHome = useCallback(() => {
    setInformationalScreen(null)
    clearNotices()
    enablePersistence()
    resultIdRef.current = null
    finalizedResultIdRef.current = null
    setCurrentAttemptId(null)
    setFinishOutput(null)
    const next = runtime.session.home()
    setGameState(next)
    updateUrlFor(next)
  }, [clearNotices, enablePersistence, runtime, updateUrlFor])

  const replay = useCallback(() => {
    clearNotices()
    enablePersistence()
    resultIdRef.current = null
    finalizedResultIdRef.current = null
    setCurrentAttemptId(null)
    setFinishOutput(null)
    userCue('click', 'result:replay')
    const next = runtime.session.replay()
    setGameState(next)
    updateUrlFor(next)
  }, [clearNotices, enablePersistence, runtime, updateUrlFor, userCue])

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

    const output = finishMatch({
      result: gameState.result,
      resultId,
      date: runtime.date(),
      content: runtime.content,
      storage: suppressPersistence ? null : runtime.storage,
      audio: runtime.audio,
      travel: runtime.travel,
      achievements: runtime.achievements,
      suppressEffects: suppressPersistence,
    })
    setFinishOutput(output)
    if (output.travelProgress) setTravelProgress(output.travelProgress)
    if (output.achievements) setAchievementProgress(output.achievements)
    const newCityIds = output.travelStamp?.newCityIds ?? []
    const discoveredCount = output.travelProgress
      ? Object.keys(output.travelProgress.discoveredCities).length
      : Object.keys(runtime.travel.read().discoveredCities).length

    if (!suppressPersistence) {
      if (output.travelProgress && newCityIds.length > 0) {
        const newCityNames = newCityIds.map((cityId) => (
          runtime.content.cities.find((city) => city.id === cityId)?.name ?? cityId
        ))
        const notice = travelStampNotice(newCityNames, discoveredCount, runtime.content.cities.length)
        if (notice) enqueueNotice(notice)
      }
      const achievementBatch = batchProgressNotice({
        kind: 'conquistas',
        titles: output.newlyUnlockedAchievements.map((item) => item.title),
        unlockedCount: output.achievements?.unlockedIds.length ?? 0,
        total: ACHIEVEMENT_CATALOG.length,
      })
      if (achievementBatch) enqueueNotice(achievementBatch)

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
      const unlockedPerfectAchievement = output.newlyUnlockedAchievements.some((item) => item.id === 'perfect-run')
      const secretTitlesForNotice = secretsResult.newlyUnlocked
        .filter((item) => !(item.id === 'perfect-secret' && unlockedPerfectAchievement))
        .map((item) => item.title)
      const secretBatch = batchProgressNotice({
        kind: 'segredos',
        titles: secretTitlesForNotice,
        unlockedCount: secretsResult.progress.unlockedIds.length,
        total: SECRET_CATALOG.length,
      })
      if (secretBatch) enqueueNotice(secretBatch)
    }

    // Mark finalized only after side effects succeed so StrictMode can retry after a throw.
    finalizedResultIdRef.current = resultId
  }, [enqueueNotice, gameState, runtime, suppressPersistence])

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
    })
  }, [prefetchCityId, runtime.content])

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

  const currentScreen = informationalScreen ?? visibleScreenFor(gameState)
  const openModeSelection = () => {
    clearNotices()
    enablePersistence()
    userCue('click', 'navigation:mode-selection')
    dispatch({ type: 'open-mode-selection' })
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
    resultIdRef.current = null
    finalizedResultIdRef.current = null
    setCurrentAttemptId(null)
    setFinishOutput(null)
    userCue('click', 'collection:play')
    runtime.session.home()
    const next = runtime.session.dispatch({ type: 'open-mode-selection' })
    setGameState(next)
    updateUrlFor(next)
  }
  const discoverFetimon = (id: FetimonId) => {
    if (suppressPersistence) return
    const discovery = runtime.fetimons.discover(id)
    if (!discovery.isNew) return
    setFetimonProgress(discovery.progress)
    const fetimon = fetimonById(id)
    userCue('selectVictory', `fetimon:${id}`)
    enqueueNotice({
      title: `${fetimon.name} encontrado!`,
      message: `Adicionado à Coleção FETIN · ${discovery.progress.foundIds.length}/${FETIMONS.length} encontrados.`,
    })
    const secretsResult = runtime.secrets.syncCollections({
      discoveredCount: Object.keys(runtime.travel.read().discoveredCities).length,
      fetimonCount: discovery.progress.foundIds.length,
    })
    setSecretsProgress(secretsResult.progress)
    const secretBatch = batchProgressNotice({
      kind: 'segredos',
      titles: secretsResult.newlyUnlocked.map((item) => item.title),
      unlockedCount: secretsResult.progress.unlockedIds.length,
      total: SECRET_CATALOG.length,
    })
    if (secretBatch) enqueueNotice(secretBatch)
  }
  const hearRareLine = useCallback((cityId: string) => {
    if (suppressPersistence) return
    if (runtime.secrets.read().rareLineCityIds.includes(cityId)) return
    const secretsResult = runtime.secrets.recordRareLine(cityId)
    setSecretsProgress(secretsResult.progress)
    const secretBatch = batchProgressNotice({
      kind: 'segredos',
      titles: secretsResult.newlyUnlocked.map((item) => item.title),
      unlockedCount: secretsResult.progress.unlockedIds.length,
      total: SECRET_CATALOG.length,
    })
    if (secretBatch) enqueueNotice(secretBatch)
  }, [enqueueNotice, runtime, suppressPersistence])
  const continueRound = () => {
    if (!isRoundState(gameState)) return
    const atMs = gameState.phase === 'answered-feedback'
      ? Math.max(runtime.clock.nowMs(), gameState.continueAvailableAtMs)
      : runtime.clock.nowMs()
    const isLastRound = gameState.roundIndex === gameState.cityOrder.length - 1
    if (!isLastRound) userCue('transition', `round:${gameState.roundIndex + 1}`)
    dispatch({ type: isLastRound ? 'finish' : 'continue', atMs })
  }
  return <ScreenShell screen={currentScreen} onHome={goHome}>
    {informationalScreen === 'credits' ? <Credits onBack={closeInformational} /> : null}
    {informationalScreen === 'collection' ? <Collection content={content} fetimons={fetimonProgress} travel={travelProgress} achievements={achievementProgress} secrets={secretsProgress} onBack={closeInformational} onPlay={playFromCollection} /> : null}
    {!informationalScreen && gameState.phase === 'menu' ? <Home featureMedia={featureMedia} secondaryMedia={secondaryFeatureMedia} demoCuriosity={featureCity.curiosity} showcase={homeShowcase} cityCount={content.cities.length} onChooseMode={openModeSelection} onCollection={() => openInformational('collection')} onCredits={() => openInformational('credits')} /> : null}
    {!informationalScreen && gameState.phase === 'mode-selection' ? <ModeSelection onSelect={selectMode} onBack={goHome} /> : null}
    {!informationalScreen && gameState.phase === 'instructions' ? <Instructions mode={gameState.mode} featureMedia={featureMedia} onHome={goHome} onChooseMode={openModeSelection} onStart={() => startMode(gameState.mode)} /> : null}
    {!informationalScreen && isRoundState(gameState) ? <Quiz content={content} state={gameState} foundFetimonIds={fetimonProgress.foundIds} onDiscoverFetimon={discoverFetimon} onRareLineHeard={hearRareLine} onHome={goHome} onAnswer={(optionIndex) => { const city = currentCity(gameState, content); userCue(city.correctOptionIndex === optionIndex ? 'selectVictory' : 'selectDefeat', `answer:${gameState.roundIndex}:${optionIndex}`); dispatch({ type: 'answer', optionIndex, atMs: runtime.clock.nowMs() }) }} onHint={() => { userCue('click', `hint:${gameState.roundIndex}:${gameState.hintIndex}`); dispatch({ type: 'hint' }) }} onNavigateImage={(direction) => { userCue('click', `image:${gameState.roundIndex}:${gameState.imageIndex}:${direction}`); dispatch({ type: 'navigate-image', direction, atMs: runtime.clock.nowMs() }) }} onContinue={continueRound} /> : null}
    {!informationalScreen && isResultState(gameState) ? <Result content={content} state={gameState} currentAttemptId={currentAttemptId} ranking={finishOutput?.ranking ?? null} travelStamp={finishOutput?.travelStamp ?? null} previewMode={suppressPersistence} onReplay={replay} onCollection={() => openInformational('collection')} onHome={goHome} /> : null}
    {notices[0] ? <CollectionNotice key={notices[0].id} notice={notices[0]} onDone={dismissNotice} /> : null}
  </ScreenShell>
}


function createRuntime(overrides: AppDependencies): Runtime {
  const storage = overrides.storage === undefined ? browserStorage() : overrides.storage
  const session = createGameSession(content, {
    clock: overrides.clock ?? { nowMs: () => Date.now() },
    rng: overrides.rng ?? { next: () => Math.random() },
  })
  return {
    content,
    session,
    storage,
    audio: overrides.audio ?? createDefaultAudio(),
    clock: overrides.clock ?? { nowMs: () => Date.now() },
    resultId: overrides.resultId ?? defaultResultId,
    date: overrides.date ?? (() => new Date().toISOString()),
    // Collection repos always use real storage; preview routes suppress writes via suppressPersistence.
    fetimons: createFetimonCollectionRepository(storage),
    travel: createTravelStampRepository(storage, content.cities.length),
    achievements: createAchievementRepository(storage),
    secrets: createSecretsRepository(storage),
  }
}

function initialState(runtime: Runtime): GameState {
  const route = screenFromLocation()
  if (route === 'modes') return runtime.session.dispatch({ type: 'open-mode-selection' })
  if (route === 'instructions') {
    const mode = new URLSearchParams(window.location.search).get('mode') === 'challenge' ? 'challenge' : 'classic'
    return runtime.session.selectMode(mode)
  }
  if (route === 'quiz') return runtime.session.start('classic')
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

function screenFromLocation(): TechnicalScreen {
  const screen = new URLSearchParams(window.location.search).get('screen')
  return screen === 'modes' || screen === 'instructions' || screen === 'quiz' || screen === 'result' || screen === 'credits' || screen === 'collection' ? screen : 'home'
}

function technicalScreenFor(state: GameState): TechnicalScreen {
  return state.phase === 'mode-selection'
    ? 'modes'
    : state.phase === 'instructions'
    ? 'instructions'
    : state.phase === 'active-round' || state.phase === 'answered-feedback'
      ? 'quiz'
      : isResultState(state) ? 'result' : 'home'
}

function visibleScreenFor(state: GameState): TechnicalScreen | 'instructions' {
  return state.phase === 'instructions' ? 'instructions' : technicalScreenFor(state)
}

function isRoundState(state: GameState): state is RoundState {
  return state.phase === 'active-round' || state.phase === 'answered-feedback'
}

function isResultState(state: GameState): state is Extract<GameState, { phase: 'result-completed' | 'result-timeout' }> {
  return state.phase === 'result-completed' || state.phase === 'result-timeout'
}
