import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { Collection } from './Collection'

const content = contentManifestSchema.parse(manifestJson)

afterEach(cleanup)

describe('City Notebook sources disclosure', () => {
  it('keeps the expanded state associated with a persistent panel id', () => {
    render(<Collection
      content={content}
      fetimons={{ version: 1, foundIds: [] }}
      travel={{ version: 1, partidasJogadas: 1, discoveredCities: { varginha: 'Varginha' }, processedResultIds: [] }}
      achievements={{ version: 1, unlockedIds: [], processedResultIds: [] }}
      secrets={{ version: 1, unlockedIds: [], rareLineCityIds: [], modesCompleted: {}, processedResultIds: [] }}
      onBack={vi.fn()}
      onPlay={vi.fn()}
    />)

    fireEvent.click(screen.getByRole('button', { name: 'Abrir caderno de Varginha' }))
    const sources = screen.getByRole('button', { name: 'Fontes' })
    const panelId = sources.getAttribute('aria-controls')
    expect(panelId).toBeTruthy()
    expect(document.getElementById(panelId!)).toHaveAttribute('hidden')

    fireEvent.click(sources)
    expect(sources).toHaveAttribute('aria-expanded', 'true')
    expect(document.getElementById(panelId!)).not.toHaveAttribute('hidden')
  })
})
