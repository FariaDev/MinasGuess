import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CollectionNotice } from './CollectionNotice'
import { batchProgressNotice, travelStampNotice } from './collection-notice-message'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('collection notices', () => {
  it('formats singular and aggregate travel-stamp discoveries', () => {
    expect(travelStampNotice(['Itajubá'], 7, 30)).toEqual({
      title: 'Novo carimbo desbloqueado: Itajubá.',
      message: 'Passaporte MG · 7/30 cidades.',
    })
    expect(travelStampNotice(['Itajubá', 'Varginha', 'Caxambu'], 7, 30)).toEqual({
      title: '3 novos carimbos desbloqueados.',
      message: 'Passaporte MG · 7/30 cidades.',
    })
    expect(travelStampNotice([], 6, 30)).toBeNull()
  })

  it('batches multiple achievement or secret unlocks into one notice', () => {
    expect(batchProgressNotice({
      kind: 'conquistas',
      titles: ['Primeira viagem'],
      unlockedCount: 1,
      total: 5,
    })).toEqual({
      title: 'Conquista: Primeira viagem.',
      message: 'Coleção · 1/5 conquistas.',
    })
    expect(batchProgressNotice({
      kind: 'segredos',
      titles: ['Primeira fala da estrada', 'Dez carimbos no bolso'],
      unlockedCount: 2,
      total: 8,
    })).toEqual({
      title: 'Segredos: 2 descobertos.',
      message: 'Coleção · 2/8 segredos.',
    })
    expect(batchProgressNotice({ kind: 'conquistas', titles: [], unlockedCount: 0, total: 5 })).toBeNull()
  })

  it('auto-dismisses after the display window without hover pause', () => {
    vi.useFakeTimers()
    const onDone = vi.fn()
    render(<CollectionNotice
      notice={{ id: 'notice-1', title: 'Descoberta', message: 'Mensagem' }}
      onDone={onDone}
    />)

    act(() => { vi.advanceTimersByTime(3_419) })
    expect(onDone).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1) })
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('closes after the exit animation when the close button is pressed', () => {
    vi.useFakeTimers()
    const onDone = vi.fn()
    render(<CollectionNotice
      notice={{ id: 'notice-2', title: 'Conquista', message: '2/5' }}
      onDone={onDone}
    />)

    fireEvent.click(screen.getByTestId('collection-notice-close'))
    expect(onDone).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(220) })
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('force-dismisses on a second close if the exit path stalls', () => {
    vi.useFakeTimers()
    const onDone = vi.fn()
    render(<CollectionNotice
      notice={{ id: 'notice-3', title: 'Conquista', message: '2/5' }}
      onDone={onDone}
    />)

    fireEvent.click(screen.getByTestId('collection-notice-close'))
    expect(onDone).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('collection-notice-close'))
    expect(onDone).toHaveBeenCalledOnce()
  })
})
