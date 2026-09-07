import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FetimonPlacement } from '../collectibles/catalog'
import * as fetimonReward from '../collectibles/fetimon-reward'
import * as fetimonSpawn from '../collectibles/fetimon-spawn'
import { THEMATIC_ROUTES } from '../game-core'
import { rulesForMode } from '../game-core/rules'
import * as quizRareLine from '../screens/quiz-rare-line'
import { App, type AppDependencies, type AppScreenOverrides } from './App'
import { ModeSelection } from '../screens/ModeSelection'
import { Quiz } from '../screens/Quiz'
import type { BrowserAudioAdapter } from '../audio'
import { customRankingStorageKey } from '../persistence/ranking'
import type { StorageLike } from '../persistence/storage'
import type { EnumerableStorage } from '../persistence/backup'
import manifestJson from '../content/generated/content-manifest.json'
import type { ContentManifest } from '../content/schema'

const testContent = manifestJson as ContentManifest
const testScreens = { ModeSelection, Quiz } satisfies AppScreenOverrides

const testLobinoPlacement: FetimonPlacement = {
  fetimonId: 'lobino',
  imageId: 'varginha-2',
  topPercent: 32,
  leftPercent: 20,
  compactTopPercent: 37,
  compactLeftPercent: 45,
  widthPercent: 11.2,
  artScalePercent: 57,
}

function mockLobinoSpawn() {
  return vi.spyOn(fetimonSpawn, 'resolveFetimonSpawn').mockImplementation((input) => {
    if (!input.enabled) return null
    // Force a visible Lobino on the second clue so App flows stay deterministic.
    if (input.imageId.endsWith('-2')) {
      return { ...testLobinoPlacement, imageId: input.imageId }
    }
    return null
  })
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  window.history.replaceState({}, '', '/')
})

