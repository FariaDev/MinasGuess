import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { JokerCardProgress } from '../persistence/joker-card'
import { CollectionJokerCard, type JokerCardUseOutcome } from './CollectionJokerCard'

afterEach(cleanup)

const available: JokerCardProgress = { version: 1, usedCityId: null, usedAt: null, usedToken: null }
const spent = (usedCityId: string): JokerCardProgress => ({
  version: 1, usedCityId, usedAt: '2026-09-24T12:00:00.000Z', usedToken: 'token-a',
})

describe('Carta Coringa chapter', () => {
  it('lists locked names only and never spends without confirmation', () => {
    const onUse = vi.fn(async () => outcome('used'))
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

  it('shows the spent card, the secret and the notebook of the stamped city', async () => {
    const onOpenCity = vi.fn()
    const onUse = async () => outcome('used', { cityName: 'Caxambu', unlockedSecretTitles: ['Dez carimbos no bolso'] })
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

    // The app publishes the spent card as soon as the command answers.
    view.rerender(chapter(spent('caxambu')))
    await waitFor(() => expect(screen.getByTestId('collection-joker-message')).toHaveAttribute('data-joker-status', 'used'))
    const message = screen.getByTestId('collection-joker-message')
    expect(message).toHaveTextContent('Caxambu')
    expect(message).toHaveTextContent('Segredo desbloqueado: Dez carimbos no bolso.')
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Usada')
    fireEvent.click(screen.getByRole('button', { name: 'Abrir caderno de Caxambu' }))
    expect(onOpenCity).toHaveBeenCalledWith('caxambu', expect.anything())
  })

  it('takes the visual state from the restored progress, not from its own memory', async () => {
    const onUse = vi.fn(async () => outcome('used', { cityName: 'Caxambu' }))
    const chapter = (progress: JokerCardProgress) => <CollectionJokerCard
      cities={[
        { id: 'caxambu', name: 'Caxambu', discovered: progress.usedCityId === 'caxambu' },
        { id: 'varginha', name: 'Varginha', discovered: false },
      ]}
      port={{ progress, onUse }}
    />
    const view = render(chapter(available))

    fireEvent.click(screen.getByText('Caxambu'))
    fireEvent.click(screen.getByTestId('collection-joker-use'))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e carimbar' }))
    // The app publishes the spent card as soon as the command answers.
    view.rerender(chapter(spent('caxambu')))
    await waitFor(() => expect(screen.getByTestId('collection-joker-message')).toHaveAttribute('data-joker-status', 'used'))

    // A copy restored without reloading brings the card back: the chapter must
    // follow the restored progress instead of keeping its own "usada" state.
    view.rerender(chapter(available))
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Disponível')
    expect(screen.getByTestId('collection-joker-selector')).toBeVisible()
    expect(screen.queryByTestId('collection-joker-message')).toBeNull()
    expect(screen.queryByTestId('collection-joker-used')).toBeNull()
    // The restored copy still locks the selected city, so the choice survives.
    expect(screen.getByTestId('collection-joker-use')).toBeEnabled()
  })

  it('keeps the card available when the attempt is refused', async () => {
    const cases: readonly [JokerCardUseOutcome, string][] = [
      [outcome('already-discovered'), 'já estava descoberta'],
      [outcome('all-discovered'), 'continua guardada'],
      [outcome('storage-failed'), 'continua disponível'],
      [outcome('undo-failed'), 'Recarregue a página'],
      [outcome('unsupported'), 'trava entre abas'],
    ]
    for (const [result, expected] of cases) {
      const view = render(<CollectionJokerCard
        cities={[{ id: 'varginha', name: 'Varginha', discovered: false }]}
        port={{ progress: available, onUse: async () => result }}
      />)

      fireEvent.click(screen.getByText('Varginha'))
      fireEvent.click(screen.getByTestId('collection-joker-use'))
      fireEvent.click(screen.getByRole('button', { name: 'Confirmar e carimbar' }))

      await waitFor(() => expect(screen.getByTestId('collection-joker-message')).toHaveTextContent(expected))
      expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Disponível')
      view.unmount()
    }
  })

  it('keeps the undo warning visible when the browser kept the card used', async () => {
    // The undo could not be written: the card stays used in the browser, and
    // the player still has to know the discovery was not saved.
    const chapter = (progress: JokerCardProgress) => <CollectionJokerCard
      cities={[{ id: 'caxambu', name: 'Caxambu', discovered: progress.usedCityId === 'caxambu' }]}
      port={{ progress, onUse: async () => outcome('undo-failed') }}
    />
    const view = render(chapter(available))

    fireEvent.click(screen.getByText('Caxambu'))
    fireEvent.click(screen.getByTestId('collection-joker-use'))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e carimbar' }))
    // The app publishes the record the browser really holds: still used.
    view.rerender(chapter(spent('caxambu')))

    await waitFor(() => expect(screen.getByTestId('collection-joker-message')).toHaveTextContent('Recarregue a página'))
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Usada')
    expect(screen.getByTestId('collection-joker-used')).toHaveTextContent('Caxambu')
  })

  it('adopts the card another tab spent and answers honestly', async () => {
    const shared = outcome('already-used')
    const chapter = (progress: JokerCardProgress) => <CollectionJokerCard
      cities={[
        { id: 'varginha', name: 'Varginha', discovered: false },
        { id: 'baependi', name: 'Baependi', discovered: progress.usedCityId === 'baependi' },
      ]}
      port={{ progress, onUse: async () => shared }}
    />
    const view = render(chapter(available))

    fireEvent.click(screen.getByText('Varginha'))
    fireEvent.click(screen.getByTestId('collection-joker-use'))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e carimbar' }))

    // The other tab's use is what the card now shows: the refusal never spends.
    view.rerender(chapter(spent('baependi')))
    await waitFor(() => expect(screen.getByTestId('collection-joker-message')).toHaveTextContent('já foi usada'))
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Usada')
    expect(screen.getByTestId('collection-joker-used')).toHaveTextContent('Baependi')
    expect(screen.queryByTestId('collection-joker-selector')).toBeNull()
  })

  it('explains an unknown card instead of claiming it is available', async () => {
    const chapter = (progress: JokerCardProgress) => <CollectionJokerCard
      cities={[{ id: 'caxambu', name: 'Caxambu', discovered: progress.usedCityId === 'caxambu' }]}
      port={{ progress, onUse: async () => outcome('unconfirmed') }}
    />
    const view = render(chapter(available))

    fireEvent.click(screen.getByText('Caxambu'))
    fireEvent.click(screen.getByTestId('collection-joker-use'))
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar e carimbar' }))

    await waitFor(() => expect(screen.getByTestId('collection-joker-message')).toHaveAttribute('data-joker-status', 'unconfirmed'))
    const message = screen.getByTestId('collection-joker-message')
    expect(message).toHaveTextContent('não confirmou o estado da carta')
    expect(message).toHaveTextContent('nenhum carimbo entrou')
    expect(message).not.toHaveTextContent(/continua disponível/)
    // Neither “Disponível” nor “Usada”: the state of the record is unknown.
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Em conferência')
    // No second spend is offered while the record cannot be confirmed.
    expect(screen.queryByTestId('collection-joker-selector')).toBeNull()
    expect(screen.queryByTestId('collection-joker-use')).toBeNull()

    // The app can publish a used record while the answer stays unknown (the
    // write was accepted): the warning must survive that state instead of the
    // chapter claiming the stamp was liberated.
    view.rerender(chapter(spent('caxambu')))
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Em conferência')
    expect(screen.getByTestId('collection-joker-message')).toHaveTextContent('não confirmou')
    expect(screen.queryByTestId('collection-joker-used')).toBeNull()
  })

  it('runs one attempt at a time even with a double click', async () => {
    let resolveUse: (value: JokerCardUseOutcome) => void = () => undefined
    const onUse = vi.fn(() => new Promise<JokerCardUseOutcome>((resolve) => { resolveUse = resolve }))
    render(<CollectionJokerCard
      cities={[{ id: 'varginha', name: 'Varginha', discovered: false }]}
      port={{ progress: available, onUse }}
    />)

    fireEvent.click(screen.getByText('Varginha'))
    fireEvent.click(screen.getByTestId('collection-joker-use'))
    const confirm = screen.getByRole('button', { name: 'Confirmar e carimbar' })
    fireEvent.click(confirm)
    fireEvent.click(confirm)

    expect(screen.getByRole('button', { name: 'Carimbando…' })).toBeDisabled()
    resolveUse(outcome('used', { cityName: 'Varginha' }))
    // The guard clears with one attempt and one button back.
    await waitFor(() => expect(screen.getByTestId('collection-joker-use')).toBeEnabled())
    expect(onUse).toHaveBeenCalledOnce()
    expect(onUse).toHaveBeenCalledWith('varginha')
  })

  it('never offers a spend in a preview route', () => {
    render(<CollectionJokerCard
      cities={[{ id: 'varginha', name: 'Varginha', discovered: false }]}
      port={{ progress: available }}
    />)

    expect(screen.getByTestId('collection-joker-preview')).toHaveTextContent('não grava nada')
    expect(screen.queryByTestId('collection-joker-selector')).toBeNull()
    expect(screen.queryByTestId('collection-joker-use')).toBeNull()
  })

  it('informs a complete passport without offering a selector', () => {
    const onUse = vi.fn(async () => outcome('all-discovered'))
    render(<CollectionJokerCard
      cities={[{ id: 'caxambu', name: 'Caxambu', discovered: true }]}
      port={{ progress: spent('caxambu'), onUse }}
    />)

    expect(screen.queryByTestId('collection-joker-selector')).toBeNull()
    expect(screen.getByTestId('collection-joker-used')).toHaveTextContent('Caxambu')
    expect(onUse).not.toHaveBeenCalled()
  })

  it('keeps the card when there is no locked city left', () => {
    render(<CollectionJokerCard
      cities={[{ id: 'caxambu', name: 'Caxambu', discovered: true }]}
      port={{ progress: available, onUse: vi.fn(async () => outcome('all-discovered')) }}
    />)

    expect(screen.getByTestId('collection-joker-complete')).toHaveTextContent('Todas as cidades já foram descobertas')
    expect(screen.getByTestId('collection-joker-status')).toHaveTextContent('Disponível')
    expect(screen.queryByTestId('collection-joker-selector')).toBeNull()
  })

  it('ignores a selected city that the progress no longer offers', () => {
    const chapter = (baependiDiscovered: boolean) => <CollectionJokerCard
      cities={[
        { id: 'varginha', name: 'Varginha', discovered: false },
        { id: 'baependi', name: 'Baependi', discovered: baependiDiscovered },
      ]}
      port={{ progress: available, onUse: vi.fn(async () => outcome('used')) }}
    />
    const view = render(chapter(false))

    fireEvent.click(screen.getByText('Baependi'))
    expect(screen.getByTestId('collection-joker-use')).toBeEnabled()

    // A restore stamps the selected city: the stale selection cannot spend.
    view.rerender(chapter(true))
    expect(screen.getByTestId('collection-joker-use')).toBeDisabled()
  })
})

function outcome(status: JokerCardUseOutcome['status'], extra: Partial<JokerCardUseOutcome> = {}): JokerCardUseOutcome {
  return { status, cityName: null, unlockedSecretTitles: [], ...extra }
}
