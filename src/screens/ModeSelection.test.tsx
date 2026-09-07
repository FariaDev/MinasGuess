import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ModeSelection } from './ModeSelection'

afterEach(() => cleanup())

describe('ModeSelection', () => {
  it('shows an index of four modes and a Classic sheet by default', () => {
    render(<ModeSelection onSelect={vi.fn()} onBack={vi.fn()} />)
    expect(screen.getByTestId('mode-dial')).toBeInTheDocument()
    expect(screen.getByTestId('mode-compass')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Clássico' })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: 'Desafio' })).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tab', { name: 'Competição' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Personalizado' })).toBeInTheDocument()
    expect(screen.getByTestId('mode-sheet')).toHaveAttribute('data-mode', 'classic')
    expect(screen.getByTestId('mode-sheet')).toHaveTextContent('Seis paradas, 30 segundos por parada')
    expect(screen.getByTestId('mode-sheet')).toHaveTextContent('6 paradas')
    expect(screen.getByTestId('mode-sheet')).toHaveTextContent('30 s por parada')
    expect(screen.getByRole('button', { name: 'Jogar Clássico' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Escolha o modo' })).toBeInTheDocument()
  })

  it('inspects a mode before starting, then emits the choice from the sheet', () => {
    const onSelect = vi.fn()
    render(<ModeSelection onSelect={onSelect} onBack={vi.fn()} />)

    fireEvent.click(screen.getByRole('tab', { name: 'Competição' }))
    expect(onSelect).not.toHaveBeenCalled()
    expect(screen.getByTestId('mode-sheet')).toHaveAttribute('data-mode', 'competition')
    fireEvent.click(screen.getByRole('button', { name: 'Montar disputa' }))

    fireEvent.click(screen.getByRole('tab', { name: 'Personalizado' }))
    fireEvent.click(screen.getByRole('button', { name: 'Montar rota' }))

    expect(onSelect).toHaveBeenNthCalledWith(1, 'competition')
    expect(onSelect).toHaveBeenNthCalledWith(2, 'custom')
  })

  it('moves the sheet with arrow keys and keeps a single tab stop', () => {
    render(<ModeSelection onSelect={vi.fn()} onBack={vi.fn()} />)
    const classic = screen.getByRole('tab', { name: 'Clássico' })
    const challenge = screen.getByRole('tab', { name: 'Desafio' })

    expect(classic).toHaveAttribute('tabindex', '0')
    expect(challenge).toHaveAttribute('tabindex', '-1')

    classic.focus()
    fireEvent.keyDown(screen.getByRole('tablist', { name: 'Modos de jogo' }), { key: 'ArrowRight' })

    expect(challenge).toHaveAttribute('aria-selected', 'true')
    expect(challenge).toHaveAttribute('tabindex', '0')
    expect(classic).toHaveAttribute('tabindex', '-1')
    expect(screen.getByTestId('mode-sheet')).toHaveAttribute('data-mode', 'challenge')
    expect(screen.getByTestId('mode-sheet')).toHaveTextContent('Seis paradas, uma foto e 15 segundos por resposta')
    expect(screen.getByTestId('mode-sheet')).toHaveTextContent('90 s no total · sem dicas')
    expect(challenge).toHaveFocus()
  })

  it('offers the exact prepared match without replacing the normal play action', () => {
    const onStart = vi.fn()
    render(<ModeSelection
      onSelect={vi.fn()}
      onBack={vi.fn()}
      preparedMatch={{ summary: '6 paradas · Clássico', onStart }}
    />)

    expect(screen.getByRole('button', { name: 'Jogar Clássico' })).toBeVisible()
    expect(screen.getByLabelText('Partida preparada offline')).toHaveTextContent('6 paradas · Clássico')
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar partida preparada' }))
    expect(onStart).toHaveBeenCalledOnce()
  })
})
