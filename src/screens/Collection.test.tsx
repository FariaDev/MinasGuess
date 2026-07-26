import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { Collection } from './Collection'

const content = contentManifestSchema.parse(manifestJson)

afterEach(cleanup)

describe('collection screen', () => {
  it('shows found Fetimons and cities without revealing locked names', () => {
    render(<Collection
      cities={content.cities}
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
    expect(screen.getAllByText('Cidade não descoberta')).toHaveLength(17)
    expect(screen.queryByRole('button', { name: 'Jogar para descobrir' })).not.toBeInTheDocument()
  })

  it('offers working back and play actions', () => {
    const onBack = vi.fn()
    const onPlay = vi.fn()
    render(<Collection
      cities={content.cities}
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
})
