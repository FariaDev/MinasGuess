import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { rulesForMode } from '../game-core/rules'
import type { ResultState } from './types'
import { ResultCarimbo } from './ResultCarimbo'

const content = contentManifestSchema.parse(manifestJson)
const originalMatchMedia = window.matchMedia

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  window.matchMedia = originalMatchMedia
  vi.restoreAllMocks()
  restoreNavigator('share')
  restoreNavigator('canShare')
  restoreNavigator('clipboard')
})

describe('ResultCarimbo', () => {
  it('renders the stamp board with tone, score seal and route for a completed result', () => {
    setReducedMotion(false)
    renderBoard(fixtureResult('completed', 3))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'victory')
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-perfect', 'false')
    expect(screen.getByRole('heading', { name: 'Conhecedor das Praças' })).toBeVisible()
    expect(screen.getByTestId('result-seal')).toHaveAttribute('aria-label', 'Pontuação: 300 pontos')
    expect(screen.getByTestId('result-seal')).toHaveTextContent('MG')
    expect(screen.getByTestId('result-mascot')).toHaveAttribute('data-pose', 'corrida')
    expect(screen.getByRole('button', { name: 'Refazer rota' })).toBeVisible()
    const route = screen.getByTestId('result-route')
    expect(route.querySelectorAll('li')).toHaveLength(6)
    expect(route.querySelector('li[data-route-state="correct"]')).not.toBeNull()
  })

  it('opens the City Notebook from correct and wrong route cards and restores focus on close', async () => {
    setReducedMotion(true)
    renderBoard(fixtureResult('completed', 3))

    const route = screen.getByTestId('result-route')
    const notebookTriggers = screen.getAllByRole('button', { name: /Abrir caderno de/i })
    expect(notebookTriggers).toHaveLength(6)
    const trigger = route.querySelector<HTMLButtonElement>('li[data-route-state="wrong"] button')
    expect(trigger).not.toBeNull()

    fireEvent.click(trigger!)
    expect(screen.getByTestId('city-notebook')).toBeVisible()
    expect(screen.getByTestId('city-notebook')).toHaveTextContent('Anotação de passagem')
    expect(screen.getByTestId('city-notebook-stamp-locked')).toBeVisible()
    expect(screen.getByRole('heading', { name: content.cities[3]!.name })).toBeVisible()

    fireEvent.click(screen.getByTestId('city-notebook-close'))
    await waitFor(() => expect(trigger!).toHaveFocus())
  })

  it('celebrates a perfect completed route with the count-up reaching the final score', async () => {
    vi.useFakeTimers()
    setReducedMotion(false)
    renderBoard(fixtureResult('completed', 6))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-perfect', 'true')
    expect(screen.getByRole('heading', { name: 'Queijim Supremo' })).toBeVisible()
    const celebration = screen.getByTestId('result-celebration')
    expect(celebration.querySelectorAll('i')).toHaveLength(14)
    await act(async () => {
      vi.advanceTimersByTime(2_000)
      await Promise.resolve()
    })
    expect(screen.getByTestId('result-score')).toHaveTextContent('600')
    expect(screen.getByTestId('result-seal')).toHaveTextContent('MINAS GERAIS')
  })

  it('closes a completed defeat with the same count-up and arrival burst', async () => {
    vi.useFakeTimers()
    setReducedMotion(false)
    renderBoard(fixtureResult('completed', 2))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'defeat')
    expect(screen.getByTestId('result-score')).toHaveTextContent('0')
    expect(screen.getByTestId('result-celebration').querySelectorAll('i')).toHaveLength(14)
    await act(async () => {
      vi.advanceTimersByTime(2_000)
      await Promise.resolve()
    })
    expect(screen.getByTestId('result-score')).toHaveTextContent('200')
  })

  it('does not celebrate a completed route worth zero points', () => {
    setReducedMotion(false)
    renderBoard(fixtureResult('completed', 0))

    expect(screen.getByTestId('result-score')).toHaveTextContent('0')
    expect(screen.queryByTestId('result-celebration')).not.toBeInTheDocument()
  })

  it('snaps the score and skips celebration when reduced motion is on', () => {
    setReducedMotion(true)
    renderBoard(fixtureResult('completed', 6))

    expect(screen.getByTestId('result-score')).toHaveTextContent('600')
    expect(screen.getByTestId('result-celebration')).toBeInTheDocument()
  })

  it('keeps timeout separate from victory and defeat completion effects', () => {
    setReducedMotion(false)
    renderBoard(fixtureResult('timeout', 0))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'timeout')
    expect(screen.queryByTestId('result-celebration')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Tempo esgotado no caminho' })).toBeVisible()
    expect(screen.getByTestId('result-mascot')).toHaveAttribute('data-pose', 'triste')
    const route = screen.getByTestId('result-route')
    expect(route.querySelector('li[data-route-state="timeout"]')).not.toBeNull()
    expect(screen.getAllByRole('button', { name: /Abrir caderno de/i })).toHaveLength(6)
  })

  it('shows match discoveries on the find strip', () => {
    setReducedMotion(true)
    renderBoard(fixtureResult('completed', 6), {
      matchFetimons: [{ id: 'lobino', name: 'Lobino', isNew: true, freeHint: false }],
      newlyUnlockedAchievements: [{ id: 'first-route', title: 'Primeira rota' }],
      newlyUnlockedSecrets: [{ id: 'first-fala', title: 'Primeira fala' }],
    })

    const finds = screen.getByTestId('result-finds')
    expect(finds).toHaveTextContent('Lobino')
    expect(finds).toHaveTextContent('Primeira rota')
    expect(finds).toHaveTextContent('Primeira fala')
  })

  it('shows the ranking board with the current attempt highlighted', () => {
    setReducedMotion(true)
    const state = fixtureResult('completed', 6)
    renderBoard(state, {
      currentAttemptId: 'current',
      ranking: {
        label: 'Rank local',
        entries: [
          { id: 'current', mode: 'classic', score: 600, hits: 6, total: 6, elapsed: 64, remaining: 0, bonus: 0, status: 'completed', history: [true], cityOrder: [], date: '2026-08-23' },
          { id: 'prior', mode: 'classic', score: 400, hits: 4, total: 6, elapsed: 90, remaining: 0, bonus: 0, status: 'completed', history: [true], cityOrder: [], date: '2026-08-22' },
        ],
        position: 1,
        displayEntries: [
          { id: 'current', mode: 'classic', score: 600, hits: 6, total: 6, elapsed: 64, remaining: 0, bonus: 0, status: 'completed', history: [true], cityOrder: [], date: '2026-08-23' },
          { id: 'prior', mode: 'classic', score: 400, hits: 4, total: 6, elapsed: 90, remaining: 0, bonus: 0, status: 'completed', history: [true], cityOrder: [], date: '2026-08-22' },
        ],
      },
    })

    const ranking = screen.getByTestId('result-ranking')
    expect(ranking.querySelector('h2')).toHaveTextContent('Ranking local')
    expect(ranking).toHaveTextContent('Neste navegador · Clássico')
    expect(ranking.querySelector('li[data-current="true"]')).toHaveTextContent('Tentativa atual')
    expect(ranking).toHaveTextContent('6/6 acertos')
  })

  it('highlights the current attempt by id and preserves its real position outside the Top 5', () => {
    setReducedMotion(true)
    const attempts = Array.from({ length: 7 }, (_, index) => ({
      id: index === 6 ? 'current' : `prior-${index + 1}`,
      mode: 'classic' as const,
      score: 700 - index * 50,
      hits: 6 - Math.floor(index / 2),
      total: 6,
      elapsed: 60 + index * 4,
      remaining: 0,
      bonus: 0,
      status: 'completed' as const,
      history: [true],
      cityOrder: [],
      date: `2026-08-${String(23 - index).padStart(2, '0')}`,
    }))
    renderBoard(fixtureResult('completed', 3), {
      currentAttemptId: 'current',
      ranking: {
        label: 'Rank local',
        entries: attempts,
        position: 7,
        displayEntries: [...attempts.slice(0, 4), attempts[6]!],
      },
    })

    const ranking = screen.getByTestId('result-ranking')
    const current = ranking.querySelector('li[data-current="true"]')
    expect(current).toHaveTextContent('7º')
    expect(current).toHaveTextContent('Tentativa atual')
    expect(current).toHaveTextContent('fora do Top 5')
    expect(ranking.querySelectorAll('li[data-current="true"]')).toHaveLength(1)
  })

  it('keeps route notebooks interactive in preview without recording ranking data', () => {
    setReducedMotion(true)
    renderBoard(fixtureResult('completed', 3), {
      travelIntent: { version: 1, intents: {} },
      onTravelIntentChange: vi.fn(),
    }, true)

    expect(screen.getByTestId('result-ranking')).toHaveTextContent('Prévia visual — nenhum dado é gravado nesta rota.')
    expect(screen.queryByTestId('result-travel-intent')).not.toBeInTheDocument()
    const trigger = screen.getAllByRole('button', { name: /Abrir caderno de/i })[0]!
    fireEvent.click(trigger)
    expect(screen.getByTestId('city-notebook')).toBeVisible()
  })

  it('offers every route stop as a want-to-visit toggle below the board', () => {
    setReducedMotion(true)
    const onTravelIntentChange = vi.fn()
    const state = fixtureResult('completed', 3)
    renderBoard(state, {
      travelIntent: { version: 1, intents: {} },
      onTravelIntentChange,
    })

    const section = screen.getByTestId('result-travel-intent')
    expect(screen.getByRole('heading', { name: 'Qual parada entrou nos seus planos?' })).toBeVisible()
    expect(section.querySelectorAll('li')).toHaveLength(state.result.cityOrder.length)
    const firstCityId = state.result.cityOrder[0]!
    const firstButton = screen.getByTestId(`result-travel-intent-${firstCityId}`)
    expect(firstButton).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(firstButton)
    expect(onTravelIntentChange).toHaveBeenCalledWith(firstCityId, 'want-to-visit')

    cleanup()
    renderBoard(state, {
      travelIntent: { version: 1, intents: { [firstCityId]: 'want-to-visit' } },
      onTravelIntentChange,
    })
    expect(screen.getByTestId(`result-travel-intent-${firstCityId}`)).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByTestId(`result-travel-intent-${firstCityId}`))
    expect(onTravelIntentChange).toHaveBeenLastCalledWith(firstCityId, null)
  })

  it('omits travel planning when there is no change callback', () => {
    setReducedMotion(true)
    renderBoard(fixtureResult('completed', 3), {
      travelIntent: { version: 1, intents: {} },
    })

    expect(screen.queryByTestId('result-travel-intent')).not.toBeInTheDocument()
  })

  it('shows the saving footer when no ranking exists and the board is a real match', () => {
    setReducedMotion(true)
    renderBoard(fixtureResult('completed', 3))

    expect(screen.getByTestId('result-ranking')).toHaveTextContent('Registrando tentativa local…')
  })

  it('falls back to the manual share textarea when clipboard copying fails', async () => {
    setReducedMotion(true)
    vi.stubGlobal('navigator', {
      ...navigator,
      share: undefined,
      canShare: undefined,
      clipboard: {
        writeText: vi.fn().mockRejectedValue(new Error('blocked')),
      },
    })
    renderBoard(fixtureResult('completed', 6))

    fireEvent.click(screen.getByTestId('result-share'))

    await waitFor(() => expect(screen.getByTestId('result-share-manual')).toBeVisible())
    expect((screen.getByTestId('result-share-manual') as HTMLTextAreaElement).value).toContain('MinasGuess — Clássico')
  })
})

