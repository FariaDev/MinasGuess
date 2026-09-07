import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import type { AchievementProgress } from '../persistence/achievements'
import type { SecretsProgress } from '../persistence/secrets'
import type { ReplayProfile } from '../persistence/replay-profile'
import { Collection } from './Collection'

const content = contentManifestSchema.parse(manifestJson)
const emptyAchievements: AchievementProgress = { version: 1, unlockedIds: [], processedResultIds: [] }
const emptySecrets: SecretsProgress = {
  version: 1,
  unlockedIds: [],
  rareLineCityIds: [],
  modesCompleted: {},
  processedResultIds: [],
}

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
      achievements={{ version: 1, unlockedIds: ['first-trip'], processedResultIds: ['result-1'] }}
      secrets={{
        version: 1,
        unlockedIds: ['rare-first'],
        rareLineCityIds: ['varginha'],
        modesCompleted: {},
        processedResultIds: [],
      }}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    expect(screen.getByRole('heading', { name: 'Cidades descobertas' })).toBeVisible()
    expect(screen.getByTestId('collection-screen')).toHaveAttribute('data-collection-layout', 'album')
    expect(screen.getByTestId('stamp-photo-varginha')).toBeVisible()
    expect(screen.queryByText(/Os Fetimons podem surgir/)).not.toBeInTheDocument()
    expect(screen.getByText('Lobino')).toBeVisible()
    expect(screen.getAllByText('Fetimon não encontrado')).toHaveLength(2)
    expect(screen.getByTestId('fetimon-placeholder-tourelo')).toBeVisible()
    expect(screen.getByTestId('fetimon-placeholder-capirina')).toBeVisible()
    expect(screen.queryByTestId('fetimon-placeholder-lobino')).not.toBeInTheDocument()
    const lockedArt = screen.getByTestId('collection-fetimon-rail').querySelector('[data-fetimon-card="tourelo"] img')
    expect(lockedArt).toBeNull()
    const foundArt = screen.getByTestId('collection-fetimon-rail').querySelector('[data-fetimon-card="lobino"] img')
    expect(foundArt).toHaveAttribute('src', expect.stringContaining('lobino'))
    const varginhaCard = screen.getByTestId('collection-passport-rail').querySelector('[data-city-card="varginha"]')
    expect(varginhaCard).toHaveAttribute('data-found', 'true')
    expect(varginhaCard).toHaveTextContent('Varginha')
    expect(varginhaCard).toHaveTextContent('Abrir caderno')
    expect(screen.getByText('Varginha')).toBeVisible()
    expect(screen.getAllByText('Cidade não descoberta')).toHaveLength(49)
    expect(screen.getByTestId('collection-fetimon-rail').querySelectorAll('[data-fetimon-card]')).toHaveLength(3)
    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')).toHaveLength(50)
    expect(screen.getByText('Primeira viagem')).toBeVisible()
    expect(screen.getAllByText('Conquista escondida')).toHaveLength(4)
    expect(screen.getByText('Primeira fala da estrada')).toBeVisible()
    expect(screen.getAllByText('Segredo escondido')).toHaveLength(7)
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Jogar para descobrir' })).not.toBeInTheDocument()
  })

  it('shows the city name as the primary label on discovered passport stamps', () => {
    const longNameCity = content.cities.find((city) => city.id === 'santa-rita-do-sapucai')
      ?? content.cities.find((city) => city.name.includes(' '))
      ?? content.cities[0]!
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{
        version: 1,
        partidasJogadas: 2,
        discoveredCities: {
          [longNameCity.id]: longNameCity.name,
          varginha: 'Varginha',
        },
        processedResultIds: ['result-1', 'result-2'],
      }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    const discovered = screen.getByTestId('collection-passport-rail').querySelector(`[data-city-card="${longNameCity.id}"]`)
    expect(discovered).toHaveAttribute('data-found', 'true')
    expect(discovered?.querySelector('strong')).toHaveTextContent(longNameCity.name)
    expect(screen.getByRole('button', { name: `Abrir caderno de ${longNameCity.name}` })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Abrir caderno de Varginha' })).toBeVisible()
    expect(screen.getAllByText('Abrir caderno')).toHaveLength(2)

    const varginhaButton = screen.getByRole('button', { name: 'Abrir caderno de Varginha' })
    expect(varginhaButton).toBeVisible()
    expect(varginhaButton.querySelector('strong')).toHaveTextContent('Varginha')
    expect(varginhaButton.querySelector('small')).toHaveTextContent('Abrir caderno')

    const varginhaSeal = varginhaButton.querySelector('[data-seal-label]')
    expect(varginhaSeal).toHaveAttribute('data-seal-label', 'VA')
    expect(varginhaSeal).toHaveTextContent('VA')

    const lockedSeal = screen.getAllByRole('button', { name: /não descoberta, caderno bloqueado/i })[0]
      ?.querySelector('[data-seal-label]')
    expect(lockedSeal).toHaveTextContent('MG')
    expect(lockedSeal).toHaveAttribute('data-seal-label', 'MG')
  })

  it('keeps planned and previously visited cities together in Minha rota without unlocking a stamp', () => {
    const planned = content.cities[0]!
    const visited = content.cities[1]!
    const onTravelIntentChange = vi.fn()
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 1, discoveredCities: {}, processedResultIds: [] }}
      travelIntent={{
        version: 1,
        intents: { [planned.id]: 'want-to-visit', [visited.id]: 'visited' },
      }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      onBack={vi.fn()}
      onPlay={vi.fn()}
      onTravelIntentChange={onTravelIntentChange}
    />)

    const route = screen.getByTestId('collection-my-route-list')
    expect(route.querySelectorAll('[data-route-city]')).toHaveLength(2)
    expect(route.querySelector(`[data-route-city="${planned.id}"]`)).toHaveTextContent('Quero conhecer')
    expect(route.querySelector(`[data-route-city="${visited.id}"]`)).toHaveTextContent('Já conheço')

    fireEvent.click(screen.getByRole('button', { name: `Abrir planejamento de ${planned.name}, Quero conhecer` }))
    expect(screen.getByTestId('city-notebook-stamp-locked')).toBeVisible()
    expect(screen.queryByTestId('city-notebook-share')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: `Já conheço: ${planned.name}` }))
    expect(onTravelIntentChange).toHaveBeenCalledWith(planned.id, 'visited')
  })

  it('offers working back and play actions', () => {
    const onBack = vi.fn()
    const onPlay = vi.fn()
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 0, discoveredCities: {}, processedResultIds: [] }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      onBack={onBack}
      onPlay={onPlay}
    />)

    const emptyCta = screen.getByTestId('collection-empty-cta')
    const passport = screen.getByTestId('collection-passport-rail')
    expect(emptyCta.compareDocumentPosition(passport) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar' })[1]!)
    fireEvent.click(screen.getByRole('button', { name: 'Jogar para descobrir' }))
    expect(onBack).toHaveBeenCalledOnce()
    expect(onPlay).toHaveBeenCalledOnce()
  })

  it('opens only a discovered city notebook and keeps all 50 stamps rendered', async () => {
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{
        version: 1,
        partidasJogadas: 1,
        discoveredCities: { varginha: 'Varginha' },
        processedResultIds: ['result-1'],
      }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')).toHaveLength(50)
    expect(screen.queryByTestId('city-notebook')).not.toBeInTheDocument()
    fireEvent.click(screen.getAllByRole('button', { name: /não descoberta, caderno bloqueado/i })[0]!)
    expect(screen.queryByTestId('city-notebook')).not.toBeInTheDocument()

    const trigger = screen.getByRole('button', { name: 'Abrir caderno de Varginha' })
    fireEvent.click(trigger)

    const notebook = screen.getByTestId('city-notebook')
    const city = content.cities.find((candidate) => candidate.id === 'varginha')!
    expect(notebook).toBeVisible()
    expect(notebook).toHaveTextContent('Caderno da cidade')
    expect(notebook).toHaveTextContent(city.curiosity)
    expect(screen.getByTestId('city-notebook-photo-1')).toBeVisible()
    expect(screen.getByTestId('city-notebook-photo-2')).toBeVisible()
    expect(screen.queryByRole('heading', { name: /^File:/i })).not.toBeInTheDocument()
    expect(notebook.textContent ?? '').not.toMatch(/File:/i)
    expect(screen.getByRole('link', { name: 'Contexto da cidade' })).toBeVisible()
    expect(notebook).not.toHaveTextContent(city.question)
    city.hints.forEach((hint) => expect(notebook).not.toHaveTextContent(hint))
    expect(screen.queryByLabelText('Alternativas de cidade')).not.toBeInTheDocument()

    fireEvent.click(screen.getByTestId('city-notebook-close'))
    await waitFor(() => expect(trigger).toHaveFocus())
  })

  it('shows editorial landmarks as captions and keeps raw source titles inside Sources', () => {
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{
        version: 1,
        partidasJogadas: 1,
        discoveredCities: { 'sao-sebastiao-do-rio-verde': 'São Sebastião do Rio Verde' },
        processedResultIds: ['result-1'],
      }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    fireEvent.click(screen.getByRole('button', { name: 'Abrir caderno de São Sebastião do Rio Verde' }))
    const notebook = screen.getByTestId('city-notebook')
    expect(notebook).toHaveTextContent('Ponte metálica')
    expect(notebook).not.toHaveTextContent('A ponte caiu^^^ deixe o carro e vá apé')

    fireEvent.click(screen.getByRole('button', { name: 'Fontes' }))
    expect(notebook).toHaveTextContent('Título original da fonte')
    expect(notebook).toHaveTextContent('File:A ponte caiu^^^ deixe o carro e vá apé - panoramio.jpg')
    const sourceLinks = screen.getAllByRole('link', { name: /^Abrir fonte de São Sebastião do Rio Verde:/ })
    expect(sourceLinks).toHaveLength(2)
    expect(sourceLinks[0]).not.toHaveAccessibleName(sourceLinks[1]!.getAttribute('aria-label')!)
  })

  it('shares only the opened discovered city from the notebook', async () => {
    const share = vi.fn(async (data: ShareData) => { void data })
    const shareDescriptor = Object.getOwnPropertyDescriptor(navigator, 'share')
    Object.defineProperty(navigator, 'share', { configurable: true, value: share })

    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{
        version: 1,
        partidasJogadas: 1,
        discoveredCities: { varginha: 'Varginha' },
        processedResultIds: ['result-1'],
      }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    try {
      fireEvent.click(screen.getByRole('button', { name: 'Abrir caderno de Varginha' }))
      fireEvent.click(screen.getByTestId('city-notebook-share'))

      await waitFor(() => expect(share).toHaveBeenCalledOnce())
      const payload = JSON.stringify(share.mock.calls[0]![0])
      expect(payload).toContain('Varginha')
      expect(payload).toContain('Carimbo conquistado')
      expect(payload.toLocaleLowerCase()).not.toContain('itajubá')
      expect(screen.getByTestId('city-notebook-share-status')).toHaveTextContent('Carimbo compartilhado.')
    } finally {
      if (shareDescriptor) Object.defineProperty(navigator, 'share', shareDescriptor)
      else delete (navigator as { share?: unknown }).share
    }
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
      achievements={emptyAchievements}
      secrets={emptySecrets}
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

  it('filters passport stamps by discovery state', () => {
    const shared = {
      achievements: emptyAchievements,
      secrets: emptySecrets,
      onBack: vi.fn(),
      onPlay: vi.fn(),
    }
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{
        version: 1,
        partidasJogadas: 1,
        discoveredCities: { varginha: 'Varginha' },
        processedResultIds: ['result-1'],
      }}
      {...shared}
    />)

    const rail = () => screen.getByTestId('collection-passport-rail')
    expect(rail().querySelectorAll('[data-city-card]')).toHaveLength(50)

    fireEvent.click(screen.getByTestId('stamp-filter-descobertas'))
    expect(rail().querySelectorAll('[data-city-card]')).toHaveLength(1)
    expect(rail().querySelector('[data-city-card="varginha"]')).not.toBeNull()
    expect(screen.queryByTestId('stamp-filter-bloqueadas')).toBeVisible()

    fireEvent.click(screen.getByTestId('stamp-filter-bloqueadas'))
    expect(rail().querySelectorAll('[data-city-card]')).toHaveLength(49)
    expect(rail().querySelector('[data-city-card="varginha"]')).toBeNull()

    fireEvent.click(screen.getByTestId('stamp-filter-todas'))
    expect(rail().querySelectorAll('[data-city-card]')).toHaveLength(50)
  })

  it('shows up to three discovered cities with mistakes between stamps and Fetimons', () => {
    const reviewProfile: ReplayProfile = {
      version: 2,
      matchesPlayed: 8,
      cities: {
        varginha: {
          seen: 5,
          correct: 1,
          missed: 4,
          lastMatch: 2,
          imageViewCounts: [4, 1],
          lastInitialImageIndex: 0,
        },
      },
      processedResultIds: [],
    }
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 8, discoveredCities: { varginha: 'Varginha' }, processedResultIds: [] }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      replayProfile={reviewProfile}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    const review = screen.getByTestId('collection-review-cities')
    expect(review).toBeVisible()
    expect(review).toHaveTextContent('Cidades para revisar')
    expect(review).toHaveTextContent('4 erros em 5 passagens')
    expect(review).toHaveTextContent('Varginha')
    const fetimons = screen.getByRole('heading', { name: 'Fetimons encontrados' }).closest('section')!
    expect(review.compareDocumentPosition(fetimons) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()

    fireEvent.click(within(review).getByRole('button', { name: 'Abrir caderno de Varginha' }))
    expect(screen.getByTestId('city-notebook')).toBeVisible()
  })

  it('does not reveal a review rail for blocked or error-free cities', () => {
    const reviewProfile: ReplayProfile = {
      version: 2,
      matchesPlayed: 8,
      cities: {
        varginha: { seen: 5, correct: 5, missed: 0, lastMatch: 2, imageViewCounts: [5], lastInitialImageIndex: 0 },
      },
      processedResultIds: [],
    }
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 8, discoveredCities: {}, processedResultIds: [] }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      replayProfile={reviewProfile}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    expect(screen.queryByTestId('collection-review-cities')).not.toBeInTheDocument()
  })

  it('limits the review rail to the three highest-priority discovered cities', () => {
    const candidates = content.cities.slice(0, 4)
    const reviewProfile: ReplayProfile = {
      version: 2,
      matchesPlayed: 12,
      cities: Object.fromEntries(candidates.map((city, index) => [city.id, {
        seen: 10,
        correct: 10 - [1, 5, 8, 4][index]!,
        missed: [1, 5, 8, 4][index]!,
        lastMatch: 8,
        imageViewCounts: [10],
        lastInitialImageIndex: 0,
      }])),
      processedResultIds: [],
    }
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{
        version: 1,
        partidasJogadas: 12,
        discoveredCities: Object.fromEntries(candidates.map((city) => [city.id, city.name])),
        processedResultIds: [],
      }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      replayProfile={reviewProfile}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    const review = screen.getByTestId('collection-review-cities')
    expect(review.querySelectorAll('[data-review-city]')).toHaveLength(3)
    expect([...review.querySelectorAll<HTMLElement>('[data-review-city]')].map((card) => card.dataset.reviewCity)).toEqual([
      candidates[2]!.id,
      candidates[1]!.id,
      candidates[3]!.id,
    ])
  })

  it('shows an explanatory message when a filter has no stamps', () => {
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 0, discoveredCities: {}, processedResultIds: [] }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    fireEvent.click(screen.getByTestId('stamp-filter-descobertas'))
    expect(screen.getByTestId('collection-stamp-empty')).toHaveTextContent('Nenhum carimbo conquistado ainda')
    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')).toHaveLength(0)
  })

  it('does not show a false empty message when every city is still blocked', () => {
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 0, discoveredCities: {}, processedResultIds: [] }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    fireEvent.click(screen.getByTestId('stamp-filter-bloqueadas'))

    expect(screen.queryByTestId('collection-stamp-empty')).not.toBeInTheDocument()
    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')).toHaveLength(content.cities.length)
  })

  it('explains when every city has already been discovered', () => {
    const discoveredCities = Object.fromEntries(content.cities.map((city) => [city.id, city.name]))
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 1, discoveredCities, processedResultIds: ['complete-atlas'] }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    fireEvent.click(screen.getByTestId('stamp-filter-bloqueadas'))

    expect(screen.getByTestId('collection-stamp-empty')).toHaveTextContent('Nada bloqueado: você já conhece todas as cidades.')
    expect(screen.getByTestId('collection-passport-rail').querySelectorAll('[data-city-card]')).toHaveLength(0)
  })

  it('exports and restores progress when a backup port is provided', async () => {
    const onExport = vi.fn(() => true)
    let restored = 0
    const onRestoreFile = vi.fn(async (file: File) => {
      void file
      restored += 1
      return { ok: true, restoredKeys: 6, error: null }
    })
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: ['lobino'] }}
      travel={{ version: 1, partidasJogadas: 3, discoveredCities: { varginha: 'Varginha' }, processedResultIds: ['r'] }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      backup={{ onExport, onRestoreFile }}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    const backupPanel = screen.getByTestId('collection-backup-panel')
    expect(screen.queryByRole('heading', { name: 'Seus dados' })).toBeVisible()
    expect(backupPanel).not.toHaveAttribute('open')
    expect(screen.getByTestId('collection-backup-export')).not.toBeVisible()

    fireEvent.click(screen.getByTestId('collection-backup-toggle'))
    expect(backupPanel).toHaveAttribute('open')
    expect(screen.getByTestId('collection-backup-export')).toBeVisible()
    fireEvent.click(screen.getByTestId('collection-backup-export'))
    expect(onExport).toHaveBeenCalledOnce()

    const file = validBackupFile()
    fireEvent.change(screen.getByTestId('collection-backup-restore').parentElement!.querySelector('input[type="file"]')!, { target: { files: [file] } })
    expect(await screen.findByTestId('collection-backup-confirm')).toBeVisible()

    fireEvent.click(await screen.findByTestId('collection-backup-confirm'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Cópia aplicada · 6 entradas de progresso restauradas.'))
    expect(onRestoreFile).toHaveBeenCalledWith(file)
    expect(restored).toBe(1)
    expect(screen.queryByText(/O progresso atual deste navegador será substituído/)).not.toBeInTheDocument()
  })

  it('marks the collapsed data summary when a backup is recommended', () => {
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 8, discoveredCities: {}, processedResultIds: [] }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      backup={{ onExport: vi.fn(() => true), onRestoreFile: vi.fn(async () => ({ ok: true, restoredKeys: 0, error: null })), reminderDue: true }}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    const panel = screen.getByTestId('collection-backup-panel')
    expect(panel).not.toHaveAttribute('open')
    expect(screen.getByTestId('collection-backup-reminder')).toHaveTextContent('Cópia recomendada')
    expect(screen.getByTestId('collection-backup-toggle')).toHaveTextContent('Cópia recomendada')
  })

  it('surfaces restore errors without losing the current data section', async () => {
    const onRestoreFile = vi.fn(async (file: File) => {
      void file
      return { ok: false, restoredKeys: 0, error: 'Este arquivo não foi gerado pelo MinasGuess.' }
    })
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 0, discoveredCities: {}, processedResultIds: [] }}
      achievements={emptyAchievements}
      secrets={emptySecrets}
      backup={{ onExport: vi.fn(() => true), onRestoreFile }}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    fireEvent.click(screen.getByTestId('collection-backup-toggle'))
    const file = validBackupFile()
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } })
    fireEvent.click(await screen.findByTestId('collection-backup-confirm'))

    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Este arquivo não foi gerado pelo MinasGuess.'))
    expect(screen.getByRole('heading', { name: 'Seus dados' })).toBeVisible()
  })
})

function validBackupFile(): File {
  const text = JSON.stringify({
    app: 'minasguess', format: 1, exportedAt: '2026-09-06T12:00:00.000Z',
    data: { minasguess_travel_progress_v1: { version: 1, partidasJogadas: 2, discoveredCities: { varginha: 'Varginha' }, processedResultIds: [] } },
  })
  const file = new File([text], 'copia.json', { type: 'application/json' })
  Object.defineProperty(file, 'text', { value: async () => text })
  return file
}
