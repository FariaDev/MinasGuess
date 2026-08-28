import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import manifestJson from '../../content/generated/content-manifest.json'
import { contentManifestSchema } from '../../content/schema'
import { QuizTourismPrototype } from './QuizTourismPrototype'

const content = contentManifestSchema.parse(manifestJson)
const city = content.cities.find((candidate) => candidate.id === 'carmo-de-minas')!

afterEach(() => {
  cleanup()
  window.history.replaceState({}, '', '/')
})

describe('QuizTourismPrototype', () => {
  it('turns tourism into a concise route stop and leaves detailed planning for the notebook', () => {
    renderPrototype()

    const prototype = screen.getByTestId('quiz-tourism-prototype')
    expect(prototype).toHaveAttribute('data-prototype-variant', 'parada-na-rota')
    expect(prototype).toHaveTextContent(city.reasonToVisit)
    expect(prototype).toHaveTextContent('Experiências e planejamento ficam no Caderno')

    const route = screen.getByTestId('tourism-route-stops')
    const stops = within(route).getAllByRole('listitem')
    expect(stops).toHaveLength(6)
    expect(stops[0]).toHaveAttribute('data-stop-state', 'done')
    expect(stops[1]).toHaveAttribute('data-stop-state', 'done')
    expect(stops[2]).toHaveAttribute('data-stop-state', 'current')
    expect(stops[3]).toHaveAttribute('data-stop-state', 'next')

    expect(prototype).not.toHaveTextContent('Um dia')
    for (const profile of city.travelProfiles) expect(prototype).not.toHaveTextContent(profile)
    for (const experience of city.experiences) expect(prototype).not.toHaveTextContent(experience)
    expect(screen.queryByText('Esta cidade entrou nos seus planos?')).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Planejar no portal oficial/i })).not.toBeInTheDocument()
  })

  it('keeps the save choice local and canonicalizes old shared prototype URLs', () => {
    window.history.replaceState({}, '', '/?screen=quiz&prototype=tourism&variant=roteiro')
    renderPrototype()

    expect(window.location.search).toBe('?screen=quiz&prototype=tourism&variant=parada-na-rota')
    const save = screen.getByRole('button', { name: `Guardar ${city.name} na rota` })
    fireEvent.click(save)

    expect(screen.getByRole('button', { name: `Remover ${city.name} da rota` })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('quiz-tourism-prototype')).toHaveAttribute('data-route-saved', 'true')
  })
})

function renderPrototype() {
  return render(<QuizTourismPrototype city={city} currentStop={3} totalStops={6} />)
}
