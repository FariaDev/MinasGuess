import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ModeSelection } from './ModeSelection'

afterEach(() => cleanup())

describe('ModeSelection', () => {
  it('shows four mode slots including competition and personalizado', () => {
    render(<ModeSelection onSelect={vi.fn()} onBack={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Clássico' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Desafio' })).toBeInTheDocument()
    expect(document.querySelector('[data-mode="competition"]')).toBeTruthy()
    expect(document.querySelector('[data-mode="custom"]')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Escolha o modo' })).toBeInTheDocument()
  })

  it('emits competition and custom choices without starting a solo mode', () => {
    const onSelect = vi.fn()
    render(<ModeSelection onSelect={onSelect} onBack={vi.fn()} />)
    fireEvent.click(document.querySelector('[data-mode="competition"]')!)
    fireEvent.click(document.querySelector('[data-mode="custom"]')!)
    expect(onSelect).toHaveBeenNthCalledWith(1, 'competition')
    expect(onSelect).toHaveBeenNthCalledWith(2, 'custom')
  })
})
