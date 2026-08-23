import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../../content/generated/content-manifest.json'
import { contentManifestSchema } from '../../content/schema'
import { CollectionPrototype } from './CollectionPrototype'
import type { CollectionPrototypeRoute } from './collection-prototype-model'

const content = contentManifestSchema.parse(manifestJson)
const empty = {
  fetimons: { version: 1 as const, foundIds: [] as const },
  travel: { version: 1 as const, partidasJogadas: 0, discoveredCities: {}, processedResultIds: [] as const },
  achievements: { version: 1 as const, unlockedIds: [] as const, processedResultIds: [] as const },
  secrets: {
    version: 1 as const,
    unlockedIds: [] as const,
    rareLineCityIds: [] as const,
    modesCompleted: {},
    processedResultIds: [] as const,
  },
}

afterEach(cleanup)

describe('Collection prototype', () => {
  it.each([
    ['album', 'Álbum'],
    ['destaque', 'Destaque'],
    ['ritmos', 'Dois ritmos'],
  ] as const)('renders the %s direction with fifty equal stamp slots', (variant, label) => {
    renderPrototype({ variant, state: 'em-rota' })

    expect(screen.getByTestId('collection-prototype')).toHaveAttribute('data-prototype-variant', variant)
    expect(screen.getByTestId('prototype-compare')).toHaveTextContent(label)
    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')).toHaveLength(50)
    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-found="true"]')).toHaveLength(15)
    expect(screen.getAllByText('Cidade não descoberta')).toHaveLength(35)
    expect(screen.queryByRole('img', { name: content.cities[20]!.name })).not.toBeInTheDocument()
  })

  it('puts catalog photos only on discovered album stamps', () => {
    renderPrototype({ variant: 'album', state: 'em-rota' })

    expect(screen.getByRole('heading', { level: 1, name: 'Cidades descobertas' })).toBeVisible()
    expect(screen.queryByTestId('collection-prototype-counters')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /de 50 carimbos/ })).not.toBeInTheDocument()
    expect(screen.getByTestId('collection-secret-rail').querySelectorAll('li')).toHaveLength(8)
    expect(screen.getByTestId('collection-achievement-rail').querySelectorAll('li')).toHaveLength(5)
    expect(screen.getByText('Primeira fala da estrada')).toBeVisible()
    expect(screen.getByText('Primeira viagem')).toBeVisible()
    expect(screen.getByTestId('collection-secret-rail').querySelector('[data-found="true"]')).toHaveTextContent('OK')
    expect(screen.getByTestId('collection-secret-rail').querySelector('[data-found="false"]')).toHaveTextContent('??')
    expect(screen.getByTestId('collection-achievement-rail').querySelector('[data-found="false"]')).toHaveTextContent('MG')

    const first = content.cities[0]!
    expect(screen.getByTestId(`stamp-photo-${first.id}`)).toBeVisible()
    expect(screen.queryByTestId(`stamp-photo-${content.cities[20]!.id}`)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: `Abrir caderno de ${first.name}` }))
    expect(screen.getByTestId('city-notebook')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: `Cidade 21 não descoberta, caderno bloqueado` }))
    expect(screen.getByTestId('city-notebook')).toBeVisible()
    expect(screen.getByTestId('city-notebook')).toHaveTextContent(first.name)
  })

  it('keeps locked stamps nameless in the empty preview', () => {
    renderPrototype({ variant: 'album', state: 'vazio' })

    expect(screen.getAllByText('Cidade não descoberta')).toHaveLength(50)
    expect(screen.queryByTestId(`stamp-photo-${content.cities[0]!.id}`)).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Jogar para descobrir' })).toBeVisible()
    expect(screen.queryByTestId('collection-backup-export')).not.toBeInTheDocument()
  })

  it('uses compact lists for secrets and achievements in Dois ritmos', () => {
    renderPrototype({ variant: 'ritmos', state: 'em-rota' })

    expect(screen.getByTestId('collection-secret-rail').querySelectorAll('li')).toHaveLength(8)
    expect(screen.getByTestId('collection-achievement-rail').querySelectorAll('li')).toHaveLength(5)
    expect(screen.queryByTestId(`stamp-photo-${content.cities[0]!.id}`)).not.toBeInTheDocument()
    expect(screen.getByText('Primeira fala da estrada')).toBeVisible()
    expect(screen.getAllByText('Segredo escondido')).toHaveLength(7)
  })

  it('features the latest discovered city without renaming locked stamps', () => {
    renderPrototype({ variant: 'destaque', state: 'em-rota' })

    const featured = content.cities[14]!
    expect(screen.getByTestId('collection-prototype-feature')).toHaveTextContent(featured.name)
    expect(screen.getByRole('heading', { level: 1, name: featured.name })).toBeVisible()
    expect(screen.getAllByText('Cidade não descoberta')).toHaveLength(35)
  })

  it('keeps compare links shareable', () => {
    renderPrototype({ variant: 'destaque', state: 'avancado' })

    expect(screen.getByRole('link', { name: 'Álbum' })).toHaveAttribute(
      'href',
      '?screen=collection&prototype=page&variant=album&state=avancado',
    )
    expect(screen.getByRole('link', { name: 'Dois ritmos' })).toHaveAttribute(
      'href',
      '?screen=collection&prototype=page&variant=ritmos&state=avancado',
    )
  })
})

function renderPrototype(prototype: CollectionPrototypeRoute) {
  return render(<CollectionPrototype
    prototype={prototype}
    content={content}
    fetimons={empty.fetimons}
    travel={empty.travel}
    achievements={empty.achievements}
    secrets={empty.secrets}
    onBack={vi.fn()}
    onPlay={vi.fn()}
  />)
}
