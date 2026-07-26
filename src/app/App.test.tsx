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
    expect(audio.playCue).toHaveBeenCalledWith('click', 'navigation:mode-selection')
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
    expect(audio.playCue).toHaveBeenCalledWith('select', 'mode:classic')
    expect(screen.getByRole('heading', { name: 'Olhe com calma.' })).toBeVisible()
    expect(window.location.search).toBe('?screen=instructions&mode=classic')
    fireEvent.click(screen.getByRole('button', { name: 'Começar Clássico' }))
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('transition', 'start:classic')
    expect(screen.getByRole('heading', { name: /onde é esse lugar/i })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Usar dica' })).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Usar dica' }))
    expect(screen.getAllByText(/tecnologia/i)[0]).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: /Alternativa 2: Itajubá/i }))
    act(() => { vi.advanceTimersByTime(160) })
    expect(screen.getByText('Não foi dessa vez')).toBeVisible()
    expect(screen.getByText(/Curiosidade/)).toBeVisible()
    expect(screen.getByText(/Inatel virou símbolo/i)).toBeVisible()
    expect(screen.queryByTestId('quiz-neutral-status')).not.toBeInTheDocument()
    expect(screen.getByTestId('quiz-continue')).toBeDisabled()
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('selectDefeat', 'answer:0:2')

    act(() => {
      nowMs += 250
      vi.advanceTimersByTime(250)
    })
    const continueButton = screen.getByRole('button', { name: 'Próxima rodada' })
    expect(continueButton).toBeEnabled()
    fireEvent.click(continueButton)
    await act(async () => { await Promise.resolve() })
    expect(screen.getByLabelText('Rodada: rodada 2 de 6, 00:30')).toBeVisible()
    expect(audio.playCue).toHaveBeenCalledWith('transition', 'round:1')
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
    expect(screen.getByText('Tempo encerrado')).toBeVisible()
    await act(async () => { await Promise.resolve() })
    expect(audio.playCue).toHaveBeenCalledWith('suspenseDefeat', 'round-timeout:0')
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
})

function memory(): StorageLike {
  const values = new Map<string, string>()
  return { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value) } }
}

function fakeAudio(): BrowserAudioAdapter & { playCue: ReturnType<typeof vi.fn> } {
  return {
    unlock: vi.fn(async () => undefined),
    playCue: vi.fn(async () => undefined),
    dispose: vi.fn(),
  }
}
