import { describe, expect, it } from 'vitest'
import manifestJson from './generated/content-manifest.json'
import { hasCityGuide, SANTA_RITA_GUIDE_SCREEN } from './city-guides'
import { cityGuideFor, SANTA_RITA_GUIDE, type CityGuide } from './santa-rita-guide'

const HOUR_PATTERN = /(?:\b\d{1,2}\s*(?:h|:)\s*\d{2}\b)|(?:\b\d{1,2}\s*h\b)/i

function guideText(guide: CityGuide): string {
  return [
    guide.title,
    guide.standfirst,
    guide.accessNote,
    guide.review.title,
    guide.review.text,
    ...guide.experiences.flatMap((experience) => [
      experience.title,
      experience.place,
      experience.proposal,
      experience.confirm,
      ...experience.combine,
    ]),
  ].join('\n')
}

describe('public city guide', () => {
  it('keeps between three and five experiences for the curated city', () => {
    expect(SANTA_RITA_GUIDE.experiences.length).toBeGreaterThanOrEqual(3)
    expect(SANTA_RITA_GUIDE.experiences.length).toBeLessThanOrEqual(5)
    expect(new Set(SANTA_RITA_GUIDE.experiences.map((experience) => experience.id)).size)
      .toBe(SANTA_RITA_GUIDE.experiences.length)
  })

  it('names a real city of the manifest and matches the guide registry', () => {
    const city = manifestJson.cities.find((candidate) => candidate.id === SANTA_RITA_GUIDE.cityId)
    expect(city?.name).toBe(SANTA_RITA_GUIDE.cityName)
    expect(hasCityGuide(SANTA_RITA_GUIDE.cityId)).toBe(true)
    expect(cityGuideFor(SANTA_RITA_GUIDE.cityId)).toBe(SANTA_RITA_GUIDE)
    expect(cityGuideFor('varginha')).toBeNull()
    expect(SANTA_RITA_GUIDE_SCREEN).toBe('santa-rita')
  })

  it('sources every experience in official or primary pages over https', () => {
    for (const experience of SANTA_RITA_GUIDE.experiences) {
      expect(experience.sources.length, experience.id).toBeGreaterThanOrEqual(1)
      expect(experience.sources.some((source) => source.kind === 'oficial'), experience.id).toBe(true)
      for (const source of experience.sources) {
        expect(source.url.startsWith('https://'), `${experience.id}:${source.id}`).toBe(true)
        expect(source.publisher.length, source.id).toBeGreaterThan(0)
        expect(source.page.length, source.id).toBeGreaterThan(0)
      }
    }
  })

  it('never publishes opening hours, keeping the visitor pointed at the official channel', () => {
    expect(guideText(SANTA_RITA_GUIDE)).not.toMatch(HOUR_PATTERN)
    expect(SANTA_RITA_GUIDE.accessNote).toMatch(/canais oficiais/i)
    for (const experience of SANTA_RITA_GUIDE.experiences) {
      expect(experience.confirm.length, experience.id).toBeGreaterThan(0)
    }
  })

  it('points every source at the publisher the guide names', () => {
    // Municipal, state, federal, diocesan and institutional pages only: the
    // guide must not send the visitor to a third-party listing.
    const allowedHosts = ['pmsrs.mg.gov.br', 'arquidiocesepa.org.br', 'inatel.br', 'museus.gov.br', 'gov.br']
    for (const experience of SANTA_RITA_GUIDE.experiences) {
      for (const source of experience.sources) {
        const url = new URL(source.url)
        const allowed = allowedHosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))
        expect(allowed, `${experience.id}:${source.id} → ${source.url}`).toBe(true)
      }
    }
  })

  it('never sends the reader to the sanctuary of another municipality', () => {
    const sources = SANTA_RITA_GUIDE.experiences.flatMap((experience) => experience.sources)
    // santuariocassia.com.br is the sanctuary of Cássia, MG, not of Santa Rita
    // do Sapucaí; the parish of this city is documented by the Archdiocese.
    expect(sources.some((source) => source.url.includes('santuariocassia'))).toBe(false)
    const sanctuary = sources.find((source) => source.id === 'arquidiocese-santuario-santa-rita')
    expect(sanctuary?.url).toContain('arquidiocesepa.org.br/arquidiocese/paroquias/')
    expect(sanctuary?.page).toMatch(/Santa Rita do Sapucaí/)
    const praça = SANTA_RITA_GUIDE.experiences.find((experience) => experience.id === 'praca-e-santuario')
    expect(praça?.sources.map((source) => source.id)).toContain('arquidiocese-santuario-santa-rita')
    expect(praça?.place).toMatch(/Praça Santa Rita/)
  })

  it('declares the selection as an initial curation under editorial review', () => {
    expect(SANTA_RITA_GUIDE.review.title).toMatch(/revisão pendente/i)
    expect(SANTA_RITA_GUIDE.review.text).toMatch(/revisão editorial/i)
    expect(SANTA_RITA_GUIDE.review.text).toMatch(/não é recomendação pessoal/i)
    expect(SANTA_RITA_GUIDE.curatedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})
