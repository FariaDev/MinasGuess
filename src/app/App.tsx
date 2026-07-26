import { useCallback, useEffect, useRef, useState } from 'react'
import manifestJson from '../content/generated/content-manifest.json'
import { currentClueMedia, prefetchNextLikelyClue } from '../content/asset-loader'
import { contentManifestSchema } from '../content/schema'
import { createBrowserAudioAdapter, type AudioElementLike, type BrowserAudioAdapter } from '../audio'
import { currentCity } from '../game-core'
import type { GameClock, GameEvent, GameMode, GameRng, GameState } from '../game-core'
import { finishMatch } from './commands/finish-match'
import type { StorageLike } from '../persistence/storage'
import { createGameSession, createReviewResult, type GameSession } from './session'
import { Credits, Home, Instructions, ModeSelection, Quiz, Result, ScreenShell, type RoundState } from '../screens'

type TechnicalScreen = 'home' | 'modes' | 'instructions' | 'quiz' | 'result' | 'credits'
type InformationalScreen = 'credits' | null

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
  effectStorage: StorageLike | null
  audio: BrowserAudioAdapter
  clock: GameClock
  resultId: () => string
  date: () => string
  reviewMode: boolean
}>

type FinishOutput = ReturnType<typeof finishMatch>

export function App({ dependencies = {} }: Readonly<{ dependencies?: AppDependencies }>) {
  const [runtime] = useState(() => createRuntime(dependencies))
  const [gameState, setGameState] = useState<GameState>(() => initialState(runtime))
  const [informationalScreen, setInformationalScreen] = useState<InformationalScreen>(() => screenFromLocation() === 'credits' ? 'credits' : null)
  const [finishOutput, setFinishOutput] = useState<FinishOutput | null>(null)
  const [currentAttemptId, setCurrentAttemptId] = useState<string | null>(null)
  const resultIdRef = useRef<string | null>(null)
  const finalizedResultIdRef = useRef<string | null>(null)
  const previousPhaseRef = useRef<GameState['phase'] | null>(null)
  const audioDisposeTimerRef = useRef<number | null>(null)
  const roundActive = isRoundState(gameState)
  const prefetchCityId = roundActive ? gameState.cityOrder[gameState.roundIndex + 1] : undefined
  const feedbackDeadline = gameState.phase === 'answered-feedback' ? gameState.continueAvailableAtMs : null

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
    void runtime.audio.unlock().then(() => runtime.audio.playCue(cue, cueId))
  }, [runtime])

  const selectMode = useCallback((mode: GameMode) => {
    setInformationalScreen(null)
    userCue('select', `mode:${mode}`)
    const next = runtime.session.selectMode(mode)
    setGameState(next)
    updateUrlFor(next)
  }, [runtime, updateUrlFor, userCue])

  const startMode = useCallback((mode: GameMode) => {
    userCue('transition', `start:${mode}`)
    const next = runtime.session.start(mode)
    setGameState(next)
    updateUrlFor(next)
  }, [runtime, updateUrlFor, userCue])

  const goHome = useCallback(() => {
    setInformationalScreen(null)
    resultIdRef.current = null
    finalizedResultIdRef.current = null
    setCurrentAttemptId(null)
    setFinishOutput(null)
    const next = runtime.session.home()
    setGameState(next)
    updateUrlFor(next)
  }, [runtime, updateUrlFor])

  const replay = useCallback(() => {
    resultIdRef.current = null
    finalizedResultIdRef.current = null
    setCurrentAttemptId(null)
    setFinishOutput(null)
    userCue('click', 'result:replay')
    const next = runtime.session.replay()
    setGameState(next)
    updateUrlFor(next)
  }, [runtime, updateUrlFor, userCue])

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
    finalizedResultIdRef.current = resultId
    const output = finishMatch({
      result: gameState.result,
      resultId,
      date: runtime.date(),
      content: runtime.content,
      storage: runtime.effectStorage,
      audio: runtime.audio,
    })
    setFinishOutput(output)
  }, [gameState, runtime])

  useEffect(() => {
    if (!roundActive) return
    let previousMs = runtime.clock.nowMs()
    const timerId = window.setInterval(() => {
      const nowMs = runtime.clock.nowMs()
      const deltaMs = nowMs - previousMs
      previousMs = nowMs
      if (deltaMs > 0) dispatch({ type: 'tick', deltaMs })
    }, 50)
    return () => window.clearInterval(timerId)
  }, [dispatch, roundActive, runtime])

  useEffect(() => {
    const previousPhase = previousPhaseRef.current
    if (previousPhase === 'active-round' && gameState.phase === 'answered-feedback' && gameState.outcome === null) {
      userCue('suspenseDefeat', `round-timeout:${gameState.roundIndex}`)
    }
    previousPhaseRef.current = gameState.phase
  }, [gameState, userCue])

  useEffect(() => {
    if (feedbackDeadline === null) return
    const delayMs = Math.max(0, feedbackDeadline - runtime.clock.nowMs())
    const timerId = window.setTimeout(() => dispatch({ type: 'tick', deltaMs: delayMs }), delayMs)
    return () => window.clearTimeout(timerId)
  }, [dispatch, feedbackDeadline, runtime])

  useEffect(() => {
    if (!prefetchCityId) return
    prefetchNextLikelyClue(runtime.content, prefetchCityId, {
      preload: (url) => {
        const image = new Image()
        image.src = url
      },
    })
  }, [prefetchCityId, runtime.content])

  const currentScreen = informationalScreen ?? visibleScreenFor(gameState)
  const openModeSelection = () => {
    userCue('click', 'navigation:mode-selection')
    dispatch({ type: 'open-mode-selection' })
  }
  const openCredits = () => {
    setInformationalScreen('credits')
    window.history.replaceState({}, '', '?screen=credits')
  }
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
    {informationalScreen === 'credits' ? <Credits onBack={goHome} /> : null}
    {!informationalScreen && gameState.phase === 'menu' ? <Home featureMedia={featureMedia} secondaryMedia={secondaryFeatureMedia} demoCuriosity={featureCity.curiosity} showcase={homeShowcase} onChooseMode={openModeSelection} onCredits={openCredits} /> : null}
    {!informationalScreen && gameState.phase === 'mode-selection' ? <ModeSelection onSelect={selectMode} onBack={goHome} /> : null}
    {!informationalScreen && gameState.phase === 'instructions' ? <Instructions mode={gameState.mode} featureMedia={featureMedia} onHome={goHome} onChooseMode={openModeSelection} onStart={() => startMode(gameState.mode)} /> : null}
    {!informationalScreen && isRoundState(gameState) ? <Quiz content={content} state={gameState} onHome={goHome} onAnswer={(optionIndex) => { const city = currentCity(gameState, content); userCue(city.correctOptionIndex === optionIndex ? 'selectVictory' : 'selectDefeat', `answer:${gameState.roundIndex}:${optionIndex}`); dispatch({ type: 'answer', optionIndex, atMs: runtime.clock.nowMs() }) }} onHint={() => { userCue('click', `hint:${gameState.roundIndex}:${gameState.hintIndex}`); dispatch({ type: 'hint' }) }} onNavigateImage={(direction) => { userCue('click', `image:${gameState.roundIndex}:${gameState.imageIndex}:${direction}`); dispatch({ type: 'navigate-image', direction, atMs: runtime.clock.nowMs() }) }} onContinue={continueRound} /> : null}
    {!informationalScreen && isResultState(gameState) ? <Result content={content} state={gameState} currentAttemptId={currentAttemptId} ranking={finishOutput?.ranking ?? null} travelStamp={finishOutput?.travelStamp ?? null} onReplay={replay} onHome={goHome} /> : null}
  </ScreenShell>
}


function createRuntime(overrides: AppDependencies): Runtime {
  const route = screenFromLocation()
  const storage = overrides.storage === undefined ? browserStorage() : overrides.storage
  const reviewMode = route === 'quiz' || route === 'result'
  const session = createGameSession(content, {
    clock: overrides.clock ?? { nowMs: () => Date.now() },
    rng: overrides.rng ?? { next: () => Math.random() },
  })
  return {
    content,
    session,
    storage,
    effectStorage: reviewMode ? createMemoryStorage() : storage,
    audio: overrides.audio ?? createDefaultAudio(),
    clock: overrides.clock ?? { nowMs: () => Date.now() },
    resultId: overrides.resultId ?? defaultResultId,
    date: overrides.date ?? (() => new Date().toISOString()),
    reviewMode,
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

function createMemoryStorage(): StorageLike {
  const values = new Map<string, string>()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) } }
}

function defaultResultId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function screenFromLocation(): TechnicalScreen {
  const screen = new URLSearchParams(window.location.search).get('screen')
  return screen === 'modes' || screen === 'instructions' || screen === 'quiz' || screen === 'result' || screen === 'credits' ? screen : 'home'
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
