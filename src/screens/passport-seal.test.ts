import { describe, expect, it } from 'vitest'
import { citySealInitials, passportSealLabel } from './passport-seal'

describe('passport seal label', () => {
  it('builds two-letter initials while skipping Portuguese particles', () => {
    expect(citySealInitials('Santa Rita do Sapucaí')).toBe('SR')
    expect(citySealInitials('São Thomé das Letras')).toBe('ST')
    expect(citySealInitials('Pouso Alegre')).toBe('PA')
    expect(citySealInitials('Passa Quatro')).toBe('PQ')
    expect(citySealInitials('Elói Mendes')).toBe('EM')
    expect(citySealInitials('Itajubá')).toBe('IT')
    expect(citySealInitials('Conceição do Rio Verde')).toBe('CR')
  })

  it('only varies the letters per city, not visual rank', () => {
    expect(passportSealLabel('varginha', 'Varginha')).toBe('VA')
    expect(passportSealLabel('passa-quatro', 'Passa Quatro')).toBe('PQ')
    expect(passportSealLabel('pouso-alegre', 'Pouso Alegre')).toBe('PA')
  })
})
