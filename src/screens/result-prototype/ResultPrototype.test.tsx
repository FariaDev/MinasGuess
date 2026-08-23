import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../../content/generated/content-manifest.json'
import { contentManifestSchema } from '../../content/schema'
import { rulesForMode } from '../../game-core/rules'
import type { ResultState } from '../types'
import { ResultPrototype } from './ResultPrototype'

const content = contentManifestSchema.parse(manifestJson)
const cityOrder = content.cities.slice(0, 6).map((city) => city.id)

afterEach(cleanup)

describe('Result prototype board', () => {
  it.each([
    ['placar', 'Placar de estrada'],
    ['caderno', 'Caderno de viagem'],
    ['passaporte', 'Passaporte final'],
  ] as const)('renders the %s direction with the real route interaction', (variant, label) => {
    renderPrototype(variant, 'mixed')

    expect(screen.getByTestId('result-prototype')).toHaveAttribute('data-prototype-variant', variant)
    expect(screen.getByTestId('result-prototype-route').querySelectorAll('li')).toHaveLength(6)
    expect(screen.getByTestId('result-prototype-switcher')).toHaveTextContent(label)
    if (variant === 'caderno') {
      expect(screen.getByRole('heading', { name: 'Rota da partida' })).toBeVisible()
    }

    const secondCity = content.cities[1]!
    fireEvent.click(screen.getByRole('button', { name: new RegExp(`Rodada 2: ${secondCity.name}`) }))
    expect(screen.getByRole('heading', { name: secondCity.name })).toBeVisible()
  })

  it('previews timeout without celebratory motion', () => {
    renderPrototype('placar', 'timeout')

    expect(screen.getByTestId('result-prototype')).toHaveAttribute('data-result-tone', 'timeout')
    expect(screen.getByRole('heading', { name: 'Partida encerrada.' })).toBeVisible()
    expect(screen.getByTestId('result-prototype-score')).toHaveTextContent('200')
    expect(screen.queryByTestId('result-prototype-celebration')).not.toBeInTheDocument()
  })

  it('keeps the Caderno as an open spread with actions, route and summary visible', () => {
    renderPrototype('caderno', 'mixed')

    const actions = within(screen.getByTestId('result-prototype-actions'))
    expect(actions.getByRole('button', { name: 'Jogar novamente' })).toBeVisible()
    expect(actions.getByRole('button', { name: 'Compartilhar resultado' })).toBeVisible()
    expect(actions.getByRole('button', { name: 'Voltar ao começo' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Rota da partida' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'A viagem em números' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Ver coleção' })).toBeVisible()
    expect(screen.getByText('Ranking local')).toBeVisible()
  })

  it('uses full-screen confetti only for Caderno victories', () => {
    const view = renderPrototype('caderno', 'challenge')
    const cadernoCelebration = screen.getByTestId('result-prototype-celebration')
    expect(cadernoCelebration).toHaveAttribute('data-variant', 'caderno')
    expect(cadernoCelebration.querySelectorAll('i')).toHaveLength(48)

    view.unmount()
    renderPrototype('placar', 'perfect')
    expect(screen.getByTestId('result-prototype-celebration').querySelectorAll('i')).toHaveLength(16)

    cleanup()
    renderPrototype('caderno', 'timeout')
    expect(screen.queryByTestId('result-prototype-celebration')).not.toBeInTheDocument()
  })

  it('keeps variant and preview state in shareable switcher links', () => {
    renderPrototype('caderno', 'challenge')

    expect(screen.getByRole('link', { name: 'Ver Placar de estrada' })).toHaveAttribute(
      'href',
      '?screen=result&prototype=board&variant=placar&state=challenge',
    )
    expect(screen.getByRole('link', { name: 'Ver Passaporte final' })).toHaveAttribute(
      'href',
      '?screen=result&prototype=board&variant=passaporte&state=challenge',
    )
    expect(screen.getByRole('combobox', { name: 'Estado da prévia do resultado' })).toHaveValue('challenge')
  })

  it('lets the comparison switcher be collapsed without losing its current state', () => {
    renderPrototype('caderno', 'mixed')

    const toggle = screen.getByTestId('result-prototype-switcher').querySelector('button')
    if (!toggle) throw new Error('Expected the prototype switcher toggle')
    expect(toggle).toHaveAttribute('aria-label', 'Recolher seletor de comparação')
    fireEvent.click(toggle)

    expect(toggle).toHaveAttribute(
      'aria-label',
      'Abrir comparação: Caderno de viagem, Rota mista',
    )
    expect(toggle).toHaveAttribute(
      'aria-expanded',
      'false',
    )
  })
})

function renderPrototype(
  variant: 'placar' | 'caderno' | 'passaporte',
  previewState: 'perfect' | 'mixed' | 'timeout' | 'challenge',
) {
  const state: ResultState = {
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
  return render(<ResultPrototype
    content={content}
    state={state}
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
