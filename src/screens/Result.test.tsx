import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import type { GameResult } from '../game-core'
import { Result } from './Result'
import type { ResultState } from './types'

const content = contentManifestSchema.parse(manifestJson)
const navigatorDescriptors = {
  share: Object.getOwnPropertyDescriptor(navigator, 'share'),
  canShare: Object.getOwnPropertyDescriptor(navigator, 'canShare'),
  clipboard: Object.getOwnPropertyDescriptor(navigator, 'clipboard'),
}

afterEach(() => {
  cleanup()
  restoreNavigator('share')
  restoreNavigator('canShare')
  restoreNavigator('clipboard')
})

describe('result celebration and defeat feedback', () => {
  it('shows confetti only for a completed result with at least half of the answers correct', () => {
    renderResult(fixtureResult('completed', 3))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'victory')
    expect(screen.getByTestId('result-confetti')).toBeInTheDocument()
    expect(screen.getByTestId('result-performance-title')).toHaveTextContent('Conhecedor das Praças')
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-perfect', 'false')
  })

  it('uses the defeat treatment without celebratory confetti below the victory threshold', () => {
    renderResult(fixtureResult('completed', 2))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'defeat')
    expect(screen.queryByTestId('result-confetti')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-performance-title')).toHaveTextContent('Mineiro em Treinamento')
  })

  it('celebrates a perfect completed route with Queijim Supremo', () => {
    renderResult(fixtureResult('completed', 6))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-perfect', 'true')
    expect(screen.getByTestId('result-performance-title')).toHaveTextContent('Queijim Supremo')
    expect(screen.getByRole('heading', { name: 'Rota perfeita.' })).toBeVisible()
    expect(screen.getByTestId('result-confetti')).toBeInTheDocument()
  })

  it('keeps timeout separate from victory and defeat completion effects', () => {
    renderResult(fixtureResult('timeout', 0))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'timeout')
    expect(screen.queryByTestId('result-confetti')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-performance-title')).toHaveTextContent('Tempo esgotado no caminho')
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-perfect', 'false')
  })

  it('keeps secondary panels in the DOM and exposes temporary mobile expansion controls', () => {
    renderResult(fixtureResult('completed', 6))

    const historyToggle = screen.getByTestId('result-history-toggle')
    const rankingToggle = screen.getByTestId('result-ranking-toggle')
    expect(historyToggle).toHaveAttribute('aria-expanded', 'false')
    expect(rankingToggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByTestId('result-route')).toBeInTheDocument()
    expect(screen.getByText('Registrando tentativa local…')).toBeInTheDocument()

    fireEvent.click(historyToggle)
    fireEvent.click(rankingToggle)

    expect(historyToggle).toHaveAttribute('aria-expanded', 'true')
    expect(rankingToggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByTestId('result-history')).toHaveAttribute('data-mobile-expanded', 'true')
    expect(screen.getByTestId('result-ranking')).toHaveAttribute('data-mobile-expanded', 'true')
  })

  it('shares a spoiler-free result with the native API', async () => {
    const share = vi.fn(async (data: ShareData) => { void data })
    stubNavigator('share', share)
    stubNavigator('canShare', vi.fn(() => true))
    renderResult(fixtureResult('completed', 5))

    fireEvent.click(screen.getByTestId('result-share'))

    await waitFor(() => expect(share).toHaveBeenCalledOnce())
    expect(share.mock.calls[0]![0]).toMatchObject({
      title: 'MinasGuess — Clássico',
      url: `${window.location.origin}/`,
    })
    const serialized = JSON.stringify(share.mock.calls[0]![0])
    content.cities.slice(0, 6).forEach((city) => expect(serialized).not.toContain(city.name))
    expect(screen.getByTestId('result-share-status')).toHaveTextContent('Resultado compartilhado.')
  })

  it('falls back to clipboard and then to manual selection without breaking navigation', async () => {
    const onReplay = vi.fn()
    const onHome = vi.fn()
    stubNavigator('share', vi.fn(async () => { throw new Error('native unavailable') }))
    stubNavigator('clipboard', { writeText: vi.fn(async () => { throw new Error('clipboard unavailable') }) })
    renderResult(fixtureResult('completed', 3), { onReplay, onHome })

    fireEvent.click(screen.getByTestId('result-share'))

    await waitFor(() => expect(screen.getByTestId('result-share-manual')).toBeVisible())
    expect((screen.getByTestId('result-share-manual') as HTMLTextAreaElement).value).toContain('MinasGuess — Clássico')
    expect(screen.getByTestId('result-share-status')).toHaveTextContent('Selecione o texto abaixo')
    fireEvent.click(screen.getByRole('button', { name: 'Jogar novamente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Voltar ao começo' }))
    expect(onReplay).toHaveBeenCalledOnce()
    expect(onHome).toHaveBeenCalledOnce()
  })

  it('copies when Web Share is absent and keeps cancellation quiet', async () => {
    const writeText = vi.fn(async () => undefined)
    stubNavigator('share', undefined)
    stubNavigator('clipboard', { writeText })
    const { unmount } = renderResult(fixtureResult('completed', 4))

    fireEvent.click(screen.getByTestId('result-share'))
    await waitFor(() => expect(screen.getByTestId('result-share-status')).toHaveTextContent('Resultado copiado.'))
    expect(writeText).toHaveBeenCalledOnce()

    unmount()
    stubNavigator('share', vi.fn(async () => { throw Object.assign(new Error('cancelled'), { name: 'AbortError' }) }))
    stubNavigator('clipboard', { writeText: vi.fn(async () => undefined) })
    renderResult(fixtureResult('completed', 4))
    fireEvent.click(screen.getByTestId('result-share'))
    await waitFor(() => expect(screen.getByTestId('result-share')).toHaveTextContent('Compartilhar resultado'))
    expect(screen.queryByTestId('result-share-status')).not.toBeInTheDocument()
    expect(screen.queryByTestId('result-share-manual')).not.toBeInTheDocument()
  })
})

function renderResult(result: GameResult, callbacks: { onReplay?: () => void; onHome?: () => void } = {}) {
  const state: ResultState = {
    phase: result.status === 'timeout' ? 'result-timeout' : 'result-completed',
    result,
  }
  return render(<Result
    content={content}
    state={state}
    currentAttemptId={null}
    ranking={null}
    travelStamp={null}
    onReplay={callbacks.onReplay ?? vi.fn()}
    onCollection={vi.fn()}
    onHome={callbacks.onHome ?? vi.fn()}
  />)
}

function stubNavigator(property: 'share' | 'canShare' | 'clipboard', value: unknown) {
  Object.defineProperty(navigator, property, { configurable: true, value })
}

function restoreNavigator(property: keyof typeof navigatorDescriptors) {
  const descriptor = navigatorDescriptors[property]
  if (descriptor) Object.defineProperty(navigator, property, descriptor)
  else delete (navigator as unknown as Record<string, unknown>)[property]
}

function fixtureResult(status: GameResult['status'], hits: number): GameResult {
  const cityOrder = content.cities.slice(0, 6).map((city) => city.id)
  return {
    mode: 'classic',
    status,
    cityOrder,
    score: hits * 100,
    hits,
    elapsedMs: 10_000,
    remainingMs: null,
    speedBonus: 0,
    history: cityOrder.map((_, index) => index < hits),
  }
}
