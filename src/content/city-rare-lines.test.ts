import { describe, expect, it } from 'vitest'
import manifestJson from './generated/content-manifest.json'
import { contentManifestSchema } from './schema'
import { CITY_RARE_LINES, getCityRareLine } from './city-rare-lines'

const content = contentManifestSchema.parse(manifestJson)

describe('city rare lines', () => {
  it('covers every city in the active manifest with non-empty copy', () => {
    for (const city of content.cities) {
      const line = getCityRareLine(city.id)
      expect(line, city.id).toBeTruthy()
      expect(line!.length).toBeGreaterThan(20)
    }
    expect(Object.keys(CITY_RARE_LINES)).toHaveLength(content.cities.length)
  })
})
