import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { Collection } from './Collection'

const content = contentManifestSchema.parse(manifestJson)

afterEach(cleanup)

describe('collection screen', () => {
  it('shows found Fetimons and cities without revealing locked names', () => {
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: ['lobino'] }}
      travel={{
        version: 1,
        partidasJogadas: 1,
        discoveredCities: { varginha: 'Varginha' },
        processedResultIds: ['result-1'],
      }}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    expect(screen.getByRole('heading', { name: 'Sua coleção.' })).toBeVisible()
    expect(screen.getByText('Lobino')).toBeVisible()
    expect(screen.getAllByText('Fetimon não encontrado')).toHaveLength(2)
    expect(screen.getByText('Varginha')).toBeVisible()
    expect(screen.getAllByText('Cidade não descoberta')).toHaveLength(29)
    expect(screen.getByTestId('collection-fetimon-rail').querySelectorAll('[data-fetimon-card]')).toHaveLength(3)
    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')).toHaveLength(30)
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Jogar para descobrir' })).not.toBeInTheDocument()
  })

  it('offers working back and play actions', () => {
    const onBack = vi.fn()
    const onPlay = vi.fn()
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 0, discoveredCities: {}, processedResultIds: [] }}
      onBack={onBack}
      onPlay={onPlay}
    />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar' })[1]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar para descobrir' }))
    expect(onBack).toHaveBeenCalledOnce()
    expect(onPlay).toHaveBeenCalledOnce()
  })

  it('opens only a discovered city notebook and keeps all 30 stamps rendered', async () => {
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{
        version: 1,
        partidasJogadas: 1,
        discoveredCities: { varginha: 'Varginha' },
        processedResultIds: ['result-1'],
      }}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')).toHaveLength(30)
    expect(screen.queryByTestId('city-notebook')).not.toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: /não descoberta, caderno bloqueado/i })[0]!)
    expect(screen.queryByTestId('city-notebook')).not.toBeInTheDocument()

    const trigger = screen.getByRole('button', { name: 'Abrir caderno de Varginha' })
    fireEvent.click(trigger)

    const notebook = screen.getByTestId('city-notebook')
    const city = content.cities.find((candidate) => candidate.id === 'varginha')!
    expect(notebook).toBeVisible()
    expect(notebook).toHaveTextContent(city.curiosity)
    expect(screen.getByTestId('city-notebook-photo-1')).toBeVisible()
    expect(screen.getByTestId('city-notebook-photo-2')).toBeVisible()
    expect(notebook).not.toHaveTextContent(city.question)
    city.hints.forEach((hint) => expect(notebook).not.toHaveTextContent(hint))
    city.options
      .filter((option) => option !== city.name)
      .forEach((option) => expect(screen.queryByText(option, { exact: true })).not.toBeInTheDocument())

    fireEvent.click(screen.getByTestId('city-notebook-close'))
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('opens an enlarged notebook photograph without collectibles and restores its trigger focus', async () => {
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{
        version: 1,
        partidasJogadas: 1,
        discoveredCities: { varginha: 'Varginha' },
        processedResultIds: ['result-1'],
      }}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    fireEvent.click(screen.getByRole('button', { name: 'Abrir caderno de Varginha' }))
    const expand = screen.getAllByRole('button', { name: 'Ampliar fotografia' })[0]!
    fireEvent.click(expand)

    expect(screen.getByTestId('image-viewer')).toHaveAccessibleName('Varginha, fotografia 1 em tela cheia')
    expect(screen.queryByRole('button', { name: /Fetimon escondido/i })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Fechar imagem em tela cheia' }))
    await waitFor(() => expect(expand).toHaveFocus())
    expect(screen.getByTestId('city-notebook')).toBeVisible()
  })
})
