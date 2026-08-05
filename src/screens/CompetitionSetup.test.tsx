import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { rulesForMode } from '../game-core/rules'
import { CompetitionSetup } from './CompetitionSetup'

afterEach(() => cleanup())

describe('CompetitionSetup', () => {
  it('confirms setup with default avatar display names', () => {
    const onConfirm = vi.fn()
    render(<CompetitionSetup onBack={vi.fn()} onConfirm={onConfirm} />)

    fireEvent.click(screen.getByRole('button', { name: 'Melhor de 3' }))
    fireEvent.click(screen.getByRole('button', { name: 'Desafio' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar disputa' }))

    expect(onConfirm).toHaveBeenCalledWith({
      format: 'best-of-3',
      rulesMode: 'challenge',
      rules: rulesForMode('challenge'),
      players: [
        { id: 'p1', displayName: 'Queijim', avatarId: 'mascote' },
        { id: 'p2', displayName: 'Lobino', avatarId: 'lobino' },
      ],
    })
  })

  it('disables the avatar already taken by the other player', () => {
    render(<CompetitionSetup onBack={vi.fn()} onConfirm={vi.fn()} />)
    const p1 = document.querySelector('[aria-label="Jogador 1"]') as HTMLElement
    const p2 = document.querySelector('[aria-label="Jogador 2"]') as HTMLElement
    expect(within(p2).getByRole('radio', { name: 'Queijim (já escolhido)' })).toBeDisabled()
    expect(within(p1).getByRole('radio', { name: 'Lobino (já escolhido)' })).toBeDisabled()
  })

  it('confirms a best-of-5 format from the competition shortcut', () => {
    const onConfirm = vi.fn()
    render(<CompetitionSetup onBack={vi.fn()} onConfirm={onConfirm} />)

    fireEvent.click(screen.getByRole('button', { name: 'Melhor de 5' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar disputa' }))

    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({
      format: 'best-of-5',
      rulesMode: 'classic',
      rules: rulesForMode('classic'),
    }))
  })
})
