import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { Collection } from './Collection'

const content = contentManifestSchema.parse(manifestJson)

afterEach(cleanup)

describe('collection passport search', () => {
  it('searches discovered cities accent-insensitively and never reveals locked names', () => {
    const locked = content.cities.find((city) => city.id !== 'varginha')!
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 1, discoveredCities: { varginha: 'Varginha' }, processedResultIds: [] }}
      achievements={{ version: 1, unlockedIds: [], processedResultIds: [] }}
      secrets={{ version: 1, unlockedIds: [], rareLineCityIds: [], modesCompleted: {}, processedResultIds: [] }}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    const search = screen.getByRole('searchbox', { name: 'Buscar cidade descoberta' })
    fireEvent.change(search, { target: { value: 'vArgÍnha' } })
    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')).toHaveLength(1)
    expect(screen.getByText('Varginha')).toBeVisible()

    fireEvent.change(search, { target: { value: locked.name } })
    expect(screen.getByTestId('collection-stamp-empty')).toHaveTextContent('Nenhuma cidade descoberta corresponde à busca.')
    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')).toHaveLength(0)
    expect(screen.queryByText(locked.name)).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Limpar busca de cidade' }))
    expect(search).toHaveValue('')
  })
})
