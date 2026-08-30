import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TravelIntentControls } from './TravelIntentControls'

afterEach(cleanup)

describe('TravelIntentControls', () => {
  it('starts neutral and gives explicit feedback for every tourism-intent choice', () => {
    const onChange = vi.fn()
    render(<TravelIntentControls cityName="Caxambu" value={null} onChange={onChange} />)

    for (const button of screen.getAllByRole('button')) expect(button).toHaveAttribute('aria-pressed', 'false')

    fireEvent.click(screen.getByRole('button', { name: 'Quero conhecer: Caxambu' }))
    expect(screen.getByRole('button', { name: 'Quero conhecer: Caxambu' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Guardado na Minha rota.')

    fireEvent.click(screen.getByRole('button', { name: 'Já conheço: Caxambu' }))
    expect(screen.getByRole('button', { name: 'Já conheço: Caxambu' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Marcada como cidade que você já conhece.')

    fireEvent.click(screen.getByRole('button', { name: 'Agora não: Caxambu' }))
    expect(screen.getByRole('button', { name: 'Agora não: Caxambu' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('status')).toHaveTextContent('Esta cidade não entrou nos seus planos.')

    expect(onChange).toHaveBeenNthCalledWith(1, 'want-to-visit')
    expect(onChange).toHaveBeenNthCalledWith(2, 'visited')
    expect(onChange).toHaveBeenNthCalledWith(3, null)
  })
})
