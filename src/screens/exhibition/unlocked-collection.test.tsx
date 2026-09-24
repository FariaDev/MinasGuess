import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../../content/generated/content-manifest.json'
import { contentManifestSchema } from '../../content/schema'
import { ACHIEVEMENT_CATALOG } from '../../persistence/achievements'
import { SECRET_CATALOG } from '../../persistence/secrets'
import { Collection } from '../Collection'
import { fullyUnlockedCollection } from './unlocked-collection'

const content = contentManifestSchema.parse(manifestJson)

afterEach(cleanup)

describe('fullyUnlockedCollection', () => {
  it('opens every city, Fetimon, secret and achievement', () => {
    const unlocked = fullyUnlockedCollection(content)
    expect(content.cities).toHaveLength(50)
    expect(Object.keys(unlocked.travel.discoveredCities)).toHaveLength(50)
    expect(unlocked.fetimons.foundIds).toEqual(['lobino', 'tourelo', 'capirina'])
    expect(unlocked.achievements.unlockedIds).toEqual(ACHIEVEMENT_CATALOG.map((item) => item.id))
    expect(unlocked.secrets.unlockedIds).toEqual(SECRET_CATALOG.map((item) => item.id))
    expect(unlocked.secrets.rareLineCityIds).toHaveLength(50)
  })
})

describe('unlocked collection album', () => {
  it('renders the official Collection with nothing locked', () => {
    const unlocked = fullyUnlockedCollection(content)
    render(<Collection
      content={content}
      fetimons={unlocked.fetimons}
      travel={unlocked.travel}
      achievements={unlocked.achievements}
      secrets={unlocked.secrets}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    expect(screen.getByTestId('collection-screen')).toHaveAttribute('data-collection-layout', 'album')
    expect(screen.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
    expect(screen.getByTestId('collection-passport-tools')).toHaveTextContent('50/50')
    const stamps = screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')
    expect(stamps).toHaveLength(50)
    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-found="true"]')).toHaveLength(50)
    expect(screen.queryByText('Cidade não descoberta')).not.toBeInTheDocument()
    expect(screen.queryByText('Fetimon não encontrado')).not.toBeInTheDocument()
    expect(screen.getByText('Lobino')).toBeVisible()
    expect(screen.getByText('Tourelo')).toBeVisible()
    expect(screen.getByText('Capirina')).toBeVisible()
    expect(screen.getByText('3/3')).toBeVisible()
    expect(screen.getByText('8/8')).toBeVisible()
    expect(screen.getByText('5/5')).toBeVisible()
    expect(screen.queryByText('Segredo escondido')).not.toBeInTheDocument()
    expect(screen.queryByText('Conquista escondida')).not.toBeInTheDocument()
    expect(screen.queryByTestId('collection-backup-panel')).not.toBeInTheDocument()

    fireEvent.click(screen.getByTestId('stamp-filter-bloqueadas'))
    expect(screen.getByTestId('collection-stamp-empty')).toHaveTextContent('Nada bloqueado: você já conhece todas as cidades.')
  })
})
