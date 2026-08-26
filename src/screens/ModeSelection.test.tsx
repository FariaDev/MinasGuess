import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ModeSelection } from './ModeSelection'

afterEach(() => cleanup())

describe('ModeSelection', () => {
  it('shows the four cardinal modes with Classic selected by default', () => {
    render(<ModeSelection onSelect={vi.fn()} onBack={vi.fn()} />)
    expect(screen.getByTestId('mode-compass')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Clássico/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /^Desafio/ })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: /^Competição/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Personalizado/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Clássico' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Jogar Clássico' })).toBeInTheDocument()
  })

  it('changes the compass choice before starting from the details panel', () => {
    const onSelect = vi.fn()
    render(<ModeSelection onSelect={onSelect} onBack={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: /^Competição/ }))
    expect(onSelect).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: /^Competição/ })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { name: 'Competição' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Montar disputa' }))

    fireEvent.click(screen.getByRole('button', { name: /^Personalizado/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Montar partida' }))

    expect(onSelect).toHaveBeenNthCalledWith(1, 'competition')
    expect(onSelect).toHaveBeenNthCalledWith(2, 'custom')
  })

  it('moves focus by cardinal direction and changes the mode only after activation', () => {
    render(<ModeSelection onSelect={vi.fn()} onBack={vi.fn()} />)
    const classic = screen.getByRole('button', { name: /^Clássico/ })
    const challenge = screen.getByRole('button', { name: /^Desafio/ })

    expect(classic).toHaveAttribute('tabindex', '0')
    expect(challenge).toHaveAttribute('tabindex', '-1')

    classic.focus()
    fireEvent.keyDown(screen.getByRole('group', { name: 'Modos de jogo' }), { key: 'ArrowRight' })

    expect(challenge).toHaveAttribute('tabindex', '0')
    expect(classic).toHaveAttribute('tabindex', '-1')
    expect(classic).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(challenge)
    expect(challenge).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('heading', { name: 'Desafio' })).toBeInTheDocument()
  })

  it('keeps the shortest westward angle without adding an equivalent full spin', () => {
    const originalAnimate = SVGElement.prototype.animate
    const animate = vi.fn((
      _keyframes: Keyframe[] | PropertyIndexedKeyframes | null,
      _options?: number | KeyframeAnimationOptions,
    ) => {
      void _keyframes
      void _options
      return {
        cancel: vi.fn(),
        finished: new Promise<void>(() => undefined),
      } as unknown as Animation
    })
    Object.defineProperty(SVGElement.prototype, 'animate', { configurable: true, value: animate })

    try {
      render(<ModeSelection onSelect={vi.fn()} onBack={vi.fn()} />)
      fireEvent.click(screen.getByRole('button', { name: /^Personalizado/ }), { detail: 1 })

      expect(animate).toHaveBeenCalledOnce()
      expect(animate.mock.calls[0]?.[0]).toEqual([
        { transform: 'rotate(0deg)' },
        { transform: 'rotate(-90deg)' },
      ])
      expect(animate.mock.calls[0]?.[1]).toMatchObject({ duration: 240 })
      expect(screen.getByTestId('mode-compass-needle')).toHaveStyle({ transform: 'rotate(-90deg)' })
    } finally {
      Object.defineProperty(SVGElement.prototype, 'animate', { configurable: true, value: originalAnimate })
    }
  })
})
