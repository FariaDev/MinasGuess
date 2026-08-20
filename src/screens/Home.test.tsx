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

afterEach(() => cleanup())

describe('Home mechanics', () => {
  it('keeps the four-step loop as a timeline, not a mode-style grid', () => {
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
    expect(document.querySelector('#atlas-mechanics')).toHaveAttribute('data-revealed', 'true')
    expect(screen.getByTestId('home-final-cta')).toHaveAttribute('data-revealed', 'true')
    expect(screen.queryByText('Pronto?')).toBeNull()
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
    expect(screen.queryByLabelText('Alternar fotografia da pista')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 2 de 3' }))
    expect(viewer).toHaveTextContent('Pista 2 de 3')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 3 de 3' }))
    expect(viewer).toHaveTextContent('Pista 3 de 3')
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar próxima pista 1 de 3' }))
    expect(viewer).toHaveTextContent('Pista 1 de 3')
  })
})
