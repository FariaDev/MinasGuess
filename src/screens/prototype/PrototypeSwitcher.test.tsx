import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PrototypeSwitcher } from './PrototypeSwitcher'

const choices = [
  { id: 'one', label: 'Primeiro' },
  { id: 'two', label: 'Segundo' },
  { id: 'three', label: 'Terceiro' },
] as const

afterEach(cleanup)

describe('PrototypeSwitcher', () => {
  it('cycles through variants with buttons and wraps at both ends', () => {
    const onChange = vi.fn()
    const { rerender } = render(<PrototypeSwitcher choices={choices} current="one" label="Protótipos" onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: 'Ver protótipo anterior' }))
    expect(onChange).toHaveBeenLastCalledWith('three')

    rerender(<PrototypeSwitcher choices={choices} current="three" label="Protótipos" onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Ver próximo protótipo' }))
    expect(onChange).toHaveBeenLastCalledWith('one')
  })

  it('supports arrow keys without intercepting editable controls', () => {
    const onChange = vi.fn()
    render(<>
      <PrototypeSwitcher choices={choices} current="two" label="Protótipos" onChange={onChange} />
      <input aria-label="Campo editável" />
    </>)

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenNthCalledWith(1, 'three')
    expect(onChange).toHaveBeenNthCalledWith(2, 'one')

    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Campo editável' }), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenCalledTimes(2)
  })
})
