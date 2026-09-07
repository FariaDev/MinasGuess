import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { App, type AppScreenOverrides } from './App'
import { ModeSelection } from '../screens/ModeSelection'
import { Quiz } from '../screens/Quiz'
import { rulesForMode } from '../game-core/rules'
import manifestJson from '../content/generated/content-manifest.json'
import type { ContentManifest } from '../content/schema'
import type { EnumerableStorage } from '../persistence/backup'

const content = manifestJson as ContentManifest
const screens = { ModeSelection, Quiz } satisfies AppScreenOverrides

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  window.history.replaceState({}, '', '/')
})

describe('result and backup handoff', () => {
  it('leaves an open old Result when a backup restore replaces its progress', async () => {
    const cityOrder = content.cities.slice(0, 6).map((city) => city.id)
    const rules = rulesForMode('classic')
    window.history.replaceState({ minasguessResult: {
      version: 1,
      resultId: 'old-result',
      result: {
        mode: 'classic', rules, status: 'completed', cityOrder, score: 0, hits: 0,
        elapsedMs: 1_000, remainingMs: null, speedBonus: 0, history: [false, false, false, false, false, false],
      },
    } }, '', '/?screen=result')
    const storage = new EnumerableMemoryStorage({
      minasguess_travel_progress_v1: JSON.stringify({ version: 1, partidasJogadas: 5, discoveredCities: { caxambu: 'Caxambu' }, processedResultIds: ['old-result'] }),
    })

    render(<App content={content} screens={screens} dependencies={{ storage }} />)
    await settleDynamicImports()
    fireEvent.click(screen.getByRole('button', { name: 'Ver coleção' }))
    await settleDynamicImports()
    fireEvent.click(screen.getByTestId('collection-backup-toggle'))
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [new File([JSON.stringify({
      app: 'minasguess', format: 1, exportedAt: '2026-09-06T12:00:00.000Z', data: {
        minasguess_travel_progress_v1: { version: 1, partidasJogadas: 0, discoveredCities: {}, processedResultIds: [] },
      },
    })], 'menor.json', { type: 'application/json' })] } })
    await screen.findByTestId('collection-backup-confirm')
    fireEvent.click(screen.getByTestId('collection-backup-confirm'))
    await screen.findByText(/Cópia aplicada/i)
    fireEvent.click(screen.getAllByRole('button', { name: 'Voltar' })[1]!)

    expect(screen.queryByTestId('result-screen')).not.toBeInTheDocument()
    expect(window.location.search).toBe('?screen=home')
    expect(window.history.state?.minasguessResult).toBeUndefined()
  })
})

async function settleDynamicImports(): Promise<void> {
  await act(async () => { await vi.dynamicImportSettled() })
}

class EnumerableMemoryStorage implements EnumerableStorage {
  readonly values = new Map<string, string>()

  constructor(seed: Readonly<Record<string, string>>) {
    for (const [key, value] of Object.entries(seed)) this.values.set(key, value)
  }

  get length() { return this.values.size }
  getItem(key: string): string | null { return this.values.get(key) ?? null }
  setItem(key: string, value: string): void { this.values.set(key, value) }
  removeItem(key: string): void { this.values.delete(key) }
  key(index: number): string | null { return [...this.values.keys()][index] ?? null }
}
