import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { FetimonPlacement } from '../collectibles/catalog'
import type { FetimonDiscoveryFeedback } from '../collectibles/fetimon-feedback'
import { FetimonFeedback } from './FetimonFeedback'

const placement: FetimonPlacement = {
  fetimonId: 'lobino',
  imageId: 'image-1',
  topPercent: 40,
  leftPercent: 60,
  compactTopPercent: 42,
  compactLeftPercent: 58,
  widthPercent: 10,
  artScalePercent: 80,
}

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('FetimonFeedback', () => {
  it('keeps a new discovery readable for four seconds and folds secrets into the receipt', () => {
    vi.useFakeTimers()
    const onDone = vi.fn()
    const feedback: FetimonDiscoveryFeedback = {
      fetimonId: 'lobino',
      fetimonName: 'Lobino',
      discovery: 'new',
      freeHint: false,
      foundCount: 1,
      totalCount: 3,
      unlockedSecrets: [{ id: 'all-fetimons', title: 'Turma completa' }],
    }

    render(<FetimonFeedback feedback={feedback} placement={placement} surface="clue" onDone={onDone} />)

    expect(screen.getByRole('status')).toHaveTextContent('Novo na coleção')
    expect(screen.getByRole('status')).toHaveTextContent('Coleção FETIN · 1/3')
    expect(screen.getByRole('status')).toHaveTextContent('Segredo descoberto · Turma completa')
    act(() => { vi.advanceTimersByTime(3_999) })
    expect(onDone).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1) })
    expect(onDone).toHaveBeenCalledOnce()
  })

  it('uses a short local message for a repeated discovery', () => {
    vi.useFakeTimers()
    const onDone = vi.fn()
    const feedback: FetimonDiscoveryFeedback = {
      fetimonId: 'lobino',
      fetimonName: 'Lobino',
      discovery: 'repeat',
      freeHint: false,
      foundCount: 1,
      totalCount: 3,
      unlockedSecrets: [],
    }

    render(<FetimonFeedback feedback={feedback} placement={placement} surface="viewer" onDone={onDone} />)

    expect(screen.getByRole('status')).toHaveTextContent('Lobino já estava na coleção.')
    act(() => { vi.advanceTimersByTime(1_599) })
    expect(onDone).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1) })
    expect(onDone).toHaveBeenCalledOnce()
  })
})
