import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import type { GameResult } from '../game-core'
import { rulesForMode } from '../game-core/rules'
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
    renderBoard(fixtureResult('completed', 3))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'victory')
    expect(screen.getByTestId('result-confetti')).toBeInTheDocument()
    expect(screen.getByTestId('result-performance-title')).toHaveTextContent('Conhecedor das Praças')
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-perfect', 'false')
    expect(screen.getByTestId('result-mascot')).toHaveAttribute('data-pose', 'corrida')
  })

  it('uses the defeat treatment without celebratory confetti below the victory threshold', () => {
    renderBoard(fixtureResult('completed', 2))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'defeat')
    expect(screen.queryByTestId('result-confetti')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-performance-title')).toHaveTextContent('Mineiro em Treinamento')
    expect(screen.getByTestId('result-mascot')).toHaveAttribute('data-pose', 'triste')
  })

  it('celebrates a perfect completed route with Queijim Supremo', () => {
    renderBoard(fixtureResult('completed', 6))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-perfect', 'true')
    expect(screen.getByTestId('result-performance-title')).toHaveTextContent('Queijim Supremo')
    expect(screen.getByRole('heading', { name: 'Rota perfeita.' })).toBeVisible()
    expect(screen.getByTestId('result-confetti')).toBeInTheDocument()
    expect(screen.getByTestId('result-mascot')).toHaveAttribute('data-pose', 'corrida')
    expect(screen.getByTestId('result-intro')).toHaveTextContent('6 de 6')
  })

  it('uses city count from the match for perfect intro (not hardcoded six)', () => {
    const short = fixtureResult('completed', 3)
    const cityOrder = content.cities.slice(0, 3).map((city) => city.id)
    renderBoard({
      ...short,
      cityOrder,
      hits: 3,
      score: 300,
      rules: { ...short.rules, cityCount: 3, totalDurationMs: null },
      history: [true, true, true],
    })

    expect(screen.getByTestId('result-intro')).toHaveTextContent('3 de 3')
    expect(screen.getByTestId('result-intro')).not.toHaveTextContent(/Seis de seis/i)
  })

  it('keeps timeout separate from victory and defeat completion effects', () => {
    renderBoard(fixtureResult('timeout', 0))

    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-tone', 'timeout')
    expect(screen.queryByTestId('result-confetti')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-performance-title')).toHaveTextContent('Tempo esgotado no caminho')
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-perfect', 'false')
    expect(screen.getByTestId('result-mascot')).toHaveAttribute('data-pose', 'triste')
  })

  it('shows the sad mascot for a single hit — same band as finalDefeat SFX', () => {
    renderBoard(fixtureResult('completed', 1))

    expect(screen.getByTestId('result-mascot')).toHaveAttribute('data-pose', 'triste')
  })

  it('uses Collection passport seal initials on the travel stamp (not generic MG)', () => {
    renderBoard(fixtureResult('completed', 4), {
      travelStamp: {
        title: 'Novo carimbo',
        city: 'Machado',
        progress: '1/30',
        newCityIds: ['machado'],
      },
    })

    const seal = screen.getByTestId('travel-stamp').querySelector('[data-seal-label]')
    expect(seal).toHaveAttribute('data-seal-label', 'MA')
    expect(seal).toHaveTextContent('MA')
  })

  it('keeps secondary panels in the DOM and exposes temporary mobile expansion controls', () => {
    renderBoard(fixtureResult('completed', 6))

    const historyToggle = screen.getByTestId('result-history-toggle')
    const rankingToggle = screen.getByTestId('result-ranking-toggle')
    expect(historyToggle).toHaveAttribute('aria-expanded', 'false')
    expect(rankingToggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByTestId('result-route')).toBeInTheDocument()
    // Board unit tests use previewMode, so ranking shows the preview copy.
    expect(screen.getByText(/Prévia visual|Registrando tentativa local/)).toBeInTheDocument()

    fireEvent.click(historyToggle)
    fireEvent.click(rankingToggle)

    expect(historyToggle).toHaveAttribute('aria-expanded', 'true')
    expect(rankingToggle).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByTestId('result-history')).toHaveAttribute('data-mobile-expanded', 'true')
    expect(screen.getByTestId('result-ranking')).toHaveAttribute('data-mobile-expanded', 'true')
  })

  it('links Saiba mais for the selected city in the route detail', () => {
    const result = fixtureResult('completed', 6)
    renderBoard(result)
    fireEvent.click(screen.getByTestId('result-history-toggle'))

    const firstCity = content.cities.find((city) => city.id === result.cityOrder[0])
    expect(firstCity).toBeTruthy()
    const learnMore = screen.getByTestId('result-learn-more')
    expect(learnMore).toHaveTextContent(`Saiba mais sobre ${firstCity!.name}`)
    const href = learnMore.getAttribute('href') ?? ''
    expect(href.startsWith('https://pt.wikipedia.org/wiki/Special:Search?')).toBe(true)
    const search = new URL(href).searchParams.get('search') ?? ''
    expect(search).toContain(firstCity!.name)
    expect(search).toContain('Minas Gerais')
  })

  it('summarises Fetimon finds, achievements and secrets from the current match', () => {
    renderBoard(fixtureResult('completed', 4), {
      matchFetimons: [
        { id: 'lobino', name: 'Lobino', isNew: true, freeHint: true },
        { id: 'capirina', name: 'Capirina', isNew: false, freeHint: false },
      ],
      newlyUnlockedAchievements: [
        { id: 'first-trip', title: 'Primeira viagem' },
        { id: 'three-hits', title: 'Três na rota' },
      ],
      newlyUnlockedSecrets: [
        { id: 'rare-first', title: 'Primeira fala da estrada' },
      ],
    })

    const fetimons = screen.getByTestId('result-match-fetimons')
    expect(fetimons).toHaveAttribute('data-has-finds', 'true')
    expect(fetimons).toHaveTextContent('Lobino (novo)')
    expect(fetimons).toHaveTextContent('Capirina')
    expect(fetimons).toHaveTextContent('1 dica grátis')
    expect(fetimons).toHaveTextContent('2')
    expect(fetimons).toHaveTextContent('encontros')
    expect(fetimons.querySelectorAll('img')).toHaveLength(2)
    expect(fetimons.querySelector('img')?.getAttribute('src')).toContain('lobino')

    const achievements = screen.getByTestId('result-match-achievements')
    expect(achievements).toHaveAttribute('data-has-finds', 'true')
    expect(achievements).toHaveTextContent('Primeira viagem')
    expect(achievements).toHaveTextContent('Três na rota')
    expect(achievements).toHaveTextContent('2')
    expect(achievements).toHaveTextContent('novas')
    // Collection-style seals stack one OK per unlock (capped at 3 in the mark).
    expect(achievements.textContent?.match(/OK/g)?.length).toBe(2)

    const secrets = screen.getByTestId('result-match-secrets')
    expect(secrets).toHaveAttribute('data-has-finds', 'true')
    expect(secrets).toHaveTextContent('Primeira fala da estrada')
    expect(secrets).toHaveTextContent('1')
    expect(secrets).toHaveTextContent('novo')
    expect(secrets.textContent?.match(/OK/g)?.length).toBe(1)
  })

  it('hides zero discovery rows when nothing new unlocked', () => {
    renderBoard(fixtureResult('completed', 2, 'challenge'))

    expect(screen.queryByTestId('result-discoveries')).not.toBeInTheDocument()
    expect(screen.queryByTestId('result-match-fetimons')).not.toBeInTheDocument()
    expect(screen.queryByTestId('result-match-achievements')).not.toBeInTheDocument()
    expect(screen.queryByTestId('result-match-secrets')).not.toBeInTheDocument()
  })

  it('shows only rows with finds and uses Collection seals for progress', () => {
    renderBoard(fixtureResult('completed', 3), {
      newlyUnlockedSecrets: [{ id: 'rare-first', title: 'Primeira fala da estrada' }],
    })

    expect(screen.getByTestId('result-discoveries')).toBeInTheDocument()
    expect(screen.queryByTestId('result-match-fetimons')).not.toBeInTheDocument()
    expect(screen.queryByTestId('result-match-achievements')).not.toBeInTheDocument()
    const secrets = screen.getByTestId('result-match-secrets')
    expect(secrets).toHaveTextContent('OK')
    expect(secrets).toHaveTextContent('Primeira fala da estrada')
  })

  it('shares a spoiler-free result with the native API', async () => {
    const share = vi.fn(async (data: ShareData) => { void data })
    stubNavigator('share', share)
    stubNavigator('canShare', vi.fn(() => true))
    renderBoard(fixtureResult('completed', 5))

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
    renderBoard(fixtureResult('completed', 3), { onReplay, onHome })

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
    const { unmount } = renderBoard(fixtureResult('completed', 4))

    fireEvent.click(screen.getByTestId('result-share'))
    await waitFor(() => expect(screen.getByTestId('result-share-status')).toHaveTextContent('Resultado copiado.'))
    expect(writeText).toHaveBeenCalledOnce()

    unmount()
    stubNavigator('share', vi.fn(async () => { throw Object.assign(new Error('cancelled'), { name: 'AbortError' }) }))
    stubNavigator('clipboard', { writeText: vi.fn(async () => undefined) })
    renderBoard(fixtureResult('completed', 4))
    fireEvent.click(screen.getByTestId('result-share'))
    await waitFor(() => expect(screen.getByTestId('result-share')).toHaveTextContent('Compartilhar resultado'))
    expect(screen.queryByTestId('result-share-status')).not.toBeInTheDocument()
    expect(screen.queryByTestId('result-share-manual')).not.toBeInTheDocument()
  })
})

