import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Credits } from './Credits'

afterEach(cleanup)

describe('credits screen', () => {
  it('credits Lucas for programming and design', () => {
    render(<Credits onBack={vi.fn()} />)

    const team = screen.getByRole('region', { name: 'Quem construiu a rota.' })
    const lucas = within(team).getByText('Lucas').closest('div')
    expect(lucas).not.toBeNull()
    expect(within(lucas!).getByText('Programação e design')).toBeVisible()
    expect(screen.getByText('imagens registradas')).toBeVisible()
    expect(screen.getByText('cidades retratadas')).toBeVisible()
    expect(screen.getByText(/Ver os/)).toHaveTextContent('Ver os 100 registros individuais')
    expect(screen.getAllByText(/^Alterações:/)).toHaveLength(100)
  })

  it('credits Maria Clara as idealizadora e apoio no design', () => {
    render(<Credits onBack={vi.fn()} />)

    const team = screen.getByRole('region', { name: 'Quem construiu a rota.' })
    const mariaClara = within(team).getByText('Maria Clara').closest('div')
    expect(mariaClara).not.toBeNull()
    expect(within(mariaClara!).getByText('Idealizadora e apoio no design')).toBeVisible()
  })

  it('lists prototype and tools with roles', () => {
    render(<Credits onBack={vi.fn()} />)

    expect(screen.queryByText(/colofão/i)).toBeNull()
    expect(screen.getByText('Protótipo e ferramentas')).toBeVisible()
    expect(screen.getByText('FETIN · INATEL')).toBeVisible()
    expect(screen.getByText('Contexto do projeto e do evento')).toBeVisible()
    expect(screen.getByText('Mascotes FETIN')).toBeVisible()
    expect(screen.getByText('Construct 3')).toBeVisible()
    expect(screen.getByText('Primeiro protótipo, hoje arquivado')).toBeVisible()
    expect(screen.getByText('OpenAI/Codex')).toBeVisible()
    expect(screen.getByText('SpaceXAI/Grok Build')).toBeVisible()
    expect(screen.getAllByText('Auxílio na programação')).toHaveLength(2)
    expect(screen.getByText('FFmpeg')).toBeVisible()
    expect(screen.getByText('Adaptações nos efeitos sonoros')).toBeVisible()
  })

  it('mentions FETIN in the standfirst and keeps image copy lean', () => {
    render(<Credits onBack={vi.fn()} />)

    expect(screen.getByText(/FETIN\/INATEL/)).toBeVisible()
    expect(screen.getByText(/Autor, título, fonte, licença e alterações/)).toBeVisible()
    expect(screen.queryByText(/sem exigência de atribuição/i)).toBeNull()
  })

  it('groups image records by city, gives every source a distinct name, and filters the list', () => {
    render(<Credits onBack={vi.fn()} />)

    fireEvent.click(screen.getByText('Ver os 100 registros individuais'))

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(50)
    const sourceLinks = screen.getAllByRole('link', { name: /^Abrir fonte de / })
    expect(sourceLinks).toHaveLength(100)
    expect(new Set(sourceLinks.map((link) => link.getAttribute('aria-label'))).size).toBe(100)

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar cidade ou autor' }), {
      target: { value: 'Lavras' },
    })

    expect(screen.getByRole('status')).toHaveTextContent('2 de 100 registros')
    expect(screen.getByRole('heading', { level: 3, name: 'Lavras' })).toBeVisible()
    expect(screen.queryByRole('heading', { level: 3, name: 'Varginha' })).not.toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /^Abrir fonte de / })).toHaveLength(2)

    fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar cidade ou autor' }), {
      target: { value: 'cidade que não existe' },
    })
    expect(screen.getByText('Nenhum registro encontrado para “cidade que não existe”.')).toBeVisible()
  })

  it('keeps every processing description in Portuguese', () => {
    render(<Credits onBack={vi.fn()} />)

    const descriptions = screen.getAllByText(/^Alterações:/)
    expect(descriptions).toHaveLength(100)
    for (const description of descriptions) {
      expect(description).not.toHaveTextContent(/Downloaded|Restored|cropped|converted|Replaces|upscale/i)
    }
  })

  it('offers a contact mailto link', () => {
    render(<Credits onBack={vi.fn()} />)

    const contact = screen.getByTestId('credits-contact')
    expect(contact).toHaveAttribute('href', expect.stringContaining('mailto:fariadev147@hotmail.com'))
    expect(contact).toHaveTextContent('Reportar crédito ou licença')
    expect(contact).toHaveTextContent('fariadev147@hotmail.com')
  })
})
