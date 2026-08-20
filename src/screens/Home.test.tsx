import { cleanup, fireEvent, render, screen } from '@testing-library/react'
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
  window.history.replaceState(null, '', '/?screen=home')
})

describe('Home mechanics', () => {
  it('keeps the four-step loop complete and outside a mode-style grid', () => {
    render(<Home
      clues={[preview(1), preview(2)]}
      onChooseMode={vi.fn()}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const rail = screen.getByTestId('home-mechanics-rail')
    expect(rail.tagName).toBe('OL')
    expect(rail.querySelectorAll('li')).toHaveLength(4)
    expect(rail).toHaveTextContent('Observe')
    expect(rail).toHaveTextContent('Compare')
    expect(rail).toHaveTextContent('Escolha')
    expect(rail).toHaveTextContent('Descubra')
    expect(rail).not.toHaveTextContent('Igreja')
    expect(rail).not.toHaveTextContent('Cafezal')
    expect(rail).not.toHaveTextContent('UMA FOTOGRAFIA ABRE A RODADA')
    expect(screen.queryByTestId('home-modes-rail')).toBeNull()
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
    expect(play).toHaveLength(2)
    expect(onChooseMode).toHaveBeenCalledTimes(3)
    expect(screen.queryByText('Pronto?')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Jogar Clássico' })).toBeNull()
  })

  it('switches the three shareable motion prototypes without changing routes', () => {
    render(<Home
      clues={[preview(1), preview(2)]}
      onChooseMode={vi.fn()}
      onCollection={vi.fn()}
      onCredits={vi.fn()}
    />)

    const prototype = screen.getByTestId('home-motion-prototype')
    expect(prototype).toHaveAttribute('data-home-motion-variant', 'film')
    expect(screen.getByTestId('home-final-cta')).toHaveAttribute('data-revealed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Ver próxima variante' }))
    expect(prototype).toHaveAttribute('data-home-motion-variant', 'darkroom')
    expect(window.location.search).toBe('?screen=home&variant=darkroom')

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(prototype).toHaveAttribute('data-home-motion-variant', 'projector')
    expect(window.location.search).toBe('?screen=home&variant=projector')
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
    expect(screen.queryByLabelText('Alternar fotografia da pista')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 2 de 3' }))
    expect(viewer).toHaveTextContent('Pista 2 de 3')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 3 de 3' }))
    expect(viewer).toHaveTextContent('Pista 3 de 3')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 1 de 3' }))
    expect(viewer).toHaveTextContent('Pista 1 de 3')
  })
})
