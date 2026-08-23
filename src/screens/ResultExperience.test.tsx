import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { rulesForMode } from '../game-core/rules'
import type { ResultState } from './types'
import { ResultExperience } from './ResultExperience'

const content = contentManifestSchema.parse(manifestJson)
const originalMatchMedia = window.matchMedia

afterEach(() => {
  cleanup()
  window.matchMedia = originalMatchMedia
  vi.restoreAllMocks()
})

describe('ResultExperience', () => {
  it('shows the cinematic journey before the complete board and notifies after the transition', async () => {
    setReducedMotion(false)
    const onResultBoardShown = vi.fn()
    const onJourneyContinue = vi.fn()
    render(<ResultExperience {...resultProps()} cinematic onResultBoardShown={onResultBoardShown} onJourneyContinue={onJourneyContinue} />)

    expect(screen.getByTestId('post-match-journey')).toBeInTheDocument()
    expect(screen.queryByTestId('result-screen')).not.toBeInTheDocument()
    expect(onResultBoardShown).not.toHaveBeenCalled()
    expect(onJourneyContinue).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { name: 'O caminho continua' })).toHaveFocus()

    fireEvent.click(screen.getByTestId('journey-skip'))

    expect(onJourneyContinue).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'board'))
    expect(screen.queryByTestId('result-reveal')).not.toBeInTheDocument()
    expect(onResultBoardShown).toHaveBeenCalledOnce()
    expect(screen.getByRole('heading', { name: 'Conhecedor das Praças' })).toHaveFocus()
  })

  it('opens the complete board directly when the cinematic experience is explicitly disabled', () => {
    const onResultBoardShown = vi.fn()
    render(<ResultExperience {...resultProps()} cinematic={false} onResultBoardShown={onResultBoardShown} />)

    expect(screen.queryByTestId('post-match-journey')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'board')
    expect(onResultBoardShown).not.toHaveBeenCalled()
  })

  it('focuses the complete board after the journey finishes automatically', async () => {
    setReducedMotion(true)
    const onResultBoardShown = vi.fn()
    render(<ResultExperience {...resultProps()} cinematic onResultBoardShown={onResultBoardShown} />)

    await waitFor(() => expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'board'))
    expect(screen.getByRole('heading', { name: 'Conhecedor das Praças' })).toHaveFocus()
    expect(onResultBoardShown).toHaveBeenCalledOnce()
  })
})

function resultProps() {
  const cityOrder = content.cities.slice(0, 6).map((city) => city.id)
  const state: ResultState = {
    phase: 'result-completed',
    result: {
      mode: 'classic',
      rules: rulesForMode('classic'),
      status: 'completed',
      cityOrder,
      score: 300,
      hits: 3,
      elapsedMs: 24_000,
      remainingMs: null,
      speedBonus: 0,
      history: [true, true, true, false, false, false],
    },
  }
  return {
    content,
    state,
    currentAttemptId: 'result-experience-test',
    ranking: null,
    travelStamp: null,
    onReplay: vi.fn(),
    onCollection: vi.fn(),
    onHome: vi.fn(),
  }
}

function setReducedMotion(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as typeof window.matchMedia
}