describe('result reveal sequence', () => {
  it('starts on the reveal overlay and opens the board when skipped', async () => {
    renderResult(fixtureResult('completed', 4), {
      travelStamp: {
        title: 'Passaporte MG',
        city: 'Sul de Minas',
        progress: 'Continue explorando',
        newCityIds: [],
      },
    })

    await waitFor(() => expect(screen.getByTestId('result-reveal')).toBeInTheDocument())
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'reveal')
    expect(screen.queryByTestId('result-confetti')).not.toBeInTheDocument()

    fireEvent.click(screen.getByTestId('result-reveal-skip'))

    expect(screen.queryByTestId('result-reveal')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'board')
    expect(screen.getByTestId('result-actions')).toBeInTheDocument()
    expect(screen.getByTestId('result-confetti')).toBeInTheDocument()
  })

  it('advances through cards and opens the board on the last step', async () => {
    renderResult(fixtureResult('completed', 5), {
      travelStamp: {
        title: 'Novo carimbo',
        city: 'Varginha',
        progress: '1/30',
        newCityIds: ['varginha'],
      },
      matchFetimons: [{ id: 'lobino', name: 'Lobino', isNew: true, freeHint: false }],
      newlyUnlockedAchievements: [{ id: 'first-trip', title: 'Primeira viagem' }],
    })

    await waitFor(() => expect(screen.getByTestId('result-reveal')).toBeInTheDocument())
    // title → score → hits → passport → fetimons → achievements = 6 cards
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(screen.getByTestId('result-reveal-advance'))
      expect(screen.getByTestId('result-reveal')).toBeInTheDocument()
    }
    expect(screen.getByTestId('result-reveal-advance')).toHaveTextContent('Ver resumo completo')
    fireEvent.click(screen.getByTestId('result-reveal-advance'))
    expect(screen.queryByTestId('result-reveal')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'board')
  })

  it('skips the reveal on preview routes', () => {
    renderBoard(fixtureResult('completed', 3))
    expect(screen.queryByTestId('result-reveal')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-screen')).toHaveAttribute('data-result-phase', 'board')
  })
})

