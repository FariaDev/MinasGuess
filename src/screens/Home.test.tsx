import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ClueMedia } from '../content/asset-loader'
import { Home } from './Home'

const preview = (index: number): ClueMedia => ({
  assetId: `preview-${index}`,
  alt: `Prévia da pista ${index}`,
  fallback: `/content/images/pocos-de-caldas-${index}/fallback.jpg`,
  width: 960,
  height: 750,
  sources: [],
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('Home manifesto', () => {
  it('closes the photographic landing with one editorial manifesto', () => {
    render(<Home
      clues={[preview(1), preview(2)]}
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

  it('cycles a photo stack of any supported size by clicking the photograph', () => {
    render(<Home
      clues={[preview(1), preview(2), preview(3)]}
      onChooseMode={vi.fn()}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const viewer = screen.getByTestId('atlas-clue-viewer')
    expect(viewer).toHaveTextContent('Pista 1 de 3')
    expect(viewer.querySelectorAll('picture')).toHaveLength(1)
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
