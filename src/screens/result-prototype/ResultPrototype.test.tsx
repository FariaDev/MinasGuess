import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../../content/generated/content-manifest.json'
import { contentManifestSchema } from '../../content/schema'
import { rulesForMode } from '../../game-core/rules'
import { passportSealLabel } from '../passport-seal'
import { selectResultTitle } from '../result-title'
import type { ResultState } from '../types'
import { ResultPrototype } from './ResultPrototype'
import { stateForPreview } from './result-prototype-model'

const content = contentManifestSchema.parse(manifestJson)
const cityOrder = content.cities.slice(0, 6).map((city) => city.id)
const routeCities = cityOrder.map((id) => content.cities.find((city) => city.id === id)!)

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('Result prototype board', () => {
  it.each([
    ['folha', 'Folha'],
    ['rota', 'Rota'],
  ] as const)('renders the %s direction with the real route interaction', (variant, label) => {
    renderPrototype(variant, 'mixed')

    expect(screen.getByTestId('result-prototype')).toHaveAttribute('data-prototype-variant', variant)
    expect(screen.getByTestId('result-prototype-route').querySelectorAll('li')).toHaveLength(6)
    expect(screen.getByTestId('result-prototype-switcher')).toHaveTextContent(label)

    const secondCity = content.cities[1]!
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`Rodada 2: ${secondCity.name}`) }))
    expect(screen.getByRole('heading', { name: secondCity.name })).toBeVisible()
  })

  it('closes a Carimbo perfect run as a Decide match board', async () => {
    vi.useFakeTimers()
    renderPrototype('carimbo', 'perfect')
    const preview = stateForPreview(baseState(), 'perfect').result
    const firstCity = routeCities[0]!
    const cityInitials = passportSealLabel(firstCity.id, firstCity.name)
    const scoreNode = () => within(screen.getByTestId('result-prototype-seal')).getByTestId('result-prototype-score')

    expect(screen.getByTestId('result-prototype')).toHaveAttribute('data-prototype-variant', 'carimbo')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(selectResultTitle(preview).label)
    expect(scoreNode()).toHaveAttribute('data-score', String(preview.score))
    await act(async () => {
      vi.advanceTimersByTime(2_000)
      await Promise.resolve()
    })
    expect(scoreNode()).toHaveTextContent(String(preview.score))
    expect(screen.getByTestId('result-prototype-seal')).toHaveTextContent('MG')
    if (cityInitials !== 'MG') expect(screen.getByTestId('result-prototype-seal')).not.toHaveTextContent(cityInitials)
    expect(screen.getByRole('button', { name: 'Jogar novamente' })).toBeVisible()
    expect(screen.getByTestId('result-prototype-route').querySelectorAll('li')).toHaveLength(preview.cityOrder.length)
    expect(screen.queryByRole('link', { name: 'Saiba mais' })).not.toBeInTheDocument()
    for (const city of routeCities) {
      expect(screen.queryByRole('heading', { name: city.name })).not.toBeInTheDocument()
    }

    const finds = screen.getByTestId('result-prototype-finds')
    expect(finds).toHaveAttribute('data-revealed', 'true')
    expect(finds).toHaveTextContent('Lobino')
    expect(finds).toHaveTextContent('Primeira fala da estrada')
    expect(finds.querySelector('figure')).not.toBeNull()
    expect(finds.querySelector('article')).toBeNull()
    expect(screen.queryByTestId('result-prototype-seal-hint')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-prototype-seal').tagName).not.toBe('BUTTON')
    expect(screen.getByText('6 de 6 cidades · 1 min 04 s')).toBeVisible()
  })

  it('keeps a Carimbo timeout quiet and titled as the run', () => {
    renderPrototype('carimbo', 'timeout')
    const preview = stateForPreview(baseState(), 'timeout').result

    expect(screen.getByTestId('result-prototype')).toHaveAttribute('data-result-tone', 'timeout')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(selectResultTitle(preview).label)
    expect(screen.getByTestId('result-prototype-seal')).toHaveTextContent('MG')
    expect(screen.queryByTestId('result-prototype-celebration')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Saiba mais' })).not.toBeInTheDocument()
    expect(screen.queryByTestId('result-prototype-finds')).not.toBeInTheDocument()
    expect(screen.queryByTestId('result-prototype-seal-hint')).not.toBeInTheDocument()
  })

  it('previews timeout without celebratory motion', () => {
    renderPrototype('folha', 'timeout')

    expect(screen.getByTestId('result-prototype')).toHaveAttribute('data-result-tone', 'timeout')
    expect(screen.getByTestId('result-prototype-score')).toHaveTextContent('200')
    expect(screen.queryByTestId('result-prototype-celebration')).not.toBeInTheDocument()
  })

  it('keeps Folha as one sheet with actions, route and ranking tucked away', () => {
    renderPrototype('folha', 'mixed')

    const actions = within(screen.getByTestId('result-prototype-actions'))
    expect(actions.getByRole('button', { name: 'Jogar novamente' })).toBeVisible()
    expect(actions.getByRole('button', { name: 'Compartilhar' })).toBeVisible()
    expect(actions.getByRole('button', { name: 'Voltar ao começo' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Ver coleção' })).toBeVisible()
    expect(screen.getByText('Ranking local')).toBeVisible()
  })

  it('shows a Fetimon receipt on a mixed Carimbo run', async () => {
    vi.useFakeTimers()
    renderPrototype('carimbo', 'mixed')
    const finds = screen.getByTestId('result-prototype-finds')
    await act(async () => {
      vi.advanceTimersByTime(2_000)
      await Promise.resolve()
    })
    expect(finds).toHaveAttribute('data-revealed', 'true')
    expect(finds).toHaveTextContent('Tourelo')
    expect(finds).toHaveTextContent('Novo encontro')
    expect(finds.querySelector('figure')).not.toBeNull()
    expect(finds.querySelector('article')).toBeNull()
    expect(finds.querySelector('button')).toBeNull()
  })

  it('celebrates the Carimbo score on a perfect run', () => {
    renderPrototype('carimbo', 'perfect')

    expect(screen.getByTestId('result-prototype-celebration').querySelectorAll('i')).toHaveLength(14)
    const actions = within(screen.getByTestId('result-prototype-actions'))
    expect(actions.getByRole('button', { name: 'Jogar novamente' })).toBeVisible()
    expect(actions.getByRole('button', { name: 'Ver coleção' })).toBeVisible()
  })

  it('keeps Rota as a photo strip without a second city card or full-screen burst', () => {
    renderPrototype('rota', 'perfect')

    expect(screen.queryByTestId('result-prototype-celebration')).not.toBeInTheDocument()
    expect(screen.getByTestId('result-prototype-score')).toHaveTextContent('600')
    expect(screen.getByTestId('result-prototype-route').querySelectorAll('li')).toHaveLength(6)
    expect(screen.queryByText('Carimbo desta rota')).not.toBeInTheDocument()
  })

  it('uses a short burst on Folha victory and none on timeout', () => {
    renderPrototype('folha', 'perfect')
    expect(screen.getByTestId('result-prototype-celebration').querySelectorAll('i')).toHaveLength(24)

    cleanup()
    renderPrototype('folha', 'timeout')
    expect(screen.queryByTestId('result-prototype-celebration')).not.toBeInTheDocument()
  })

  it('keeps variant and preview state in shareable switcher links', () => {
    renderPrototype('rota', 'challenge')

    expect(screen.getByRole('link', { name: 'Folha' })).toHaveAttribute(
      'href',
      '?screen=result&prototype=board&variant=folha&state=challenge',
    )
    expect(screen.getByRole('link', { name: 'Carimbo' })).toHaveAttribute(
      'href',
      '?screen=result&prototype=board&variant=carimbo&state=challenge',
    )
    expect(screen.getByRole('combobox', { name: 'Estado da prévia' })).toHaveValue('challenge')
  })

  it('offers a fanfare control for the current tone', () => {
    renderPrototype('folha', 'perfect')
    expect(screen.getByRole('button', { name: 'Tocar fanfarra' })).toBeVisible()
  })
})

function baseState(): ResultState {
  return {
    phase: 'result-completed',
    result: {
      mode: 'classic',
      rules: rulesForMode('classic'),
      status: 'completed',
      cityOrder,
      score: 600,
      hits: 6,
      elapsedMs: 64_000,
      remainingMs: null,
      speedBonus: 0,
      history: [true, true, true, true, true, true],
    },
  }
}

function renderPrototype(
  variant: 'folha' | 'carimbo' | 'rota',
  previewState: 'perfect' | 'mixed' | 'timeout' | 'challenge',
) {
  return render(<ResultPrototype
    content={content}
    state={baseState()}
    currentAttemptId={null}
    ranking={null}
    travelStamp={null}
    previewMode
    prototype={{ variant, state: previewState }}
    onReplay={vi.fn()}
    onCollection={vi.fn()}
    onHome={vi.fn()}
  />)
}
