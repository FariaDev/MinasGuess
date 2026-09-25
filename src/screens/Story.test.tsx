import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { STORY } from '../content/story'
import { Story } from './Story'

afterEach(cleanup)

describe('Nossa história screen', () => {
  it('tells the confirmed origin without inventing results', () => {
    render(<Story onBack={vi.fn()} onCredits={vi.fn()} />)

    const story = screen.getByTestId('story-screen')
    expect(story).toHaveTextContent('Maria Clara')
    expect(story).toHaveTextContent('FETIN')
    expect(story).toHaveTextContent('Santa Rita do Sapucaí')
    expect(story).toHaveTextContent('Construct 3')
    expect(story).toHaveTextContent('campanha de projetos turísticos')

    // What the project really is lives here, not on the landing.
    expect(screen.getByTestId('story-project-list').querySelectorAll('li'))
      .toHaveLength(STORY.projectItems.length)

    const text = story.textContent ?? ''
    // No dates, prizes, partners or invented tourism results.
    expect(text).not.toMatch(/\b(?:19|20)\d{2}\b/)
    expect(text).not.toMatch(/premia|vencedor|ganhou|parceria com/i)
    // An offline match is prepared by the app; it is not automatic after a visit.
    expect(text).not.toMatch(/offline depois da primeira visita/i)
    expect(text).toMatch(/offline com preparo/i)
  })

  it('takes the focus on the heading and returns through Voltar', () => {
    const onBack = vi.fn()
    const onCredits = vi.fn()
    render(<Story onBack={onBack} onCredits={onCredits} />)

    // Route-level screen: keyboard users land on the new content.
    expect(screen.getByRole('heading', { level: 1, name: STORY.title })).toHaveFocus()

    fireEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    expect(onBack).toHaveBeenCalledOnce()
    fireEvent.click(screen.getByRole('button', { name: STORY.creditsLabel }))
    expect(onCredits).toHaveBeenCalledOnce()
  })
})
