import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PreparedMatchSession } from '../app/offline-match'
import { OfflinePreparation, type OfflinePreparationRequest } from './OfflinePreparation'

afterEach(cleanup)

describe('OfflinePreparation', () => {
  it('announces progress and completion without replacing the normal play CTA', async () => {
    const request = offlineRequest(async (_signal, onProgress) => {
      onProgress({ completed: 2, total: 3, transferredBytes: 900_000, storedBytes: 1_800_000 })
      return session
    })
    render(<OfflinePreparation requestKey="classic" createRequest={async () => request} />)

    fireEvent.click(screen.getByRole('button', { name: /Preparar partida offline/ }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Pronto para jogar offline'))
  })

  it('asks for confirmation only above 10 MB', async () => {
    const run = vi.fn(async () => session)
    render(<OfflinePreparation requestKey="large" createRequest={async () => offlineRequest(run, 10_000_001)} />)
    fireEvent.click(screen.getByRole('button', { name: /Preparar partida offline/ }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('10,0 MB'))
    expect(run).not.toHaveBeenCalled()
  })

  it('cancels an active preparation and returns to the optional action', async () => {
    render(<OfflinePreparation requestKey="cancel" createRequest={async () => offlineRequest(
      (signal) => new Promise((_resolve, reject) => signal.addEventListener('abort', () => reject(new Error('cancelled')), { once: true })),
    )} />)
    fireEvent.click(screen.getByRole('button', { name: /Preparar partida offline/ }))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancelar' })).toBeVisible())
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.getByRole('button', { name: /Preparar partida offline/ })).toBeVisible())
  })

  it('turns planning failures into a recoverable message', async () => {
    render(<OfflinePreparation requestKey="error" createRequest={async () => { throw new Error('Configuração incompleta.') }} />)
    fireEvent.click(screen.getByRole('button', { name: /Preparar partida offline/ }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Configuração incompleta.'))
    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    expect(screen.getByRole('button', { name: /Preparar partida offline/ })).toBeVisible()
  })

  it('invalidates ready state when the plan-affecting key changes', async () => {
    const onConfigurationChange = vi.fn()
    const { rerender } = render(<OfflinePreparation requestKey="single" createRequest={async () => offlineRequest()} onConfigurationChange={onConfigurationChange} />)
    fireEvent.click(screen.getByRole('button', { name: /Preparar partida offline/ }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Pronto'))
    rerender(<OfflinePreparation requestKey="best-of-3" createRequest={async () => offlineRequest()} onConfigurationChange={onConfigurationChange} />)
    expect(screen.getByRole('button', { name: /Preparar partida offline/ })).toBeVisible()
    expect(onConfigurationChange).toHaveBeenCalledOnce()
  })
})

function offlineRequest(
  run: OfflinePreparationRequest['run'] = async () => session,
  estimatedBytes = 1_800_000,
): OfflinePreparationRequest {
  return { requestKey: 'request', estimatedBytes, run }
}

const session = {} as PreparedMatchSession