function renderBoard(state: ResultState, extra: Partial<Parameters<typeof ResultCarimbo>[0]> = {}, previewMode = false) {
  return render(<ResultCarimbo
    content={content}
    state={state}
    ranking={extra.ranking ?? null}
    travelStamp={extra.travelStamp ?? null}
    matchFetimons={extra.matchFetimons ?? []}
    newlyUnlockedAchievements={extra.newlyUnlockedAchievements ?? []}
    newlyUnlockedSecrets={extra.newlyUnlockedSecrets ?? []}
    previewMode={previewMode}
    currentAttemptId={extra.currentAttemptId ?? null}
    travelIntent={extra.travelIntent}
    onTravelIntentChange={extra.onTravelIntentChange}
    onReplay={vi.fn()}
    onCollection={vi.fn()}
    onHome={vi.fn()}
  />)
}

function fixtureResult(kind: 'completed' | 'timeout', hits: number): ResultState {
  const cityOrder = content.cities.slice(0, 6).map((city) => city.id)
  const history = Array.from({ length: 6 }, (_, index) => index < hits)
  if (kind === 'timeout') {
    return {
      phase: 'result-timeout',
      result: {
        mode: 'challenge',
        rules: { ...rulesForMode('challenge'), cityCount: 6 },
        status: 'timeout',
        cityOrder,
        score: hits * 100,
        hits,
        elapsedMs: 90_000,
        remainingMs: 0,
        speedBonus: 0,
        history: history.map((value, index) => (index < Math.min(hits, 2) ? value : null)),
        roundsSeen: Math.min(3, 6),
      },
    }
  }
  return {
    phase: 'result-completed',
    result: {
      mode: 'classic',
      rules: { ...rulesForMode('classic'), cityCount: 6 },
      status: 'completed',
      cityOrder,
      score: hits * 100,
      hits,
      elapsedMs: 64_000,
      remainingMs: null,
      speedBonus: 0,
      history,
    },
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

function restoreNavigator(key: 'share' | 'canShare' | 'clipboard') {
  const descriptor = navigatorDescriptors[key]
  if (descriptor) Object.defineProperty(navigator, key, descriptor)
  else delete (navigator as unknown as Record<string, unknown>)[key]
}

const navigatorDescriptors = {
  share: Object.getOwnPropertyDescriptor(navigator, 'share'),
  canShare: Object.getOwnPropertyDescriptor(navigator, 'canShare'),
  clipboard: Object.getOwnPropertyDescriptor(navigator, 'clipboard'),
}
