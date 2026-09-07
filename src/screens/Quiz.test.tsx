import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import { contentManifestSchema } from '../content/schema'
import { rulesForMode } from '../game-core/rules'
import type { RoundState } from './types'
import { Quiz } from './Quiz'

const content = contentManifestSchema.parse(manifestJson)
const city = content.cities[0]!

afterEach(cleanup)

function state(overrides: Partial<Extract<RoundState, { phase: 'active-round' }>> = {}): RoundState {
  const rules = rulesForMode('classic')
  return {
    phase: 'active-round',
    mode: 'classic',
    rules,
    cityOrder: [city.id],
    roundPlans: [{ options: [...city.options], initialImageIndex: 0 }],
    roundIndex: 0,
    score: 0,
    hits: 0,
    elapsedMs: 0,
    totalRemainingMs: null,
    roundRemainingMs: rules.roundDurationMs,
    history: [],
    hintIndex: 0,
    roundPenalty: 0,
    fetimonFreeHintUsed: false,
    imageIndex: 0,
    viewedImageIndices: [[0]],
    nowMs: 0,
    lastImageNavAtMs: null,
    ...overrides,
  }
}

function feedbackState(overrides: Partial<Extract<RoundState, { phase: 'answered-feedback' }>> = {}): Extract<RoundState, { phase: 'answered-feedback' }> {
  return {
    ...state(),
    phase: 'answered-feedback',
    outcome: true,
    selectedOptionIndex: 1,
    continueAvailableAtMs: 0,
    ...overrides,
  }
}

function renderQuiz(quizState: RoundState = state()) {
  return render(<Quiz
    content={content}
    state={quizState}
    onAnswer={vi.fn()}
    onContinue={vi.fn()}
    onDiscoverFetimon={vi.fn()}
    onHint={vi.fn()}
    onHome={vi.fn()}
    onNavigateImage={vi.fn()}
  />)
}