describe('web application slice', () => {
  it('offers an emergency copy when browser storage is unavailable', () => {
    const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:emergency')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    render(<App content={testContent} screens={testScreens} dependencies={{ storage: null }} />)
    expect(screen.getByRole('complementary', { name: 'Salvamento do progresso' })).toHaveTextContent('Não foi possível salvar neste navegador')
    fireEvent.click(screen.getByRole('button', { name: 'Baixar cópia desta aba' }))
    expect(download).toHaveBeenCalledOnce()
    expect(screen.getByText(/Download iniciado/)).toBeVisible()
  })

  it('shows a storage failure after a discovery and returning Home without claiming the data was saved', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const storage = new EnumerableMemoryStorage()
    vi.spyOn(storage, 'setItem').mockImplementation(() => { throw new Error('quota') })
    render(<App content={testContent} screens={testScreens} dependencies={{ storage, clock: { nowMs: () => nowMs } }} />)
    expect(screen.queryByRole('complementary', { name: 'Salvamento do progresso' })).not.toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))
    fireEvent.click(screen.getByTestId('answer-option-1'))
    nowMs = 300
    act(() => { vi.advanceTimersByTime(300) })
    fireEvent.click(screen.getByTestId('quiz-continue'))
    fireEvent.click(screen.getByRole('button', { name: /Quero conhecer:/ }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Ir para Home do MinasGuess' }))
    expect(screen.getByRole('complementary', { name: 'Salvamento do progresso' })).toHaveTextContent('podem se perder ao recarregar')
  })

  it('rejects a late click before the scheduler wakes without playing a victory cue', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const audio = fakeAudio()
    render(<App content={testContent} screens={testScreens} dependencies={{ storage: memory(), audio, clock: { nowMs: () => nowMs } }} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))
    const correctOption = screen.getByTestId('quiz-screen').getAttribute('data-correct-option')
    nowMs = 30_001
    fireEvent.click(screen.getByTestId(`answer-option-${correctOption}`))
    await act(async () => { await Promise.resolve() })
    expect(screen.getByTestId('quiz-feedback')).toHaveTextContent('Tempo esgotado')
    expect(audio.playCue).not.toHaveBeenCalledWith('selectVictory', expect.anything())
    expect(audio.playCue).toHaveBeenCalledWith('suspenseDefeat', interactionCue('round-timeout:0'))
  })

  it('keeps Home scrollable and exposes the photographic navigation and game entry point', () => {
    render(<App content={testContent} screens={testScreens} />)
    expect(screen.getByRole('heading', { name: /reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()
    expect(screen.getByRole('heading', { name: /toda cidade deixa pistas/i })).toBeVisible()
    expect(screen.queryByRole('heading', { name: /como funciona/i })).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible()
    expect(screen.getAllByRole('button', { name: 'Jogar agora' })[0]).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Créditos e fontes das imagens' })).not.toBeInTheDocument()
  })

  it('opens Competition and Personalizado setups from mode selection', async () => {
    render(<App content={testContent} screens={testScreens} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('tab', { name: 'Competição' }))
    fireEvent.click(screen.getByRole('button', { name: 'Montar disputa' }))
    expect(await screen.findByRole('heading', { name: /Montar disputa/i })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Melhor de 5' })).toBeVisible()
    // Setup "← Voltar" returns to mode selection (core phase stays mode-selection).
    fireEvent.click(screen.getByRole('button', { name: '← Voltar' }))
    expect(screen.getByRole('heading', { name: /Escolha o modo/i })).toBeVisible()

    fireEvent.click(screen.getByRole('tab', { name: 'Personalizado' }))
    fireEvent.click(screen.getByRole('button', { name: 'Montar rota' }))
    expect(await screen.findByRole('heading', { name: /Personalizado|Montar|regras/i })).toBeVisible()
  })

  it('runs a Competition leg from setup to handoff and summary without solo result effects', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const storage = memory()
    render(<App content={testContent} screens={testScreens} dependencies={{
      storage,
      clock: { nowMs: () => nowMs },
      rng: { next: () => 0.999 },
      resultId: () => 'competition-leg-result',
      date: () => '2026-08-24T00:00:00.000Z',
    }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('tab', { name: 'Competição' }))
    fireEvent.click(screen.getByRole('button', { name: 'Montar disputa' }))
    await settleDynamicImports()
    fireEvent.click(screen.getByRole('button', { name: 'Começar disputa' }))
    await settleDynamicImports()
    expect(screen.getByRole('heading', { name: /Vez de/i })).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Começar minha vez' }))
    for (let round = 0; round < 6; round += 1) {
      fireEvent.click(screen.getByTestId('answer-option-1'))
      await act(async () => { await Promise.resolve() })
      nowMs += 250
      act(() => { vi.advanceTimersByTime(250) })
      continueThroughTourism()
    }

    await settleDynamicImports()
    expect(screen.getByRole('heading', { name: /terminou/i })).toBeVisible()
    expect(screen.queryByTestId('result-screen')).not.toBeInTheDocument()
    expect(screen.queryByTestId('post-match-journey')).not.toBeInTheDocument()
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
    expect(storage.getItem('minasguess_replay_profile_v2')).toBeNull()
    expect(storage.getItem('minasguess_travel_progress_v1')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Passar para/i }))
    expect(screen.getByRole('heading', { name: /Vez de/i })).toBeVisible()
  })

  it('keeps navigation silent except for cues and exposes no mute control', async () => {
    const audio = fakeAudio()
    render(<App content={testContent} screens={testScreens} dependencies={{ audio }} />)

    fireEvent.pointerDown(document.body)
    expect(audio.unlock).toHaveBeenCalled()
    expect(screen.queryByRole('button', { name: /(?:Ativar|Desativar) som/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    await act(async () => { await Promise.resolve() })
    expect(audio.unlock).toHaveBeenCalled()
    expect(audio.playCue).toHaveBeenCalledWith('click', interactionCue('navigation:mode-selection'))
  })

  it('keeps browser audio alive through the StrictMode development remount', async () => {
    const play = vi.fn(async () => undefined)
    const AudioConstructor = vi.fn(function AudioElement() {
      return { loop: false, volume: 1, play, pause: vi.fn() }
    })
    vi.stubGlobal('Audio', AudioConstructor)

    render(<StrictMode><App content={testContent} screens={testScreens} dependencies={{ storage: null }} /></StrictMode>)
    fireEvent.pointerDown(document.body)
    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    await act(async () => { await Promise.resolve() })

    expect(AudioConstructor).toHaveBeenCalledWith('/audio/mg_audio_botao_click.mp3')
    expect(play).toHaveBeenCalled()
  })

  it('runs navigation, hint penalty, answer feedback, six rounds, persistence, audio, replay, and home', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const storage = memory()
    const audio = fakeAudio()
    const dependencies: AppDependencies = {
      storage,
      audio,
      clock: { nowMs: () => nowMs },
      rng: { next: () => 0.999 },
      resultId: () => 'integration-result',
      date: () => '2026-07-11T00:00:00.000Z',
    }

    render(<App content={testContent} screens={testScreens} dependencies={dependencies} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))
    await act(async () => { await Promise.resolve() })
    expect(window.location.search).toBe('?screen=quiz')
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('transition', interactionCue('start:classic'))
    expect(screen.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Usar dica' })).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Usar dica' }))
    expect(screen.getAllByText(/santuário histórico e vida universitária/i)[0]).toBeVisible()
    const firstCorrectOption = Number(screen.getByTestId('quiz-screen').getAttribute('data-correct-option'))
    const firstWrongOption = firstCorrectOption === 1 ? 2 : 1
    fireEvent.click(screen.getByTestId(`answer-option-${firstWrongOption}`))
    act(() => { vi.advanceTimersByTime(160) })
    expect(screen.getByTestId('quiz-feedback')).toBeVisible()
    expect(screen.getByTestId('quiz-feedback-title')).toBeVisible()
    expect(screen.getByTestId('quiz-question')).toHaveTextContent(/Santa Rita do Sapucaí|Itajubá/)
    expect(screen.getByTestId('quiz-feedback-body')).toHaveTextContent(/Você escolheu .+\. A cidade era .+\./)
    expect(screen.getByTestId('curiosity-speech')).toBeVisible()
    expect(screen.getByTestId('curiosity-speech')).toHaveTextContent(/Curiosidade/)
    expect(screen.getByTestId('curiosity-speech')).toHaveTextContent(/Santuário de Santa Rita de Cássia.*Inatel/i)
    const learnMore = screen.getByTestId('quiz-learn-more')
    expect(learnMore).toBeVisible()
    expect(learnMore.getAttribute('href') ?? '').toMatch(/wikipedia\.org/)
    expect(screen.queryByTestId('quiz-feedback-learn-more')).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Saiba mais' })).toHaveLength(1)
    expect(screen.queryByTestId('quiz-neutral-status')).not.toBeInTheDocument()
    expect(screen.getByTestId('quiz-continue')).toBeDisabled()
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('selectDefeat', interactionCue(`answer:0:${firstWrongOption}`))

    act(() => {
      nowMs += 250
      vi.advanceTimersByTime(250)
    })
    const continueButton = screen.getByTestId('quiz-continue')
    expect(continueButton).toHaveTextContent(/Conhecer /)
    expect(continueButton).toBeEnabled()
    fireEvent.click(continueButton)
    fireEvent.click(screen.getByTestId('tourism-transition-continue'))
    await act(async () => { await Promise.resolve() })
    expect(screen.getByLabelText('Parada 2 de 6: 00:30')).toBeVisible()
    expect(audio.playCue).toHaveBeenCalledWith('transition', interactionCue('round:1'))
    expect(audio.unlock).toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Ir para Home do MinasGuess' }))
    expect(screen.getByRole('heading', { name: /reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()
  })

  it('starts Challenge with one clue, no hints, and both timers visible', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const audio = fakeAudio()
    const dependencies: AppDependencies = {
      clock: { nowMs: () => nowMs },
      rng: { next: () => 0.999 },
      audio,
    }

    render(<App content={testContent} screens={testScreens} dependencies={dependencies} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('tab', { name: 'Desafio' }))
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Desafio' }))

    expect(screen.getByLabelText(/Parada 1 de 6: 00:15, Tempo total: 01:30/)).toBeVisible()
    expect(screen.getByText(/Uma pista · bônus por tempo restante/i)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Usar dica' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mostrar pista 1' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mostrar pista 2' })).not.toBeInTheDocument()

    act(() => {
      nowMs += 15_000
      vi.advanceTimersByTime(15_000)
    })
    expect(screen.getByTestId('quiz-feedback-title')).toBeVisible()
    expect(screen.getByTestId('quiz-feedback')).toBeVisible()
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('suspenseDefeat', interactionCue('round-timeout:0'))
  })

  it('keeps draining the round across a clue navigation inside the scheduler window', () => {
    vi.useFakeTimers()
    const time = createTestClock()
    render(<App content={testContent} screens={testScreens} dependencies={{ clock: time.clock, rng: { next: () => 0.999 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))

    time.advanceBy(80)
    switchToOtherClue()
    time.advanceBy(160)

    const remainingMs = Number(screen.getByTestId('quiz-screen').getAttribute('data-round-remaining-ms'))
    expect(remainingMs).toBeGreaterThanOrEqual(29_740)
    expect(remainingMs).toBeLessThanOrEqual(29_780)
  })

  it('does not freeze the round while clues alternate for one second', () => {
    vi.useFakeTimers()
    const time = createTestClock()
    render(<App content={testContent} screens={testScreens} dependencies={{ clock: time.clock, rng: { next: () => 0.999 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))

    const firstClue = screen.getByRole('button', { name: 'Mostrar pista 1' })
    const secondClue = screen.getByRole('button', { name: 'Mostrar pista 2' })
    for (let step = 0; step < 12; step += 1) {
      time.advanceBy(80)
      const target = firstClue.getAttribute('aria-pressed') === 'true' ? secondClue : firstClue
      fireEvent.click(target)
    }
    time.advanceBy(40)

    const remainingMs = Number(screen.getByTestId('quiz-screen').getAttribute('data-round-remaining-ms'))
    expect(remainingMs).toBeGreaterThanOrEqual(29_020)
    expect(remainingMs).toBeLessThanOrEqual(29_060)
  })

  it('keeps Challenge total time continuous across an answer and its feedback', () => {
    vi.useFakeTimers()
    const time = createTestClock()
    render(<App content={testContent} screens={testScreens} dependencies={{ clock: time.clock, rng: { next: () => 0.999 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('tab', { name: 'Desafio' }))
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Desafio' }))

    time.advanceBy(120)
    time.advanceBy(80)
    fireEvent.click(screen.getByTestId('answer-option-1'))
    time.advanceBy(160)

    const remainingMs = Number(screen.getByTestId('quiz-screen').getAttribute('data-total-remaining-ms'))
    expect(remainingMs).toBeGreaterThanOrEqual(89_620)
    expect(remainingMs).toBeLessThanOrEqual(89_660)
  })

  it('does not extend the round when a clue changes just before its deadline', () => {
    vi.useFakeTimers()
    const time = createTestClock()
    render(<App content={testContent} screens={testScreens} dependencies={{ clock: time.clock, rng: { next: () => 0.999 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))

    for (let step = 0; step < 119; step += 1) time.advanceBy(250)
    time.advanceBy(119)
    switchToOtherClue()
    time.advanceBy(131)

    expect(screen.getByTestId('quiz-screen')).toHaveAttribute('data-phase', 'answered-feedback')
    expect(screen.getByTestId('quiz-feedback-body')).toHaveTextContent(/O tempo acabou\. A cidade era .+\./i)
  })

  it('lets people compare clues and start a mode from Home', async () => {
    render(<App content={testContent} screens={testScreens} />)

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 2 de 4' }))
    expect(screen.getByTestId('atlas-clue-viewer')).toHaveTextContent('Pista 2 de 4')

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('tab', { name: 'Desafio' }))
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Desafio' }))
    await act(async () => { await Promise.resolve() })
    expect(window.location.search).toBe('?screen=quiz')
    expect(screen.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()
  })

  it('discovers Lobino in Varginha, persists it, and exposes it in the Collection', async () => {
    vi.useFakeTimers()
    const spawnSpy = mockLobinoSpawn()
    const grantSpy = vi.spyOn(fetimonReward, 'shouldGrantFetimonFreeHint').mockReturnValue(false)
    const storage = memory()
    const audio = fakeAudio()
    render(<App content={testContent} screens={testScreens} dependencies={{ storage, audio, rng: { next: () => 0 }, clock: { nowMs: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))
    // Spawn mock only places on image 2 (or we still navigate for the classic flow).
    expect(screen.queryByRole('button', { name: 'Fetimon escondido: Lobino' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar pista 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fetimon escondido: Lobino' }))
    expect(storage.getItem('minasguess_fetimon_collection_v1')).toContain('lobino')
    act(() => { vi.advanceTimersByTime(160) })

    expect(screen.queryByRole('button', { name: 'Fetimon escondido: Lobino' })).not.toBeInTheDocument()
    const receipt = screen.getByTestId('fetimon-discovery-receipt')
    expect(receipt).toHaveTextContent('Novo na coleção')
    expect(receipt).toHaveTextContent('Lobino')
    expect(receipt).toHaveTextContent('1/3')
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('selectVictory', interactionCue('fetimon:lobino'))

    fireEvent.click(screen.getByRole('button', { name: 'Ir para Home do MinasGuess' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Coleção' })[0]!)
    await settleDynamicImports()
    expect(screen.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
    expect(screen.getByText('Lobino')).toBeVisible()
    expect(screen.getAllByText('Fetimon não encontrado')).toHaveLength(2)
    expect(screen.getByTestId('collection-fetimon-rail').querySelectorAll('[data-fetimon-card]')).toHaveLength(3)
    grantSpy.mockRestore()
    spawnSpy.mockRestore()
  })

  it('keeps Fetimons out of Challenge clues', () => {
    render(<App content={testContent} screens={testScreens} dependencies={{ rng: { next: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('tab', { name: 'Desafio' }))
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Desafio' }))

    expect(screen.queryByRole('button', { name: /Fetimon escondido/i })).not.toBeInTheDocument()
  })

  it('re-meets an already collected Fetimon with only local microfeedback', async () => {
    vi.useFakeTimers()
    const spawnSpy = mockLobinoSpawn()
    const grantSpy = vi.spyOn(fetimonReward, 'shouldGrantFetimonFreeHint').mockReturnValue(false)
    const storage = memory()
    preloadFetimon(storage, ['lobino'])
    const audio = fakeAudio()
    render(<App content={testContent} screens={testScreens} dependencies={{ storage, audio, rng: { next: () => 0 }, clock: { nowMs: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar pista 2' }))
    expect(screen.getByRole('button', { name: 'Fetimon escondido: Lobino' })).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Fetimon escondido: Lobino' }))
    expect(storage.getItem('minasguess_fetimon_collection_v1')).toContain('lobino')
    expect(screen.getByTestId('fetimon-repeat-feedback')).toHaveTextContent('Lobino já estava na coleção.')
    expect(screen.queryByTestId('fetimon-discovery-receipt')).not.toBeInTheDocument()
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('selectVictory', interactionCue('fetimon:lobino'))
    grantSpy.mockRestore()
    spawnSpy.mockRestore()
  })

  it('keeps Fetimon free-hint feedback inside the hint sheet', async () => {
    vi.useFakeTimers()
    const spawnSpy = mockLobinoSpawn()
    const grantSpy = vi.spyOn(fetimonReward, 'shouldGrantFetimonFreeHint').mockReturnValue(true)
    const storage = memory()
    // Already collected: the hint sheet identifies the reunion without another overlay.
    preloadFetimon(storage, ['lobino'])
    const audio = fakeAudio()
    render(<App content={testContent} screens={testScreens} dependencies={{ storage, audio, rng: { next: () => 0 }, clock: { nowMs: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar pista 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fetimon escondido: Lobino' }))

    expect(screen.getByTestId('fetimon-gift-context')).toHaveTextContent('Reencontro na coleção')
    expect(screen.getByTestId('fetimon-gift-context')).toHaveTextContent('A dica foi liberada sem custo.')
    expect(screen.queryByTestId('fetimon-repeat-feedback')).not.toBeInTheDocument()
    expect(screen.getAllByText(/Dica do Fetimon · grátis|inclui dica grátis do Fetimon/).length).toBeGreaterThan(0)
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('selectVictory', interactionCue('fetimon-free-hint:0'))
    grantSpy.mockRestore()
    spawnSpy.mockRestore()
  })

  it('folds a new Fetimon and its free hint into one hint-sheet message', () => {
    vi.useFakeTimers()
    const spawnSpy = mockLobinoSpawn()
    const grantSpy = vi.spyOn(fetimonReward, 'shouldGrantFetimonFreeHint').mockReturnValue(true)
    const storage = memory()
    render(<App content={testContent} screens={testScreens} dependencies={{ storage, rng: { next: () => 0 }, clock: { nowMs: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar pista 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fetimon escondido: Lobino' }))

    const context = screen.getByTestId('fetimon-gift-context')
    expect(context).toHaveTextContent('Novo na coleção')
    expect(context).toHaveTextContent('Coleção FETIN · 1/3')
    expect(screen.queryByTestId('fetimon-discovery-receipt')).not.toBeInTheDocument()
    grantSpy.mockRestore()
    spawnSpy.mockRestore()
  })

  it('closes the enlarged photo before presenting a gifted hint', () => {
    vi.useFakeTimers()
    const spawnSpy = mockLobinoSpawn()
    const grantSpy = vi.spyOn(fetimonReward, 'shouldGrantFetimonFreeHint').mockReturnValue(true)
    const storage = memory()
    preloadFetimon(storage, ['lobino'])
    render(<App content={testContent} screens={testScreens} dependencies={{ storage, rng: { next: () => 0 }, clock: { nowMs: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar pista 2' }))
    fireEvent.click(screen.getByTestId('quiz-expand-image'))
    const viewer = screen.getByTestId('image-viewer')
    fireEvent.click(within(viewer).getByRole('button', { name: 'Fetimon escondido: Lobino' }))

    expect(screen.queryByTestId('image-viewer')).not.toBeInTheDocument()
    expect(screen.getByRole('dialog', { name: 'Dica da parada' })).toBeVisible()
    expect(screen.getByTestId('fetimon-gift-context')).toHaveTextContent('Reencontro na coleção')
    grantSpy.mockRestore()
    spawnSpy.mockRestore()
  })

  it('announces a newly unlocked rare-line secret inside the round feedback', () => {
    vi.useFakeTimers()
    const rareLineSpy = vi.spyOn(quizRareLine, 'pickRareLineReveal').mockReturnValue('Uma fala rara da estrada.')
    const storage = memory()
    render(<App content={testContent} screens={testScreens} dependencies={{ storage, rng: { next: () => 0 }, clock: { nowMs: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))
    fireEvent.click(screen.getByTestId('answer-option-1'))
    act(() => { vi.advanceTimersByTime(160) })

    expect(screen.getByTestId('quiz-rare-line')).toHaveTextContent('Uma fala rara da estrada.')
    expect(screen.getByTestId('quiz-secret-unlock')).toHaveTextContent('Fala rara registrada')
    expect(screen.getByTestId('quiz-secret-unlock')).toHaveTextContent('Você ouviu uma fala especial do Pablo pela primeira vez.')
    expect(screen.getByTestId('quiz-secret-unlock')).not.toHaveTextContent('Primeira fala da estrada')
    expect(screen.queryByTestId('fetimon-discovery-receipt')).not.toBeInTheDocument()
    rareLineSpy.mockRestore()
  })

  it('keeps a Fetimon discovery when its scene unmounts during the exit animation', () => {
    vi.useFakeTimers()
    const spawnSpy = mockLobinoSpawn()
    const storage = memory()
    render(<App content={testContent} screens={testScreens} dependencies={{ storage, rng: { next: () => 0 }, clock: { nowMs: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar pista 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fetimon escondido: Lobino' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ir para Home do MinasGuess' }))

    expect(storage.getItem('minasguess_fetimon_collection_v1')).toContain('lobino')
    spawnSpy.mockRestore()
  })

  it('does not fabricate a perfect result from a bare result URL', async () => {
    window.history.replaceState({}, '', '/?screen=result')
    render(<App content={testContent} screens={testScreens} dependencies={{ storage: memory(), rng: { next: () => 0.999 }, clock: { nowMs: () => 0 } }} />)

    await settleDynamicImports()
    expect(screen.getByRole('heading', { name: /reconheça a cidade\. encontre o próximo lugar/i })).toBeVisible()
    expect(screen.queryByTestId('result-screen')).not.toBeInTheDocument()
    expect(window.location.search).toBe('?screen=home')
  })

  it('restores the exact finalized result after reload without duplicating progress or replaying the journey', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const storage = memory()
    const dependencies: AppDependencies = {
      storage,
      clock: { nowMs: () => nowMs },
      rng: { next: () => 0.999 },
      resultId: () => 'reload-result',
      date: () => '2026-08-25T00:00:00.000Z',
    }
    const firstRender = render(<App content={testContent} screens={testScreens} dependencies={dependencies} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))
    for (let round = 0; round < 6; round += 1) {
      const correct = Number(screen.getByTestId('quiz-screen').getAttribute('data-correct-option'))
      const answer = round === 0 ? (correct === 1 ? 2 : 1) : correct
      fireEvent.click(screen.getByTestId(`answer-option-${answer}`))
      await act(async () => { await Promise.resolve() })
      nowMs += 250
      act(() => { vi.advanceTimersByTime(250) })
      continueThroughTourism()
    }

    await settleDynamicImports()
    expect(screen.getByTestId('post-match-journey')).toBeVisible()
    fireEvent.click(screen.getByTestId('journey-skip'))
    await settleDynamicImports()
    expect(screen.getByTestId('result-screen')).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Queijim Supremo' })).not.toBeInTheDocument()
    expect(window.history.state?.minasguessResult?.resultId).toBe('reload-result')
    expect(JSON.parse(storage.getItem('minasguess_travel_progress_v1') ?? '{}').partidasJogadas).toBe(1)

    firstRender.unmount()
    render(<App content={testContent} screens={testScreens} dependencies={dependencies} />)
    await settleDynamicImports()

    expect(screen.queryByTestId('post-match-journey')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-screen')).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Queijim Supremo' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Prévia visual/)).not.toBeInTheDocument()
    expect(JSON.parse(storage.getItem('minasguess_travel_progress_v1') ?? '{}').partidasJogadas).toBe(1)

    fireEvent.click(screen.getByRole('button', { name: 'Refazer rota' }))
    await settleDynamicImports()
    expect(screen.getByTestId('quiz-screen')).toBeVisible()
  })

  it('restores a thematic result into its route ranking instead of the Classic ranking', async () => {
    const route = THEMATIC_ROUTES[0]
    const rules = rulesForMode('classic')
    const cityOrder = route.cityIds.slice(0, rules.cityCount)
    const result = {
      mode: 'classic' as const,
      rules,
      cityPool: route.cityIds,
      status: 'completed' as const,
      cityOrder,
      score: 500,
      hits: 5,
      elapsedMs: 12_000,
      remainingMs: null,
      speedBonus: 0,
      history: [true, true, false, true, true, true] as const,
    }
    window.history.replaceState({
      minasguessResult: { version: 1, result, resultId: 'resumed-route' },
    }, '', '/?screen=result')
    const storage = memory()

    render(<App content={testContent} screens={testScreens} dependencies={{
      storage,
      resultId: () => 'resumed-route',
      date: () => '2026-08-27T00:00:00.000Z',
    }} />)
    await settleDynamicImports()

    const routeRankingKey = customRankingStorageKey('classic', rules, route.id)
    expect(storage.getItem(routeRankingKey)).not.toBeNull()
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
  })

  it('suppresses explicit review-route persistence until the player leaves preview', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const storage = memory()
    window.history.replaceState({}, '', '/?screen=result&preview=board')
    render(<App content={testContent} screens={testScreens} dependencies={{
      storage,
      clock: { nowMs: () => nowMs },
      rng: { next: () => 0.999 },
      resultId: () => 'review-then-real',
      date: () => '2026-08-02T00:00:00.000Z',
    }} />)

    await settleDynamicImports()
    expect(screen.getByTestId('result-screen')).toBeVisible()
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
    expect(storage.getItem('minasguess_travel_progress_v1')).toBeNull()
    expect(storage.getItem('minasguess_replay_profile_v1')).toBeNull()
    expect(storage.getItem('minasguess_replay_profile_v2')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao começo' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))

    for (let round = 0; round < 6; round += 1) {
      fireEvent.click(screen.getByTestId('answer-option-1'))
      await act(async () => { await Promise.resolve() })
      nowMs += 250
      act(() => { vi.advanceTimersByTime(250) })
      continueThroughTourism()
    }

    await settleDynamicImports()
    expect(screen.getByTestId('post-match-journey')).toBeVisible()
    expect(storage.getItem('minasguess_travel_progress_v1')).toBeTruthy()
    expect(storage.getItem('minasguess_achievements_v1')).toBeTruthy()
  })

  it('opens the DEV journey preview without writing progress', async () => {
    const storage = memory()
    window.history.replaceState({}, '', '/?screen=result&preview=journey')

    render(<StrictMode><App content={testContent} screens={testScreens} dependencies={{
      storage,
      rng: { next: () => 0.999 },
      clock: { nowMs: () => 0 },
    }} /></StrictMode>)

    await settleDynamicImports()
    expect(screen.getByTestId('post-match-journey')).toBeVisible()
    expect(screen.getByTestId('journey-post-missed-cities')).not.toHaveTextContent('Rota perfeita')
    // Distant posts keep their geometry, but their media/content is not
    // materialised until the camera approaches them.
    expect(screen.getByTestId('journey-post-missed-cities').querySelectorAll('li')).toHaveLength(0)
    expect(screen.queryByTestId('result-screen')).not.toBeInTheDocument()
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
    expect(storage.getItem('minasguess_travel_progress_v1')).toBeNull()

    fireEvent.click(screen.getByTestId('journey-skip'))
    expect(screen.getByTestId('result-screen')).toBeVisible()
  })

  it('opens the DEV tourism prototype directly on Carmo de Minas without persistence', async () => {
    vi.useFakeTimers()
    const storage = memory()
    let nowMs = 0
    window.history.replaceState({}, '', '/?screen=quiz&prototype=tourism&variant=roteiro')

    render(<App content={testContent} screens={testScreens} dependencies={{
      storage,
      rng: { next: () => 0.999 },
      clock: { nowMs: () => nowMs },
    }} />)

    await settleDynamicImports()
    expect(screen.getByTestId('quiz-screen')).toHaveAttribute('data-phase', 'answered-feedback')
    expect(screen.getByTestId('quiz-question')).toHaveTextContent('Carmo de Minas')
    expect(screen.queryByTestId('quiz-tourism-transition')).not.toBeInTheDocument()
    expect(screen.queryByTestId('quiz-tourism-card')).not.toBeInTheDocument()
    expect(window.location.search).toBe('?screen=quiz&prototype=tourism&variant=entre-paradas')

    nowMs = 300
    act(() => { vi.advanceTimersByTime(300) })
    fireEvent.click(screen.getByTestId('quiz-continue'))
    await settleDynamicImports()
    expect(screen.getByTestId('quiz-tourism-transition')).toBeVisible()
    expect(screen.getByTestId('quiz-tourism-transition')).toHaveTextContent('Carmo de Minas')

    nowMs += 60_000
    act(() => { vi.advanceTimersByTime(60_000) })
    expect(screen.getByTestId('quiz-tourism-transition')).toBeVisible()
    expect(screen.getByTestId('quiz-screen')).toHaveAttribute('data-phase', 'answered-feedback')

    fireEvent.click(screen.getByTestId('tourism-transition-continue'))
    expect(screen.queryByTestId('quiz-tourism-transition')).not.toBeInTheDocument()
    expect(screen.getByTestId('quiz-screen')).toHaveAttribute('data-phase', 'active-round')
    expect(storage.getItem('minasguess_travel_progress_v1')).toBeNull()
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
  })

  it('mounts the throwaway result board only when its dev prototype query is present', async () => {
    window.history.replaceState({}, '', '/?screen=result&prototype=board&variant=folha&state=mixed')
    render(<App content={testContent} screens={testScreens} dependencies={{ storage: memory(), rng: { next: () => 0.999 }, clock: { nowMs: () => 0 } }} />)

    await settleDynamicImports()
    expect(screen.getByTestId('result-prototype')).toHaveAttribute('data-prototype-variant', 'folha')
    expect(screen.getByTestId('result-prototype')).toHaveAttribute('data-prototype-state', 'mixed')
    expect(screen.queryByTestId('result-screen')).not.toBeInTheDocument()
    expect(screen.queryByTestId('post-match-journey')).not.toBeInTheDocument()
  })

  it('plays repeated round cues again after Jogar novamente', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const audio = deduplicatingAudio()
    render(<App content={testContent} screens={testScreens} dependencies={{
      audio,
      clock: { nowMs: () => nowMs },
      rng: { next: () => 0.999 },
      resultId: () => 'replay-audio-result',
    }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))

    for (let round = 0; round < 6; round += 1) {
      fireEvent.click(screen.getByTestId('answer-option-1'))
      await act(async () => { await Promise.resolve() })
      nowMs += 250
      act(() => { vi.advanceTimersByTime(250) })
      continueThroughTourism()
    }

    // Persistence finalizes while the cinematic journey owns the viewport.
    await settleDynamicImports()
    expect(screen.getByTestId('post-match-journey')).toBeVisible()
    expect(audio.playedCueIds.filter((cueId) => cueId === 'result:replay-audio-result')).toHaveLength(0)

    fireEvent.click(screen.getByTestId('journey-skip'))
    await settleDynamicImports()
    expect(screen.getByRole('heading', { name: 'Queijim Supremo' })).toBeVisible()
    expect(audio.playedCueIds.filter((cueId) => cueId === 'result:replay-audio-result')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: 'Refazer rota' }))
    fireEvent.click(screen.getByTestId('answer-option-1'))
    await settleDynamicImports()

    expect(audio.playedCueIds.filter((cueId) => cueId.startsWith('answer:0:1:interaction:'))).toHaveLength(2)
  })

  it('shows the same cinematic journey before the Personalizado solo result board', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const audio = deduplicatingAudio()
    const storage = memory()
    render(<App content={testContent} screens={testScreens} dependencies={{
      audio,
      storage,
      clock: { nowMs: () => nowMs },
      rng: { next: () => 0.999 },
      resultId: () => 'custom-result',
    }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('tab', { name: 'Personalizado' }))
    fireEvent.click(screen.getByRole('button', { name: 'Montar rota' }))
    await settleDynamicImports()
    fireEvent.click(screen.getByRole('button', { name: '3' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar rota' }))

    for (let round = 0; round < 3; round += 1) {
      fireEvent.click(screen.getByTestId('answer-option-1'))
      await act(async () => { await Promise.resolve() })
      nowMs += 250
      act(() => { vi.advanceTimersByTime(250) })
      continueThroughTourism()
    }

    await settleDynamicImports()
    expect(screen.getByTestId('post-match-journey')).toBeVisible()
    expect(screen.queryByTestId('result-screen')).not.toBeInTheDocument()
    expect(screen.getByTestId('journey-post-ranking').querySelectorAll('[data-journey-mascot]')).toHaveLength(0)
    expect(storage.getItem('minasguess_ranking_custom_classic_3r_30000ms_2h_2f_total-off')).not.toBeNull()
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
    expect(audio.playedCueIds.filter((cueId) => cueId === 'result:custom-result')).toHaveLength(0)

    fireEvent.click(screen.getByTestId('journey-skip'))
    await act(async () => { await Promise.resolve() })
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'board')
    expect(audio.playedCueIds.filter((cueId) => cueId === 'result:custom-result')).toHaveLength(1)
  })

  it('does not replay the journey after returning from Collection', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    render(<App content={testContent} screens={testScreens} dependencies={{
      clock: { nowMs: () => nowMs },
      rng: { next: () => 0.999 },
      resultId: () => 'collection-return-result',
    }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar Clássico' }))

    for (let round = 0; round < 6; round += 1) {
      fireEvent.click(screen.getByTestId('answer-option-1'))
      await act(async () => { await Promise.resolve() })
      nowMs += 250
      act(() => { vi.advanceTimersByTime(250) })
      continueThroughTourism()
    }

    await settleDynamicImports()
    fireEvent.click(screen.getByTestId('journey-skip'))
    await act(async () => { await Promise.resolve() })
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'board')

    fireEvent.click(screen.getByRole('button', { name: 'Ver coleção' }))
    await settleDynamicImports()
    expect(screen.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar' })[1]!)

    expect(screen.queryByTestId('post-match-journey')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'board')
  })

  it('clears the Collection backup recommendation after a successful export', async () => {
    window.history.replaceState({}, '', '/?screen=collection')
    const storage = new EnumerableMemoryStorage({
      minasguess_travel_progress_v1: JSON.stringify({
        version: 1,
        partidasJogadas: 5,
        discoveredCities: {},
        processedResultIds: ['one', 'two', 'three', 'four', 'five'],
      }),
    })
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:minasguess-backup')
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
    const download = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined)

    render(<App content={testContent} screens={testScreens} dependencies={{ storage }} />)
    await settleDynamicImports()

    expect(screen.getByTestId('collection-backup-reminder')).toHaveTextContent('Cópia recomendada')
    fireEvent.click(screen.getByTestId('collection-backup-toggle'))
    fireEvent.click(screen.getByTestId('collection-backup-export'))

    expect(download).toHaveBeenCalledOnce()
    expect(screen.queryByTestId('collection-backup-reminder')).not.toBeInTheDocument()
    expect(JSON.parse(storage.getItem('minasguess_backup_reminder_v1') ?? '{}')).toEqual({
      version: 1,
      partidasJogadas: 5,
    })
  })

})

function continueThroughTourism(): void {
  fireEvent.click(screen.getByTestId('quiz-continue'))
  expect(screen.getByTestId('quiz-tourism-transition')).toBeVisible()
  fireEvent.click(screen.getByTestId('tourism-transition-continue'))
}

async function settleDynamicImports(): Promise<void> {
  await act(async () => { await vi.dynamicImportSettled() })
}

function memory(): StorageLike {
  const values = new Map<string, string>()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) } }
}

class EnumerableMemoryStorage implements EnumerableStorage {
  readonly values = new Map<string, string>()

  constructor(seed: Readonly<Record<string, string>> = {}) {
    for (const [key, value] of Object.entries(seed)) this.values.set(key, value)
  }

  get length() { return this.values.size }
  getItem(key: string): string | null { return this.values.get(key) ?? null }
  setItem(key: string, value: string): void { this.values.set(key, value) }
  removeItem(key: string): void { this.values.delete(key) }
  key(index: number): string | null { return [...this.values.keys()][index] ?? null }
}

function createTestClock(initialMs = 0) {
  let nowMs = initialMs
  return {
    clock: { nowMs: () => nowMs },
    advanceBy(deltaMs: number) {
      act(() => {
        nowMs += deltaMs
        vi.advanceTimersByTime(deltaMs)
      })
    },
  }
}

function switchToOtherClue(expectSwitch = true): void {
  const firstClue = screen.getByRole('button', { name: 'Mostrar pista 1' })
  const secondClue = screen.getByRole('button', { name: 'Mostrar pista 2' })
  const target = firstClue.getAttribute('aria-pressed') === 'true' ? secondClue : firstClue
  expect(target).toHaveAttribute('aria-pressed', 'false')
  fireEvent.click(target)
  if (expectSwitch) expect(target).toHaveAttribute('aria-pressed', 'true')
}

function preloadFetimon(storage: StorageLike, foundIds: readonly string[]): void {
  storage.setItem('minasguess_fetimon_collection_v1', JSON.stringify({ version: 1, foundIds }))
}

function interactionCue(cueId: string) {
  return expect.stringMatching(new RegExp(`^${cueId}:interaction:\\d+$`))
}

function fakeAudio(): BrowserAudioAdapter & { playCue: ReturnType<typeof vi.fn> } {
  return {
    unlock: vi.fn(async () => undefined),
    playCue: vi.fn(async () => undefined),
    dispose: vi.fn(),
  }
}

function deduplicatingAudio(): BrowserAudioAdapter & { playedCueIds: string[] } {
  const seen = new Set<string>()
  const playedCueIds: string[] = []
  return {
    playedCueIds,
    unlock: vi.fn(async () => undefined),
    playCue: vi.fn(async (_cue, cueId) => {
      if (seen.has(cueId)) return
      seen.add(cueId)
      playedCueIds.push(cueId)
    }),
    dispose: vi.fn(),
  }
}
