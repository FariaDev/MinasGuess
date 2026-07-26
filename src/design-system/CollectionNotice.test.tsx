import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CollectionNotice } from './CollectionNotice'
import { travelStampNotice } from './collection-notice-message'

afterEach(() => {
  vi.useRealTimers()
})

describe('collection notices', () => {
  it('formats singular and aggregate travel-stamp discoveries', () => {
    expect(travelStampNotice(['Itajubá'], 7, 18)).toEqual({
      title: 'Novo carimbo desbloqueado: Itajubá.',
      message: 'Passaporte MG · 7/18 cidades.',
    })
    expect(travelStampNotice(['Itajubá', 'Varginha', 'Caxambu'], 7, 18)).toEqual({
      title: '3 novos carimbos desbloqueados.',
      message: 'Passaporte MG · 7/18 cidades.',
    })
    expect(travelStampNotice([], 6, 18)).toBeNull()
  })

  it('keeps its remaining time paused during hover', () => {
    vi.useFakeTimers()
    const onDone = vi.fn()
    render(<CollectionNotice
      notice={{ id: 'notice-1', title: 'Descoberta', message: 'Mensagem' }}
      onDone={onDone}
    />)

    act(() => { vi.advanceTimersByTime(2_000) })
    fireEvent.mouseEnter(screen.getByTestId('collection-notice'))
    act(() => { vi.advanceTimersByTime(10_000) })
    expect(onDone).not.toHaveBeenCalled()

    fireEvent.mouseLeave(screen.getByTestId('collection-notice'))
    act(() => { vi.advanceTimersByTime(2_999) })
    expect(onDone).not.toHaveBeenCalled()
    act(() => { vi.runAllTimers() })
    act(() => { vi.runAllTimers() })
    expect(onDone).toHaveBeenCalledOnce()
  })
})
