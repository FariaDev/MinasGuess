import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CuriositySpeech } from './CuriositySpeech'
import { selectCuriosityMascot } from './curiosity-mascot'

describe('selectCuriosityMascot', () => {
  it('always uses the corner-peek pose for curiosity', () => {
    expect(selectCuriosityMascot('correct')).toBe('canto')
    expect(selectCuriosityMascot('wrong')).toBe('canto')
    expect(selectCuriosityMascot('timeout')).toBe('canto')
    expect(selectCuriosityMascot('note')).toBe('canto')
  })
})

describe('CuriositySpeech', () => {
  it('renders the label, text, and canto mascot on the right by default', () => {
    render(
      <CuriositySpeech tone="correct">
        O Inatel fica em Santa Rita do Sapucaí.
      </CuriositySpeech>,
    )

    expect(screen.getByTestId('curiosity-speech')).toHaveAttribute('data-tone', 'correct')
    expect(screen.getByTestId('curiosity-speech')).toHaveAttribute('data-mascot-side', 'end')
    expect(screen.getByText('Curiosidade')).toBeVisible()
    expect(screen.getByText(/Inatel/)).toBeVisible()
    const mascot = screen.getByTestId('curiosity-speech').querySelector('img')
    expect(mascot).toHaveAttribute('alt', '')
    expect(mascot?.getAttribute('src')).toContain('canto')
  })

  it('allows a custom label', () => {
    render(<CuriositySpeech label="Nota local">Texto</CuriositySpeech>)
    expect(screen.getByText('Nota local')).toBeVisible()
  })
})
