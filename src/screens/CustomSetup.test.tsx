import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildMatchRules } from '../game-core/rules'
import { CustomSetup } from './CustomSetup'

afterEach(() => cleanup())

describe('CustomSetup', () => {
  it('confirms a solo personalizado match with adjusted knobs', () => {
    const onConfirm = vi.fn()
    render(<CustomSetup onBack={vi.fn()} onConfirm={onConfirm} />)

    fireEvent.click(screen.getByRole('button', { name: '3' }))
    fireEvent.click(screen.getByRole('button', { name: '15s' }))
    fireEvent.click(screen.getByRole('button', { name: 'Nenhuma' }))
    fireEvent.click(screen.getByRole('button', { name: '1 foto' }))
    fireEvent.click(screen.getByRole('button', { name: 'Ligado' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar rota' }))

    expect(onConfirm).toHaveBeenCalledWith({
      playMode: 'solo',
      rulesMode: 'classic',
      rules: buildMatchRules({
        roundDurationMs: 15_000,
        cityCount: 3,
        maxHints: 0,
        maxImages: 1,
        totalClock: true,
      }),
    })
  })

  it('builds a duel setup with best-of-5', () => {
    const onConfirm = vi.fn()
    render(<CustomSetup onBack={vi.fn()} onConfirm={onConfirm} />)

    fireEvent.click(screen.getByRole('button', { name: '1 vs 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Desafio' }))
    fireEvent.click(screen.getByRole('button', { name: 'Melhor de 5' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar disputa' }))

    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({
      playMode: 'duel',
      competition: expect.objectContaining({
        format: 'best-of-5',
        rulesMode: 'challenge',
        players: [
          { id: 'p1', displayName: 'Queijim', avatarId: 'mascote' },
          { id: 'p2', displayName: 'Lobino', avatarId: 'lobino' },
        ],
      }),
    }))
  })

  it('includes the selected thematic route without changing the rule knobs', () => {
    const onConfirm = vi.fn()
    render(<CustomSetup onBack={vi.fn()} onConfirm={onConfirm} />)

    fireEvent.click(screen.getByRole('button', { name: /^Águas/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar rota' }))

    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({
      playMode: 'solo',
      rulesMode: 'classic',
      thematicRouteId: 'aguas',
      cityPool: expect.arrayContaining(['pocos-de-caldas', 'caxambu', 'carrancas']),
      rules: buildMatchRules({
        roundDurationMs: 30_000,
        cityCount: 6,
        maxHints: 2,
        maxImages: 2,
        totalClock: false,
      }),
    }))
  })

  it('opens with a thematic route selected when entered from the Home invitation', () => {
    const onConfirm = vi.fn()
    render(<CustomSetup initialThematicRouteId="furnas" onBack={vi.fn()} onConfirm={onConfirm} />)

    expect(screen.getByRole('button', { name: /^Furnas/ })).toHaveAttribute('data-active', 'true')
    expect(screen.getByRole('button', { name: /Começar rota/ })).toBeEnabled()
  })

  it('carries the thematic pool into a custom duel setup', () => {
    const onConfirm = vi.fn()
    render(<CustomSetup onBack={vi.fn()} onConfirm={onConfirm} />)

    fireEvent.click(screen.getByRole('button', { name: /^Furnas/ }))
    fireEvent.click(screen.getByRole('button', { name: '1 vs 1' }))
    fireEvent.click(screen.getByRole('button', { name: 'Começar disputa' }))

    expect(onConfirm).toHaveBeenCalledWith(expect.objectContaining({
      playMode: 'duel',
      competition: expect.objectContaining({
        thematicRouteId: 'furnas',
        cityPool: expect.arrayContaining(['capitolio', 'guape', 'alfenas']),
      }),
    }))
  })
})