describe('Quiz keyboard access', () => {
  it('keeps shortcut semantics on the controls and a discreet desktop legend', () => {
    renderQuiz()

    expect(screen.getByTestId('quiz-image-credit')).toHaveTextContent(/Fonte: .+ · .+/)
    expect(screen.getByTestId('quiz-shortcut-legend')).toHaveTextContent(/1–4.*responder.*← →.*trocar foto.*H.*dica/i)
    expect(screen.getByTestId('quiz-hint-button')).toHaveAttribute('aria-keyshortcuts', 'H')
    expect(screen.getByTestId('clue-nav-previous')).toHaveAttribute('aria-keyshortcuts', 'ArrowLeft')
    expect(screen.getByTestId('clue-nav-next')).toHaveAttribute('aria-keyshortcuts', 'ArrowRight')
    expect(screen.getByTestId('answer-option-1')).toHaveAttribute('aria-keyshortcuts', '1')
  })

  it('hides the shortcut legend while the round actions are locked', () => {
    renderQuiz(feedbackState({ nowMs: 0, continueAvailableAtMs: 100 }))
    expect(screen.queryByTestId('quiz-shortcut-legend')).not.toBeInTheDocument()
  })

  it('maps Enter to the available continuation without overriding interactive controls', () => {
    const onContinue = vi.fn()
    render(<Quiz
      content={content}
      state={feedbackState()}
      onAnswer={vi.fn()}
      onContinue={onContinue}
      onDiscoverFetimon={vi.fn()}
      onHint={vi.fn()}
      onHome={vi.fn()}
      onNavigateImage={vi.fn()}
    />)

    expect(screen.getByTestId('quiz-shortcut-legend')).toHaveTextContent(/Enter.*conhecer a cidade/i)
    expect(screen.getByTestId('quiz-continue')).toHaveAttribute('aria-keyshortcuts', 'Enter')
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(screen.getByTestId('quiz-tourism-transition')).toBeVisible()
    expect(screen.getByTestId('quiz-tourism-transition')).toHaveAttribute('role', 'dialog')
    expect(screen.getByTestId('quiz-header')).toHaveProperty('inert', true)
    expect(onContinue).not.toHaveBeenCalled()

    fireEvent.keyDown(screen.getByTestId('quiz-continue'), { key: 'Enter' })
    expect(onContinue).not.toHaveBeenCalled()
    fireEvent.click(screen.getByTestId('tourism-transition-continue'))
    expect(onContinue).toHaveBeenCalledOnce()
  })

  it('maps 1–4, arrows, and H to their actions while keeping guards inert', () => {
    const onAnswer = vi.fn()
    const onHint = vi.fn()
    const onNavigateImage = vi.fn()
    render(<Quiz
      content={content}
      state={state()}
      onAnswer={onAnswer}
      onContinue={vi.fn()}
      onDiscoverFetimon={vi.fn()}
      onHint={onHint}
      onHome={vi.fn()}
      onNavigateImage={onNavigateImage}
    />)

    fireEvent.keyDown(window, { key: '2' })
    expect(onAnswer).toHaveBeenCalledWith(2)
    cleanup()

    render(<Quiz
      content={content}
      state={state({ hintIndex: 1 })}
      onAnswer={onAnswer}
      onContinue={vi.fn()}
      onDiscoverFetimon={vi.fn()}
      onHint={onHint}
      onHome={vi.fn()}
      onNavigateImage={onNavigateImage}
    />)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(onNavigateImage).toHaveBeenNthCalledWith(1, 1)
    expect(onNavigateImage).toHaveBeenNthCalledWith(2, -1)

    fireEvent.keyDown(window, { key: 'h' })
    expect(onHint).toHaveBeenCalledOnce()
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it('contains keyboard focus inside the hint sheet and restores the trigger', async () => {
    renderQuiz(state({ hintIndex: 1 }))
    const trigger = screen.getByTestId('quiz-hint-button')
    fireEvent.click(trigger)

    const dialog = screen.getByRole('dialog', { name: 'Dica da parada' })
    const controls = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button'))
    const first = controls[0]!
    const last = controls.at(-1)!
    expect(document.activeElement).toBe(first)
    expect(screen.getByTestId('quiz-header')).toHaveProperty('inert', true)

    last.focus()
    fireEvent.keyDown(last, { key: 'Tab' })
    expect(document.activeElement).toBe(first)
    fireEvent.keyDown(first, { key: 'Escape' })
    expect(screen.queryByRole('dialog', { name: 'Dica da parada' })).not.toBeInTheDocument()
    await waitFor(() => expect(document.activeElement).toBe(trigger))
    expect((screen.getByTestId('quiz-header') as HTMLElement).inert ?? false).toBe(false)
  })

  it('ignores repeats, modifiers, editable fields, hint sheet, and feedback', () => {
    const onAnswer = vi.fn()
    const onHint = vi.fn()
    render(<Quiz
      content={content}
      state={state()}
      onAnswer={onAnswer}
      onContinue={vi.fn()}
      onDiscoverFetimon={vi.fn()}
      onHint={onHint}
      onHome={vi.fn()}
      onNavigateImage={vi.fn()}
    />)

    fireEvent.keyDown(window, { key: '1', repeat: true })
    fireEvent.keyDown(window, { key: '2', ctrlKey: true })
    const input = document.createElement('input')
    document.body.append(input)
    fireEvent.keyDown(input, { key: '3' })
    expect(onAnswer).not.toHaveBeenCalled()

    fireEvent.keyDown(window, { key: 'h' })
    fireEvent.keyDown(window, { key: 'h' })
    expect(onHint).toHaveBeenCalledOnce()

    cleanup()
    const onContinue = vi.fn()
    render(<Quiz
      content={content}
      state={feedbackState({ nowMs: 0, continueAvailableAtMs: 100 })}
      onAnswer={vi.fn()}
      onContinue={onContinue}
      onDiscoverFetimon={vi.fn()}
      onHint={vi.fn()}
      onHome={vi.fn()}
      onNavigateImage={vi.fn()}
    />)
    fireEvent.keyDown(window, { key: '1' })
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(onContinue).not.toHaveBeenCalled()
    expect(screen.getByTestId('quiz-screen')).toHaveAttribute('data-phase', 'answered-feedback')
  })

  it('makes the outcome explicit before opening the tourism transition', () => {
    const onTravelIntentChange = vi.fn()
    render(<Quiz
      content={content}
      state={feedbackState({ outcome: false, selectedOptionIndex: city.correctOptionIndex === 1 ? 2 : 1 })}
      travelIntent={{}}
      onTravelIntentChange={onTravelIntentChange}
      onAnswer={vi.fn()}
      onContinue={vi.fn()}
      onDiscoverFetimon={vi.fn()}
      onHint={vi.fn()}
      onHome={vi.fn()}
      onNavigateImage={vi.fn()}
    />)

    expect(screen.getByTestId('quiz-feedback-title')).toHaveTextContent('Errou')
    expect(screen.getByTestId('quiz-feedback-body')).toHaveTextContent(`A cidade era ${city.name}.`)
    expect(screen.queryByTestId('quiz-tourism-card')).not.toBeInTheDocument()
    expect(screen.getByTestId('quiz-continue')).toHaveTextContent(`Conhecer ${city.name}`)

    fireEvent.click(screen.getByTestId('quiz-continue'))
    const transition = screen.getByTestId('quiz-tourism-transition')
    expect(transition).toHaveTextContent(city.reasonToVisit)
    expect(transition).toHaveTextContent('Esta cidade entrou nos seus planos?')
    expect(screen.getByRole('link', { name: /Planejar visita/i })).toHaveAttribute(
      'href', `https://www.minasgerais.com.br/pt/destinos/${city.id}`,
    )
    fireEvent.click(screen.getByRole('button', { name: `Quero conhecer: ${city.name}` }))
    expect(onTravelIntentChange).toHaveBeenCalledWith(city.id, 'want-to-visit')
  })
})
