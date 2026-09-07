import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../../content/generated/content-manifest.json'
import { contentManifestSchema } from '../../content/schema'
import { cityPlanningUrl } from '../../util/external-links'
import { QuizTourismPrototype } from './QuizTourismPrototype'

const content = contentManifestSchema.parse(manifestJson)
const city = content.cities.find((candidate) => candidate.id === 'carmo-de-minas')!

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('QuizTourismPrototype', () => {
  it('behaves as a modal and contains keyboard focus', () => {
    const onHome = vi.fn()
    renderPrototype({ onHome })

    const transition = screen.getByTestId('quiz-tourism-transition')
    expect(transition).toHaveAttribute('aria-modal', 'true')
    const controls = within(transition).getAllByRole('button')
    const first = controls[0]!
    const last = controls.at(-1)!
    const title = transition.querySelector<HTMLHeadingElement>('#quiz-tourism-transition-title')!
    expect(document.activeElement).toBe(title)

    last.focus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(first)
    fireEvent.keyDown(title, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(last)
    fireEvent.keyDown(title, { key: 'Tab' })
    expect(document.activeElement).toBe(first)
    fireEvent.keyDown(title, { key: 'Escape' })
    expect(onHome).not.toHaveBeenCalled()
  })

  it('turns the discovered city into a journey transition that waits for the reader', () => {
    vi.useFakeTimers()
    const onComplete = vi.fn()
    renderPrototype({ onComplete, savedToNotebook: true })

    const transition = screen.getByTestId('quiz-tourism-transition')
    expect(transition).toHaveTextContent(city.name)
    expect(transition).toHaveTextContent('entrou no seu Caderno')
    expect(transition).toHaveTextContent(city.reasonToVisit)

    const route = screen.getByTestId('tourism-transition-stops')
    const stops = within(route).getAllByRole('listitem')
    expect(stops).toHaveLength(6)
    expect(stops[0]).toHaveAttribute('data-stop-state', 'done')
    expect(stops[1]).toHaveAttribute('data-stop-state', 'done')
    expect(stops[2]).toHaveAttribute('data-stop-state', 'current')
    expect(stops[3]).toHaveAttribute('data-stop-state', 'next')
    expect(route.parentElement).toHaveStyle({ '--route-from': '20%', '--route-to': '40%' })

    expect(transition).not.toHaveTextContent('Um dia')
    for (const profile of city.travelProfiles) expect(transition).not.toHaveTextContent(profile)
    for (const experience of city.experiences) expect(transition).not.toHaveTextContent(experience)
    expect(screen.getByRole('link', { name: /Planejar visita/i })).toHaveAttribute('href', cityPlanningUrl(city.id))

    act(() => { vi.advanceTimersByTime(60_000) })
    expect(onComplete).not.toHaveBeenCalled()
  })

  it('describes a missed city without claiming it was saved', () => {
    vi.useFakeTimers()
    renderPrototype({ savedToNotebook: false })

    expect(screen.getByText('Cidade revelada')).toBeVisible()
    expect(screen.getByText('marcou esta parada.')).toBeVisible()
    expect(screen.queryByText('entrou no seu Caderno.')).not.toBeInTheDocument()
  })

  it('continues only through the explicit action and prevents double completion', () => {
    vi.useFakeTimers()
    const onComplete = vi.fn()
    renderPrototype({ onComplete })

    fireEvent.click(screen.getByTestId('tourism-transition-continue'))
    expect(onComplete).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByTestId('tourism-transition-continue'))
    act(() => { vi.advanceTimersByTime(60_000) })
    expect(onComplete).toHaveBeenCalledOnce()
  })

  it('records travel intent in the full-screen tourism moment', () => {
    const onTravelIntentChange = vi.fn()
    renderPrototype({ onTravelIntentChange })

    fireEvent.click(screen.getByRole('button', { name: `Quero conhecer: ${city.name}` }))
    expect(onTravelIntentChange).toHaveBeenCalledWith(city.id, 'want-to-visit')
  })

  it('returns home from the brand control', () => {
    const onHome = vi.fn()
    renderPrototype({ onHome })

    fireEvent.click(screen.getByRole('button', { name: 'Ir para Home do MinasGuess' }))
    expect(onHome).toHaveBeenCalledOnce()
  })

  it('bypasses expressive movement when reduced motion is requested', () => {
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({ matches: true }))
    const onComplete = vi.fn()
    renderPrototype({ onComplete })

    act(() => { vi.advanceTimersByTime(60_000) })
    expect(onComplete).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('tourism-transition-continue'))
    expect(onComplete).toHaveBeenCalledOnce()
  })
})

function renderPrototype(overrides: Partial<React.ComponentProps<typeof QuizTourismPrototype>> = {}) {
  return render(<QuizTourismPrototype
    city={city}
    currentStop={3}
    totalStops={6}
    savedToNotebook
    onHome={() => undefined}
    onComplete={() => undefined}
    {...overrides}
  />)
}
