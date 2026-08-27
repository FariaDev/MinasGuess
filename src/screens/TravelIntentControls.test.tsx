import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TravelIntentControls } from './TravelIntentControls'

afterEach(cleanup)

describe('TravelIntentControls', () => {
  it('exposes the three explicit tourism-intent states', () => {
    const onChange = vi.fn()
    render(<TravelIntentControls cityName="Caxambu" value="want-to-visit" onChange={onChange} />)

    expect(screen.getByRole('button', { name: 'Quero conhecer: Caxambu' })).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Já conheço: Caxambu' }))
    fireEvent.click(screen.getByRole('button', { name: 'Agora não: Caxambu' }))

    expect(onChange).toHaveBeenNthCalledWith(1, 'visited')
    expect(onChange).toHaveBeenNthCalledWith(2, null)
  })
})
