import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { JokerCardProgress } from '../persistence/joker-card'
import { CollectionJokerCard, type JokerCardUseOutcome } from './CollectionJokerCard'

afterEach(cleanup)

const available: JokerCardProgress = { version: 1, usedCityId: null, usedAt: null }

describe('Carta Coringa chapter', () => {
  it('lists locked names only and never spends without confirmation', () => {
    const onUse = vi.fn(() => outcome('used'))
    render(<CollectionJokerCard
      cities={[
        { id: 'caxambu', name: 'Caxambu', discovered: true },
        { id: 'varginha', name: 'Varginha', discovered: false },
        { id: 'baependi', name: 'Baependi', discovered: false },
      ]}
      port={{ progress: available, onUse }}
    />)

    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Disponível')
    expect(document.querySelector('[data-joker-city="caxambu"]')).toBeNull()
    expect(document.querySelectorAll('[data-joker-city]')).toHaveLength(2)

    const use = screen.getByTestId('collection-joker-use')
    expect(use).toBeDisabled()
    fireEvent.click(screen.getByText('Varginha'))
    expect(use).toBeEnabled()
    expect(onUse).not.toHaveBeenCalled()

    fireEvent.click(use)
    expect(screen.getByTestId('collection-joker-confirm-panel')).toHaveTextContent('Varginha')
    expect(onUse).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(onUse).not.toHaveBeenCalled()
    expect(screen.queryByTestId('collection-joker-confirm-panel')).toBeNull()
  })

  it('shows the spent card, the secret and the notebook of the stamped city', () => {
    const onOpenCity = vi.fn()
    const onUse = () => outcome('used', { cityName: 'Caxambu', unlockedSecretTitles: ['Dez carimbos no bolso'] })
    const chapter = (progress: JokerCardProgress) => <CollectionJokerCard
      cities={[
        { id: 'caxambu', name: 'Caxambu', discovered: progress.usedCityId === 'caxambu' },
      ]}
      onOpenCity={onOpenCity}
      port={{ progress, onUse }}
    />
    const view = render(chapter(available))

    fireEvent.click(screen.getByText('Caxambu'))
    fireEvent.click(screen.getByTestId('collection-joker-use'))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e carimbar' }))

    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Usada')
    const message = screen.getByTestId('collection-joker-message')
    expect(message).toHaveAttribute('data-joker-status', 'used')
    expect(message).toHaveTextContent('Caxambu')
    expect(message).toHaveTextContent('Segredo desbloqueado: Dez carimbos no bolso.')

    // The Collection re-reads the card, exactly like the app does after the command.
    view.rerender(chapter({ version: 1, usedCityId: 'caxambu', usedAt: '2026-09-24T12:00:00.000Z' }))
    fireEvent.click(screen.getByRole('button', { name: 'Abrir caderno de Caxambu' }))
    expect(onOpenCity).toHaveBeenCalledWith('caxambu', expect.anything())
  })

  it('keeps the card available when the attempt is refused', () => {
    const cases: readonly [JokerCardUseOutcome, string][] = [
      [outcome('already-used'), 'já foi usada'],
      [outcome('already-discovered'), 'já estava descoberta'],
      [outcome('all-discovered'), 'continua guardada'],
      [outcome('storage-failed'), 'continua disponível'],
    ]
    for (const [result, expected] of cases) {
      const view = render(<CollectionJokerCard
        cities={[{ id: 'varginha', name: 'Varginha', discovered: false }]}
        port={{ progress: available, onUse: () => result }}
      />)

      fireEvent.click(screen.getByText('Varginha'))
      fireEvent.click(screen.getByTestId('collection-joker-use'))
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar e carimbar' }))

      expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Disponível')
      expect(screen.getByTestId('collection-joker-message')).toHaveTextContent(expected)
      view.unmount()
    }
  })

  it('informs a complete passport without offering a selector', () => {
    const onUse = vi.fn(() => outcome('all-discovered'))
    render(<CollectionJokerCard
      cities={[{ id: 'caxambu', name: 'Caxambu', discovered: true }]}
      port={{ progress: { version: 1, usedCityId: 'caxambu', usedAt: '2026-09-24T12:00:00.000Z' }, onUse }}
    />)

    expect(screen.queryByTestId('collection-joker-selector')).toBeNull()
    expect(screen.getByTestId('collection-joker-used')).toHaveTextContent('Caxambu')
    expect(onUse).not.toHaveBeenCalled()
  })

  it('keeps the card when there is no locked city left', () => {
    render(<CollectionJokerCard
      cities={[{ id: 'caxambu', name: 'Caxambu', discovered: true }]}
      port={{ progress: available, onUse: vi.fn(() => outcome('all-discovered')) }}
    />)

    expect(screen.getByTestId('collection-joker-complete')).toHaveTextContent('Todas as cidades já foram descobertas')
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Disponível')
    expect(screen.queryByTestId('collection-joker-selector')).toBeNull()
  })
})

function outcome(status: JokerCardUseOutcome['status'], extra: Partial<JokerCardUseOutcome> = {}): JokerCardUseOutcome {
  return { status, cityName: null, unlockedSecretTitles: [], ...extra }
}
