import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import manifestJson from '../../content/generated/content-manifest.json'
import { contentManifestSchema } from '../../content/schema'
import { QuizTourismPrototype, type QuizTourismPrototypeVariant } from './QuizTourismPrototype'

const content = contentManifestSchema.parse(manifestJson)
const city = content.cities.find((candidate) => candidate.id === 'carmo-de-minas')!

afterEach(() => {
  cleanup()
  window.history.replaceState({}, '', '/')
})

describe('QuizTourismPrototype', () => {
  it.each(['passaporte', 'roteiro', 'postal'] as const)('keeps the complete tourism content visible in %s', (variant) => {
    renderPrototype(variant)

    const prototype = screen.getByTestId('quiz-tourism-prototype')
    expect(prototype).toHaveAttribute('data-prototype-variant', variant)
    expect(prototype).toHaveTextContent(city.reasonToVisit)
    expect(prototype).toHaveTextContent('Um dia')
    for (const profile of city.travelProfiles) expect(prototype).toHaveTextContent(profile)
    for (const experience of city.experiences) expect(prototype).toHaveTextContent(experience)
    expect(screen.getByText('Esta cidade entrou nos seus planos?')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Planejar no portal oficial/i })).toHaveAttribute(
      'href',
      `https://www.minasgerais.com.br/pt/destinos/${city.id}`,
    )
  })

  it('keeps intent in local state and shares the selected variant in the URL', () => {
    window.history.replaceState({}, '', '/?screen=quiz&prototype=tourism&variant=passaporte')
    renderPrototype('passaporte')

    const wantToVisit = screen.getByRole('button', { name: `Quero conhecer: ${city.name}` })
    fireEvent.click(wantToVisit)
    expect(wantToVisit).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: 'Ver próximo protótipo' }))
    expect(screen.getByTestId('quiz-tourism-prototype')).toHaveAttribute('data-prototype-variant', 'roteiro')
    expect(window.location.search).toContain('variant=roteiro')
    expect(screen.getByRole('button', { name: `Quero conhecer: ${city.name}` })).toHaveAttribute('aria-pressed', 'true')
  })
})

function renderPrototype(variant: QuizTourismPrototypeVariant) {
  return render(<QuizTourismPrototype city={city} initialVariant={variant} />)
}
