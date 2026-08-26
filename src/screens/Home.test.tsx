import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ClueMedia } from '../content/asset-loader'
import { Home } from './Home'

const preview: ClueMedia = {
  assetId: 'preview',
  alt: 'Prévia da pista',
  fallback: '/content/images/pocos-de-caldas-1/fallback.jpg',
  width: 960,
  height: 750,
  sources: [],
}

afterEach(() => cleanup())

describe('Home mechanics', () => {
  it('keeps the four-step loop as a timeline, not a mode-style grid', () => {
    render(<Home
      featureMedia={preview}
      secondaryMedia={preview}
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
    expect(screen.getByTestId('home-observation-eye')).toBeInTheDocument()
    expect(screen.getByTestId('atlas-clue-viewer').querySelectorAll('img')).toHaveLength(2)
    expect(screen.queryByRole('button', { name: 'Mostrar pista 2' })).toBeNull()
  })

  it('sends Jogar agora and Modos to mode selection, not a match', () => {
    const onChooseMode = vi.fn()
    render(<Home
      featureMedia={preview}
      secondaryMedia={preview}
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
})
