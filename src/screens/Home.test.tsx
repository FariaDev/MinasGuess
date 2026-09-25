import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ClueMedia } from '../content/asset-loader'
import { Home, type HomeRoutePreviews } from './Home'

const preview = (index: number): ClueMedia => ({
  assetId: `preview-${index}`,
  alt: `Prévia da pista ${index}`,
  fallback: `/content/images/pocos-de-caldas-${index}/fallback.jpg`,
  width: 960,
  height: 750,
  dominantColor: '#24382f',
  sources: [
    { src: `/content/images/pocos-de-caldas-${index}/480.avif`, type: 'image/avif', width: 480 },
    { src: `/content/images/pocos-de-caldas-${index}/480.webp`, type: 'image/webp', width: 480 },
  ],
})

const routePreviews = {
  aguas: { media: preview(10), featuredCity: 'Caxambu', cityNames: ['Caxambu', 'Poços de Caldas', 'Lambari', 'São Lourenço'] },
  'serras-e-cachoeiras': { media: preview(11), featuredCity: 'Gonçalves', cityNames: ['Gonçalves', 'Itamonte', 'Extrema', 'Passa Quatro'] },
  historia: { media: preview(12), featuredCity: 'Passa Quatro', cityNames: ['Passa Quatro', 'Campanha', 'Cruzília', 'Baependi'] },
  'sabores-e-cafe': { media: preview(13), featuredCity: 'Conceição dos Ouros', cityNames: ['Conceição dos Ouros', 'Três Pontas', 'Machado', 'Carmo de Minas'] },
  furnas: { media: preview(14), featuredCity: 'Capitólio', cityNames: ['Capitólio', 'Guapé', 'Alfenas', 'Passos'] },
} satisfies HomeRoutePreviews

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Home manifesto', () => {
  it('ships the refined photographic gallery on the official Home route', () => {
    render(<Home
      clues={[preview(1), preview(2)]}
      routePreviews={routePreviews}
      onChooseMode={vi.fn()}
      onChooseRoute={vi.fn()}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    expect(screen.getByTestId('home-route-gallery')).toHaveAttribute('id', 'atlas-rotas')
    expect(screen.queryByTestId('home-observation-eye')).toBeNull()
    expect(screen.getByRole('heading', { name: 'Passe os olhos. Pare onde der vontade.' })).toBeVisible()
    expect(screen.queryByTestId('home-thematic-routes')).toBeNull()
    expect(screen.queryByText('Escolha o que quer descobrir.')).toBeNull()
  })

  it('closes the photographic landing with one editorial manifesto', () => {
    render(<Home
      clues={[preview(1), preview(2)]}
      routePreviews={routePreviews}
      onChooseMode={vi.fn()}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const manifesto = screen.getByTestId('home-manifesto')
    expect(manifesto.tagName).toBe('SECTION')
    expect(manifesto).toHaveAttribute('id', 'atlas-manifesto')
    expect(manifesto).toHaveTextContent('Toda cidade deixa pistas.')
    expect(manifesto).toHaveTextContent('Elas estão na arquitetura, no relevo, na vegetação e naquele detalhe que quase passa despercebido.')
    expect(manifesto.querySelectorAll('picture')).toHaveLength(1)
    expect(screen.getByRole('link', { name: 'O jogo' })).toHaveAttribute('href', '#atlas-manifesto')
    expect(screen.getByRole('link', { name: 'Rotas' })).toHaveAttribute('href', '#atlas-rotas')
    expect(screen.queryByRole('link', { name: 'Como jogar' })).toBeNull()
    expect(screen.queryByTestId('home-mechanics-rail')).toBeNull()
    expect(screen.queryByTestId('home-final-cta')).toBeNull()
    expect(screen.queryByTestId('home-modes-rail')).toBeNull()
    expect(screen.queryByText('Como funciona')).toBeNull()
    expect(screen.queryByText('Pronto para jogar?')).toBeNull()
  })

  it('sends Jogar agora and Modos to mode selection, not a match', () => {
    const onChooseMode = vi.fn()
    render(<Home
      clues={[preview(1), preview(2)]}
      routePreviews={routePreviews}
      onChooseMode={onChooseMode}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const play = screen.getAllByRole('button', { name: 'Jogar agora' })
    fireEvent.click(play[0]!)
    fireEvent.click(screen.getByRole('button', { name: 'Modos' }))
    fireEvent.click(play[1]!)
    expect(onChooseMode).toHaveBeenCalledTimes(3)
    expect(screen.queryByRole('button', { name: 'Jogar Clássico' })).toBeNull()
  })

  it('prepares mode selection after the primary photograph is drawable', async () => {
    const onPrepareModes = vi.fn()
    render(<Home
      clues={[preview(1), preview(2)]}
      routePreviews={routePreviews}
      onChooseMode={vi.fn()}
      onPrepareModes={onPrepareModes}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const primaryPhoto = screen.getByAltText('Prévia da pista 1')
    Object.defineProperty(primaryPhoto, 'decode', {
      configurable: true,
      value: vi.fn(async () => undefined),
    })

    expect(onPrepareModes).not.toHaveBeenCalled()
    fireEvent.load(primaryPhoto)

    await waitFor(() => expect(onPrepareModes).toHaveBeenCalledOnce())
  })

  it('turns the refined destination gallery into a playable thematic route entry', () => {
    const onChooseRoute = vi.fn()
    render(<Home
      clues={[preview(1), preview(2)]}
      routePreviews={routePreviews}
      onChooseMode={vi.fn()}
      onChooseRoute={onChooseRoute}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const routes = screen.getByTestId('home-route-gallery')
    expect(routes).toHaveAttribute('id', 'atlas-rotas')
    expect(routes).toHaveTextContent('Passe os olhos. Pare onde der vontade.')
    expect(screen.getByRole('link', { name: /Explorar rotas/ })).toHaveAttribute('href', '#atlas-rotas')
    expect(routes).toHaveTextContent('Águas')
    expect(routes).toHaveTextContent('Serras e cachoeiras')
    expect(routes).toHaveTextContent('História')
    expect(routes).toHaveTextContent('Sabores e café')
    expect(routes).toHaveTextContent('Furnas')
    for (const routeName of ['Águas Caxambu', 'Serras e cachoeiras Gonçalves', 'História Passa Quatro', 'Sabores e café Conceição dos Ouros', 'Furnas Capitólio']) {
      expect(screen.getByRole('button', { name: routeName })).toBeEnabled()
    }
    expect(screen.queryByText('Clássico')).toBeNull()

    expect(screen.getByRole('button', { name: 'Águas Caxambu' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('home-route-gallery-story')).toHaveTextContent('Poços de Caldas')
    expect([...screen.getByTestId('home-route-gallery-aguas').querySelectorAll('source')].map((source) => source.type))
      .toEqual(['image/avif', 'image/webp'])

    fireEvent.click(screen.getByRole('button', { name: 'História Passa Quatro' }))
    expect(screen.getByRole('button', { name: 'História Passa Quatro' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('home-route-gallery-story')).toHaveTextContent('Passa Quatro')

    fireEvent.click(screen.getByRole('button', { name: 'Furnas Capitólio' }))
    expect(screen.getByRole('button', { name: 'Furnas Capitólio' })).toHaveAttribute('aria-pressed', 'true')
    expect(onChooseRoute).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Explorar rota Furnas' }))
    expect(onChooseRoute).toHaveBeenCalledWith('furnas')

    onChooseRoute.mockClear()
    fireEvent.doubleClick(screen.getByTestId('home-route-gallery-historia').querySelector('img')!)
    expect(onChooseRoute).toHaveBeenCalledWith('historia')

    onChooseRoute.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'Explorar esta rota' }))
    expect(onChooseRoute).toHaveBeenCalledWith('furnas')
  })

  it('cycles a photo stack of any supported size by clicking the photograph', () => {
    render(<Home
      clues={[preview(1), preview(2), preview(3)]}
      routePreviews={routePreviews}
      onChooseMode={vi.fn()}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const viewer = screen.getByTestId('atlas-clue-viewer')
    expect(viewer).toHaveTextContent('Pista 1 de 3')
    expect(viewer.querySelectorAll('picture')).toHaveLength(1)
    expect([...viewer.querySelectorAll('source')].map((source) => source.type))
      .toEqual(['image/avif', 'image/webp'])
    const interactionCue = screen.getByTestId('home-photo-interaction-cue')
    expect(interactionCue).toHaveAttribute('aria-hidden', 'true')
    expect(interactionCue.textContent).toBe('')
    expect(screen.queryByLabelText('Alternar fotografia da pista')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 2 de 3' }))
    expect(screen.queryByTestId('home-photo-interaction-cue')).toBeNull()
    expect(viewer).toHaveTextContent('Pista 2 de 3')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 3 de 3' }))
    expect(viewer).toHaveTextContent('Pista 3 de 3')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 1 de 3' }))
    expect(viewer).toHaveTextContent('Pista 1 de 3')
  })

  it('cycles automatically, pauses during inspection, and restarts the interval after manual input', () => {
    vi.useFakeTimers()
    render(<Home
      clues={[preview(1), preview(2), preview(3)]}
      routePreviews={routePreviews}
      onChooseMode={vi.fn()}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const viewer = screen.getByTestId('atlas-clue-viewer')
    const activeCard = () => viewer.querySelector('figure[data-active="true"]')
    expect(viewer).toHaveAttribute('data-auto-rotation-delay', '4000')
    expect(screen.getByTestId('home-photo-interaction-cue')).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(4_000))
    expect(activeCard()).toHaveTextContent('Pista 2 de 3')

    fireEvent.mouseEnter(viewer)
    act(() => vi.advanceTimersByTime(4_500))
    expect(activeCard()).toHaveTextContent('Pista 2 de 3')
    expect(viewer).toHaveAttribute('data-auto-rotation', 'paused')

    fireEvent.mouseLeave(viewer)
    act(() => vi.advanceTimersByTime(3_500))
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 3 de 3' }))
    act(() => vi.advanceTimersByTime(3_999))
    expect(activeCard()).toHaveTextContent('Pista 3 de 3')
    act(() => vi.advanceTimersByTime(1))
    expect(activeCard()).toHaveTextContent('Pista 1 de 3')
  })

  it('keeps autoplay paused while keyboard focus remains after the pointer leaves', () => {
    vi.useFakeTimers()
    render(<Home
      clues={[preview(1), preview(2)]}
      routePreviews={routePreviews}
      onChooseMode={vi.fn()}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const viewer = screen.getByTestId('atlas-clue-viewer')
    const photo = screen.getByRole('button', { name: 'Mostrar próxima pista 2 de 2' })
    fireEvent.focus(photo)
    fireEvent.mouseEnter(viewer)
    fireEvent.mouseLeave(viewer)

    expect(viewer).toHaveAttribute('data-auto-rotation', 'paused')
    act(() => vi.advanceTimersByTime(4_500))
    expect(viewer.querySelector('figure[data-active="true"]')).toHaveTextContent('Pista 1 de 2')

    fireEvent.blur(photo, { relatedTarget: document.body })
    expect(viewer).toHaveAttribute('data-auto-rotation', 'running')
  })

  it('keeps manual photo changes while disabling autoplay for reduced motion', () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: true })))
    vi.useFakeTimers()
    render(<Home
      clues={[preview(1), preview(2)]}
      routePreviews={routePreviews}
      onChooseMode={vi.fn()}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const viewer = screen.getByTestId('atlas-clue-viewer')
    const activeCard = () => viewer.querySelector('figure[data-active="true"]')
    expect(viewer).toHaveAttribute('data-auto-rotation', 'disabled')
    expect(screen.queryByTestId('home-photo-interaction-cue')).toBeNull()
    act(() => vi.advanceTimersByTime(4_500))
    expect(activeCard()).toHaveTextContent('Pista 1 de 2')

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 2 de 2' }))
    expect(activeCard()).toHaveTextContent('Pista 2 de 2')
  })

  it('shows the photo cue once on every visit and dismisses it after manual interaction', () => {
    vi.useFakeTimers()
    const props = {
      clues: [preview(1), preview(2)],
      routePreviews,
      onChooseMode: vi.fn(),
      onCollection: vi.fn(),
      onCredits: vi.fn(),
    }
    const firstVisit = render(<Home {...props} />)

    act(() => vi.advanceTimersByTime(2_700))
    expect(screen.queryByTestId('home-photo-interaction-cue')).toBeNull()

    firstVisit.unmount()
    const secondVisit = render(<Home {...props} />)
    expect(screen.getByTestId('home-photo-interaction-cue')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 2 de 2' }))
    expect(screen.queryByTestId('home-photo-interaction-cue')).toBeNull()

    secondVisit.unmount()
    render(<Home {...props} />)
    expect(screen.getByTestId('home-photo-interaction-cue')).toBeInTheDocument()
  })
})

describe('Home story and navigation', () => {
  const homeProps = {
    clues: [preview(1), preview(2)],
    routePreviews,
    onChooseMode: vi.fn(),
    onCollection: vi.fn(),
    onCredits: vi.fn(),
  }

  it('invites the story screen without duplicating the long copy', () => {
    const onStory = vi.fn()
    render(<Home {...homeProps} onStory={onStory} />)

    const story = screen.getByTestId('home-story')
    expect(story).toHaveAttribute('id', 'atlas-historia')
    expect(story).toHaveTextContent('Nossa história')
    expect(story).toHaveTextContent('Maria Clara')
    expect(story).toHaveTextContent('FETIN')
    expect(story).toHaveTextContent('Construct 3')
    // The long text lives on its own screen: the landing only invites to it.
    expect(story).not.toHaveTextContent('campanha de projetos turísticos')
    expect(story.querySelectorAll('li')).toHaveLength(0)
    // No automatic offline claim survives on the landing.
    expect(story.textContent).not.toMatch(/offline/i)
    // Still no dates, prizes or partners invented on the invitation.
    expect(story.textContent).not.toMatch(/\b(?:19|20)\d{2}\b/)
    expect(story.textContent).not.toMatch(/premia|vencedor|ganhou|parceria com/i)
    // The story sits before the manifesto, still inside the same landing.
    expect(story.nextElementSibling).toBe(screen.getByTestId('home-manifesto'))

    fireEvent.click(screen.getByTestId('home-story-invite'))
    expect(onStory).toHaveBeenCalledOnce()
  })

  it('opens the story screen from the navigation', () => {
    const onStory = vi.fn()
    render(<Home {...homeProps} onStory={onStory} />)

    fireEvent.click(screen.getByTestId('home-story-nav'))
    expect(onStory).toHaveBeenCalledOnce()
  })

  it('opens the published visit guide from the navigation', () => {
    const onCityGuide = vi.fn()
    render(<Home {...homeProps} onCityGuide={onCityGuide} />)

    fireEvent.click(screen.getByTestId('home-city-guide-nav'))
    expect(onCityGuide).toHaveBeenCalledOnce()
  })

  it('keeps every area reachable through the mobile disclosure', async () => {
    render(<Home {...homeProps} />)

    const toggle = screen.getByTestId('home-nav-toggle')
    const nav = screen.getByTestId('home-primary-nav')
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(toggle).toHaveAttribute('aria-controls', 'atlas-nav')
    expect(nav).toHaveAttribute('data-open', 'false')
    expect(screen.getByTestId('home-story-nav')).toBeVisible()
    expect(screen.getByTestId('home-city-guide-nav')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Modos' })).toBeVisible()

    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    expect(nav).toHaveAttribute('data-open', 'true')

    fireEvent.click(screen.getByRole('link', { name: 'Rotas' }))
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(nav).toHaveAttribute('data-open', 'false')
  })

  it('closes the mobile disclosure with Escape and with a touch outside', async () => {
    render(<Home {...homeProps} />)

    const toggle = screen.getByTestId('home-nav-toggle')
    const nav = screen.getByTestId('home-primary-nav')

    fireEvent.click(toggle)
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(nav).toHaveAttribute('data-open', 'false')
    await waitFor(() => expect(toggle).toHaveFocus())

    fireEvent.click(toggle)
    fireEvent.pointerDown(screen.getByTestId('home-manifesto'))
    expect(nav).toHaveAttribute('data-open', 'false')

    fireEvent.click(toggle)
    fireEvent.pointerDown(screen.getByTestId('home-nav-toggle'))
    expect(nav).toHaveAttribute('data-open', 'true')
  })
})