function renderBoard(result: GameResult, options: Parameters<typeof renderResult>[1] = {}) {
  return renderResult(result, { ...options, previewMode: true })
}

function renderResult(result: GameResult, options: {
  onReplay?: () => void
  onHome?: () => void
  previewMode?: boolean
  travelStamp?: {
    title: string
    city: string
    progress: string
    newCityIds: readonly string[]
  } | null
  matchFetimons?: ReadonlyArray<{ id: string; name: string; isNew: boolean; freeHint: boolean }>
  newlyUnlockedAchievements?: ReadonlyArray<{ id: string; title: string }>
  newlyUnlockedSecrets?: ReadonlyArray<{ id: string; title: string }>
} = {}) {
  const state: ResultState = {
    phase: result.status === 'timeout' ? 'result-timeout' : 'result-completed',
    result,
  }
  return render(<Result
    content={content}
    state={state}
    currentAttemptId={null}
    ranking={null}
    travelStamp={options.travelStamp ?? null}
    matchFetimons={options.matchFetimons}
    newlyUnlockedAchievements={options.newlyUnlockedAchievements}
    newlyUnlockedSecrets={options.newlyUnlockedSecrets}
    previewMode={options.previewMode ?? false}
    onReplay={options.onReplay ?? vi.fn()}
    onCollection={vi.fn()}
    onHome={options.onHome ?? vi.fn()}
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

function fixtureResult(
  status: GameResult['status'],
  hits: number,
  mode: GameResult['mode'] = 'classic',
): GameResult {
  const cityOrder = content.cities.slice(0, 6).map((city) => city.id)
  return {
    mode,
    rules: rulesForMode(mode),
    status,
    cityOrder,
    score: hits * 100,
    hits,
    elapsedMs: 10_000,
    remainingMs: mode === 'challenge' ? 12_000 : null,
    speedBonus: mode === 'challenge' ? 60 : 0,
    history: cityOrder.map((_, index) => index < hits),
  }
}
