import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BackupChapter } from './Collection'

afterEach(cleanup)

function fileWith(text: string, name = 'copia.json', read = async () => text): File {
  const file = new File([text], name, { type: 'application/json' })
  Object.defineProperty(file, 'text', { value: read })
  return file
}
const payload = (matches: number) => JSON.stringify({
  app: 'minasguess', format: 1, exportedAt: '2026-09-06T12:00:00.000Z',
  data: { minasguess_travel_progress_v1: { version: 1, partidasJogadas: matches, discoveredCities: { varginha: 'Varginha' }, processedResultIds: [] } },
})
function choose(file: File) {
  fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } })
}
function show(backup: React.ComponentProps<typeof BackupChapter>['backup']) {
  render(<BackupChapter backup={backup} />)
  fireEvent.click(screen.getByTestId('collection-backup-toggle'))
}

describe('backup confirmation and feedback', () => {
  it.each([true, false])('reports the download result (%s)', (ok) => {
    const onExport = vi.fn(() => ok)
    show({ onExport, onRestoreFile: vi.fn() })
    fireEvent.click(screen.getByRole('button', { name: 'Baixar cópia (.json)' }))
    expect(onExport).toHaveBeenCalledOnce()
    expect(screen.getByRole('status')).toHaveTextContent(ok ? 'Download iniciado' : 'Não foi possível baixar a cópia. Tente novamente.')
  })

  it('shows a validated summary before applying and prevents duplicate restore requests', async () => {
    let finish!: (value: { ok: boolean; restoredKeys: number; error: null }) => void
    const onRestoreFile = vi.fn(() => new Promise<{ ok: boolean; restoredKeys: number; error: null }>((resolve) => { finish = resolve }))
    show({ onExport: () => true, onRestoreFile })
    const file = fileWith(payload(7))
    choose(file)
    const confirm = await screen.findByRole('button', { name: 'Aplicar cópia' })
    expect(screen.getByLabelText('Resumo da cópia')).toHaveTextContent('Partidas jogadas7')
    expect(screen.getByLabelText('Resumo da cópia')).toHaveTextContent('Cidades descobertas1')
    expect(screen.getByLabelText('Resumo da cópia')).toHaveTextContent('06/09/2026')
    expect(onRestoreFile).not.toHaveBeenCalled()
    fireEvent.click(confirm)
    fireEvent.click(confirm)
    expect(onRestoreFile).toHaveBeenCalledExactlyOnceWith(file)
    expect(confirm).toBeDisabled()
    await act(async () => { finish({ ok: true, restoredKeys: 1, error: null }) })
    expect(screen.getByRole('status')).toHaveTextContent('Cópia aplicada')
  })

  it('rejects malformed input before offering to replace progress', async () => {
    const onRestoreFile = vi.fn()
    show({ onExport: () => true, onRestoreFile })
    choose(fileWith('{'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('O arquivo não é um JSON válido.'))
    expect(screen.queryByRole('button', { name: 'Aplicar cópia' })).not.toBeInTheDocument()
    expect(onRestoreFile).not.toHaveBeenCalled()
  })

  it('ignores the stale inspection when another file is selected', async () => {
    let finish!: (text: string) => void
    show({ onExport: () => true, onRestoreFile: vi.fn() })
    choose(fileWith(payload(9), 'antiga.json', () => new Promise<string>((resolve) => { finish = resolve })))
    choose(fileWith(payload(2), 'recente.json'))
    await screen.findByRole('button', { name: 'Aplicar cópia' })
    await act(async () => { finish(payload(9)) })
    expect(screen.getByLabelText('Resumo da cópia')).toHaveTextContent('Partidas jogadas2')
    expect(screen.getByText('recente.json')).toBeVisible()
    expect(screen.queryByText('antiga.json')).not.toBeInTheDocument()
  })
})
