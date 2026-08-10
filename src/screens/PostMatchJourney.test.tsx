import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import type { GameResult } from '../game-core'
import { rulesForMode } from '../game-core/rules'
import type { RankingProjection } from '../persistence/ranking'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PostMatchJourney } from './PostMatchJourney'
import { buildPostMatchJourney } from './post-match-journey-data'

const content = contentManifestSchema.parse(manifestJson)
const originalMatchMedia = window.matchMedia

afterEach(() => {
  cleanup()
  window.matchMedia = originalMatchMedia
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('PostMatchJourney', () => {
  it('opens the standard result on the next tick with reduced motion', async () => {
    setReducedMotion(true)
    const onContinue = vi.fn()
    const model = buildJourney({ history: [true, false, null, true, false, true], hits: 3 })

    render(<PostMatchJourney model={model} onContinue={onContinue} />)

    await waitFor(() => expect(onContinue).toHaveBeenCalledOnce())
    expect(screen.getByTestId('post-match-journey')).toHaveAttribute('data-journey-stage', 'overview')
    expect(screen.queryByTestId('journey-continue')).not.toBeInTheDocument()
    expect(screen.queryByText('Enquadrar mural')).not.toBeInTheDocument()
    expect(screen.queryByText('Pular apresentação')).not.toBeInTheDocument()
    expect(screen.getByTestId('journey-post-score').querySelectorAll('img')).toHaveLength(7)
    expect(screen.getByTestId('journey-post-hits').querySelectorAll('img')).toHaveLength(2)
    expect(screen.getByTestId('journey-post-ranking').querySelectorAll('[data-journey-mascot]')).toHaveLength(1)
    expect(screen.getByTestId('journey-post-summary').querySelectorAll('[data-journey-mascot]')).toHaveLength(1)
    expect(screen.getByTestId('journey-hits-composition')).toHaveTextContent('Cada lugar te aproxima do próximo desafio!')
    expect(screen.getByTestId('journey-ranking-composition')).toHaveTextContent('Rank da viagem')
    expect(screen.getByTestId('journey-summary-composition')).toHaveTextContent('3/6')

    fireEvent.click(screen.getByTestId('journey-skip'))
    expect(onContinue).toHaveBeenCalledOnce()
  })

  it('keeps the perfect-route fallback and updates a late ranking without restarting', async () => {
    setReducedMotion(true)
    const perfect = buildJourney({ hits: 6, history: [true, true, true, true, true, true] })
    const ranked = buildJourney({ history: [true, true, true, false, false, false] })
    const onContinue = vi.fn()
    const { rerender } = render(<PostMatchJourney model={perfect} onContinue={onContinue} />)

    await waitFor(() => expect(onContinue).toHaveBeenCalledOnce())
    expect(screen.getByTestId('journey-post-missed-cities')).toHaveTextContent('Você reconheceu todas as cidades desta viagem.')
    expect(screen.getByTestId('journey-post-missed-cities')).not.toHaveTextContent('Curiosidade')

    const rankedModel = buildPostMatchJourney({ result: fixtureResult({ history: ranked.posts[1].kind === 'hits' ? ranked.posts[1].outcomes.map((outcome) => outcome === 'correct' ? true : outcome === 'wrong' ? false : null) : undefined }), ranking: ranking(4), content })
    rerender(<PostMatchJourney model={rankedModel} onContinue={onContinue} />)
    expect(screen.getByTestId('journey-post-ranking')).toHaveTextContent('4º lugar')
    expect(screen.getByTestId('post-match-journey')).toHaveAttribute('data-journey-stage', 'overview')
    expect(onContinue).toHaveBeenCalledOnce()
  })

  it('opens the result automatically after the normal presentation', async () => {
    setReducedMotion(false)
    vi.useFakeTimers()
    let timestamp = 0
    vi.spyOn(performance, 'now').mockImplementation(() => timestamp)
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      timestamp += 16
      callback(timestamp)
      return timestamp
    })
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => undefined)
    const onContinue = vi.fn()

    render(<PostMatchJourney model={buildJourney()} onContinue={onContinue} />)

    await act(async () => {
      await vi.runAllTimersAsync()
    })
    expect(onContinue).toHaveBeenCalledOnce()
  })

  it('can skip the presentation immediately and remains idempotent', () => {
    setReducedMotion(false)
    const onContinue = vi.fn()
    render(<PostMatchJourney model={buildJourney()} onContinue={onContinue} />)

    fireEvent.click(screen.getByTestId('journey-skip'))
    fireEvent.click(screen.getByTestId('journey-skip'))
    expect(onContinue).toHaveBeenCalledOnce()
    expect(screen.getByTestId('post-match-journey')).toHaveAttribute('data-journey-stage', 'overview')
    expect(screen.queryByTestId('journey-continue')).not.toBeInTheDocument()
  })

  it.each([3, 9] as const)('adapts photos and round markers to a %i-city Personalizado match', (total) => {
    setReducedMotion(false)
    const onContinue = vi.fn()
    const history = Array.from({ length: total }, (_, index) => index % 2 === 0)
    const model = buildJourney({
      cityOrder: content.cities.slice(0, total).map((city) => city.id),
      rules: { ...rulesForMode('classic'), cityCount: total },
      history,
      hits: history.filter(Boolean).length,
    })

    render(<PostMatchJourney model={model} onContinue={onContinue} />)

    const collage = screen.getByTestId('journey-post-score').querySelector('[data-photo-count]')
    expect(collage).toHaveAttribute('data-photo-count', String(total))
    expect(collage?.querySelectorAll('figure')).toHaveLength(total)

    const route = screen.getByTestId('journey-post-hits').querySelector('ol[data-round-count]')
    expect(route).toHaveAttribute('data-round-count', String(total))
    expect(route).toHaveAttribute('aria-label', `Resultado das ${total} rodadas`)
    expect(route?.querySelectorAll('li')).toHaveLength(total)

    fireEvent.click(screen.getByTestId('journey-skip'))
    expect(onContinue).toHaveBeenCalledOnce()
  })
})

function setReducedMotion(matches: boolean) {
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches,
    media: '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as typeof window.matchMedia
}

function ranking(position: number): RankingProjection {
  return { label: 'Rank local', entries: [], position, displayEntries: [] }
}

function buildJourney(overrides: Partial<GameResult> = {}) {
  return buildPostMatchJourney({ result: fixtureResult(overrides), ranking: null, content })
}

function fixtureResult(overrides: Partial<GameResult> = {}): GameResult {
  const cityOrder = content.cities.slice(0, 6).map((city) => city.id)
  const mode = overrides.mode ?? 'classic'
  return {
    mode,
    rules: overrides.rules ?? rulesForMode(mode),
    status: 'completed',
    cityOrder,
    score: 300,
    hits: 3,
    elapsedMs: 24_000,
    remainingMs: null,
    speedBonus: 0,
    history: [true, true, true, false, false, false],
    ...overrides,
  }
}
