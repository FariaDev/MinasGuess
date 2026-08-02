import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Credits } from './Credits'

afterEach(cleanup)

describe('credits screen', () => {
  it('credits Lucas for programming and design', () => {
    render(<Credits onBack={vi.fn()} />)

    const team = screen.getByRole('region', { name: 'Quem construiu a rota.' })
    const lucas = within(team).getByText('Lucas').closest('div')
    expect(lucas).not.toBeNull()
    expect(within(lucas!).getByText('Programação e design')).toBeVisible()
    expect(screen.getByText('imagens registradas')).toBeVisible()
    expect(screen.getByText('cidades retratadas')).toBeVisible()
    expect(screen.getByText(/Ver os/)).toHaveTextContent('Ver os 60 registros individuais')
  })
})
