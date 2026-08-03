import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App, type AppDependencies } from './App'
import type { BrowserAudioAdapter } from '../audio'
import type { StorageLike } from '../persistence/storage'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  window.history.replaceState({}, '', '/')
})

describe('web application slice', () => {
  it('keeps Home scrollable and exposes the photographic navigation and game entry point', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /reconhece Minas só de olhar/i })).toBeVisible()
    expect(screen.getByRole('heading', { name: /o jogo em quatro passos/i })).toBeVisible()
    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeVisible()
    expect(screen.getAllByRole('button', { name: 'Jogar agora' })[0]).toBeEnabled()
    expect(screen.queryByRole('button', { name: 'Créditos e fontes das imagens' })).not.toBeInTheDocument()
  })

  it('keeps navigation silent except for cues and exposes no mute control', async () => {
    const audio = fakeAudio()
    render(<App dependencies={{ audio }} />)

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

    render(<StrictMode><App dependencies={{ storage: null }} /></StrictMode>)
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

    render(<App dependencies={dependencies} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Clássico' }))
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('select', interactionCue('mode:classic'))
    expect(screen.getByRole('heading', { name: 'Olhe com calma.' })).toBeVisible()
    expect(window.location.search).toBe('?screen=instructions&mode=classic')
    fireEvent.click(screen.getByRole('button', { name: 'Começar Clássico' }))
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('transition', interactionCue('start:classic'))
    expect(screen.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Usar dica' })).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Usar dica' }))
    expect(screen.getAllByText(/tecnologia/i)[0]).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /Alternativa 2: Itajubá/i }))
    act(() => { vi.advanceTimersByTime(160) })
    expect(screen.getByTestId('quiz-feedback')).toBeVisible()
    expect(screen.getByTestId('quiz-feedback-title')).toBeVisible()
    expect(screen.getByTestId('quiz-feedback-body')).toHaveTextContent(/A resposta era Santa Rita do Sapucaí|Itajubá|registrada/)
    expect(screen.getByText(/Curiosidade/)).toBeVisible()
    expect(screen.getByText(/Inatel virou símbolo/i)).toBeVisible()
    expect(screen.queryByTestId('quiz-neutral-status')).not.toBeInTheDocument()
    expect(screen.getByTestId('quiz-continue')).toBeDisabled()
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('selectDefeat', interactionCue('answer:0:2'))

    act(() => {
      nowMs += 250
      vi.advanceTimersByTime(250)
    })
    const continueButton = screen.getByRole('button', { name: 'Próxima rodada' })
    expect(continueButton).toBeEnabled()
    fireEvent.click(continueButton)
    await act(async () => { await Promise.resolve() })
    expect(screen.getByLabelText('Rodada: rodada 2 de 6, 00:30')).toBeVisible()
    expect(audio.playCue).toHaveBeenCalledWith('transition', interactionCue('round:1'))
    expect(audio.unlock).toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Ir para Home do MinasGuess' }))
    expect(screen.getByRole('heading', { name: /reconhece Minas só de olhar/i })).toBeVisible()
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

    render(<App dependencies={dependencies} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Desafio' }))
    expect(screen.getByText('90s')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Começar Desafio' }))

    expect(screen.getByLabelText(/Rodada: rodada 1 de 6, 00:15, Tempo total: 01:30/)).toBeVisible()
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

  it('lets people compare clues and mode previews on Home', () => {
    render(<App />)

    const secondClue = screen.getByRole('button', { name: 'Mostrar pista 2' })
    fireEvent.click(secondClue)
    expect(secondClue).toHaveAttribute('aria-pressed', 'true')

    const challengePreview = screen.getByRole('button', { name: 'Ver modo Desafio' })
    fireEvent.click(challengePreview)
    expect(challengePreview).toHaveAttribute('aria-pressed', 'true')
  })

  it('discovers Lobino in Varginha, persists it, and exposes it in the Collection', async () => {
    vi.useFakeTimers()
    const storage = memory()
    const audio = fakeAudio()
    render(<App dependencies={{ storage, audio, rng: { next: () => 0 }, clock: { nowMs: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Clássico' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar Clássico' }))
    expect(screen.queryByRole('button', { name: 'Fetimon escondido: Lobino' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar pista 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fetimon escondido: Lobino' }))
    expect(storage.getItem('minasguess_fetimon_collection_v1')).toContain('lobino')
    act(() => { vi.advanceTimersByTime(160) })

    expect(screen.queryByRole('button', { name: 'Fetimon escondido: Lobino' })).not.toBeInTheDocument()
    expect(screen.getByTestId('collection-notice')).toHaveTextContent('Lobino encontrado!')
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('selectVictory', interactionCue('fetimon:lobino'))

    fireEvent.click(screen.getByRole('button', { name: 'Ir para Home do MinasGuess' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Coleção' })[0]!)
    expect(screen.getByRole('heading', { name: 'Sua coleção.' })).toBeVisible()
    expect(screen.getByText('Lobino')).toBeVisible()
    expect(screen.getAllByText('Fetimon não encontrado')).toHaveLength(2)
  })

  it('keeps Fetimons out of Challenge clues', () => {
    render(<App dependencies={{ rng: { next: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Desafio' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar Desafio' }))

    expect(screen.queryByRole('button', { name: /Fetimon escondido/i })).not.toBeInTheDocument()
  })

  it('keeps a Fetimon discovery when its scene unmounts during the exit animation', () => {
    vi.useFakeTimers()
    const storage = memory()
    render(<App dependencies={{ storage, rng: { next: () => 0 }, clock: { nowMs: () => 0 } }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Clássico' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar Clássico' }))
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar pista 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fetimon escondido: Lobino' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ir para Home do MinasGuess' }))

    expect(storage.getItem('minasguess_fetimon_collection_v1')).toContain('lobino')
  })

  it('suppresses review-route persistence until the player leaves preview', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const storage = memory()
    window.history.replaceState({}, '', '/?screen=result')
    render(<App dependencies={{
      storage,
      clock: { nowMs: () => nowMs },
      rng: { next: () => 0.999 },
      resultId: () => 'review-then-real',
      date: () => '2026-08-02T00:00:00.000Z',
    }} />)

    expect(screen.getByTestId('result-screen')).toBeVisible()
    expect(storage.getItem('minasguess_ranking_classic_6r')).toBeNull()
    expect(storage.getItem('minasguess_travel_progress_v1')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao começo' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Clássico' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar Clássico' }))

    for (let round = 0; round < 6; round += 1) {
      fireEvent.click(screen.getByTestId('answer-option-1'))
      await act(async () => { await Promise.resolve() })
      nowMs += 250
      act(() => { vi.advanceTimersByTime(250) })
      fireEvent.click(screen.getByTestId('quiz-continue'))
    }

    expect(screen.getByTestId('result-screen')).toBeVisible()
    expect(storage.getItem('minasguess_travel_progress_v1')).toBeTruthy()
    expect(storage.getItem('minasguess_achievements_v1')).toBeTruthy()
  })

  it('plays repeated round cues again after Jogar novamente', async () => {
    vi.useFakeTimers()
    let nowMs = 0
    const audio = deduplicatingAudio()
    render(<App dependencies={{
      audio,
      clock: { nowMs: () => nowMs },
      rng: { next: () => 0.999 },
      resultId: () => 'replay-audio-result',
    }} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Jogar agora' })[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Clássico' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar Clássico' }))

    for (let round = 0; round < 6; round += 1) {
      fireEvent.click(screen.getByTestId('answer-option-1'))
      await act(async () => { await Promise.resolve() })
      nowMs += 250
      act(() => { vi.advanceTimersByTime(250) })
      fireEvent.click(screen.getByTestId('quiz-continue'))
    }

    expect(screen.getByRole('heading', { name: 'Partida concluída.' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Jogar novamente' }))
    fireEvent.click(screen.getByTestId('answer-option-1'))
    await act(async () => { await Promise.resolve() })

    expect(audio.playedCueIds.filter((cueId) => cueId.startsWith('answer:0:1:interaction:'))).toHaveLength(2)
  })
})

function memory(): StorageLike {
  const values = new Map<string, string>()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) } }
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
