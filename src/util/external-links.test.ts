import { describe, expect, it } from 'vitest'
import { CONTACT_EMAIL, cityLearnMoreUrl, contactMailto } from './external-links'

describe('contactMailto', () => {
  it('uses the public contact address with a default subject', () => {
    expect(CONTACT_EMAIL).toBe('fariadev147@hotmail.com')
    expect(contactMailto()).toBe(
      `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('MinasGuess — contato')}`,
    )
  })

  it('accepts a custom subject and strips empty subjects', () => {
    expect(contactMailto('Bug no Quiz')).toContain('subject=Bug%20no%20Quiz')
    expect(contactMailto('   ')).toBe(`mailto:${CONTACT_EMAIL}`)
  })
})

describe('cityLearnMoreUrl', () => {
  it('builds a Portuguese Wikipedia search for the city in Minas Gerais', () => {
    const url = cityLearnMoreUrl('Varginha')
    expect(url.startsWith('https://pt.wikipedia.org/wiki/Special:Search?')).toBe(true)
    const parsed = new URL(url)
    expect(parsed.searchParams.get('search')).toBe('Varginha Minas Gerais')
    expect(parsed.searchParams.get('go')).toBe('Go')
  })

  it('normalizes extra whitespace in the city name', () => {
    const url = cityLearnMoreUrl('  São  Lourenço  ')
    expect(new URL(url).searchParams.get('search')).toBe('São Lourenço Minas Gerais')
  })
})
