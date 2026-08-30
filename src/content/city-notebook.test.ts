import { describe, expect, it } from 'vitest'
import attributionsJson from './generated/attributions.json'
import manifestJson from './generated/content-manifest.json'
import { cityNotebookEntry } from './city-notebook'
import {
  attributionBundleSchema,
  contentManifestSchema,
  type AttributionBundle,
  type ContentManifest,
} from './schema'

const content = contentManifestSchema.parse(manifestJson)
const attributions = attributionBundleSchema.parse(attributionsJson)

describe('cityNotebookEntry', () => {
  it('resolves the city curiosity and its two catalog images in order', () => {
    const city = content.cities.find((candidate) => candidate.id === 'santa-rita-do-sapucai')
    if (!city) throw new Error('Fixture city is missing')

    const entry = cityNotebookEntry(content, attributions, city.id)

    expect(entry).toMatchObject({
      id: city.id,
      name: city.name,
      curiosity: city.curiosity,
      reasonToVisit: city.reasonToVisit,
      experiences: city.experiences,
      travelProfiles: city.travelProfiles,
      idealStay: city.idealStay,
    })
    expect(entry.nearbyCities).toEqual(city.nearbyCityIds.map((id) => {
      const nearby = content.cities.find((candidate) => candidate.id === id)
      return { id, name: nearby?.name }
    }))
    expect(entry.images.map((image) => image.order)).toEqual([0, 1])
    expect(entry.images.map((image) => image.media.assetId)).toEqual(city.imageIds)
    expect(entry.images.every((image) => image.media.sources.length === 8)).toBe(true)
  })

  it('resolves a future four-image city without changing the current two-image catalog', () => {
    const city = content.cities[0]!
    const firstAsset = content.assets.find((asset) => asset.id === city.imageIds[0])!
    const secondAsset = content.assets.find((asset) => asset.id === city.imageIds[1])!
    const firstAttribution = attributions.attributions.find((entry) => entry.id === firstAsset.attributionId)!
    const secondAttribution = attributions.attributions.find((entry) => entry.id === secondAsset.attributionId)!
    const thirdId = `${city.id}-future-3`
    const fourthId = `${city.id}-future-4`
    const futureContent: ContentManifest = {
      ...content,
      cities: content.cities.map((candidate) => candidate.id === city.id
        ? { ...candidate, imageIds: [...candidate.imageIds, thirdId, fourthId] }
        : candidate),
      assets: [
        ...content.assets,
        { ...firstAsset, id: thirdId, order: 2, attributionId: thirdId },
        { ...secondAsset, id: fourthId, order: 3, attributionId: fourthId },
      ],
    }
    const futureAttributions: AttributionBundle = {
      ...attributions,
      attributions: [
        ...attributions.attributions,
        { ...firstAttribution, id: thirdId },
        { ...secondAttribution, id: fourthId },
      ],
    }

    const entry = cityNotebookEntry(futureContent, futureAttributions, city.id)
    expect(entry.images.map((image) => image.order)).toEqual([0, 1, 2, 3])
    expect(entry.images.map((image) => image.media.assetId)).toEqual(city.imageIds.concat(thirdId, fourthId))
  })

  it('associates each catalog image with its complete attribution', () => {
    const cityId = 'pouso-alegre'
    const city = content.cities.find((candidate) => candidate.id === cityId)
    if (!city) throw new Error('Fixture city is missing')

    const entry = cityNotebookEntry(content, attributions, cityId)

    expect(entry.images.map((image) => image.credit)).toEqual(city.imageIds.map((imageId) => {
      const asset = content.assets.find((candidate) => candidate.id === imageId)
      const attribution = attributions.attributions.find((candidate) => candidate.id === asset?.attributionId)
      if (!attribution) throw new Error(`Fixture attribution is missing: ${imageId}`)
      return {
        title: attribution.title,
        author: attribution.author,
        credit: attribution.credit,
        processing: attribution.processing,
        sourceUrl: attribution.sourceUrl,
        licenseName: attribution.license.name,
        licenseUrl: attribution.license.url,
      }
    }))
  })

  it('uses the editorial landmark as the public caption while preserving the source title', () => {
    const entry = cityNotebookEntry(content, attributions, 'sao-sebastiao-do-rio-verde')
    const bridge = entry.images.find((image) => image.media.assetId === 'sao-sebastiao-do-rio-verde-2')

    expect(bridge?.label).toBe('Ponte metálica')
    expect(bridge?.credit.title).toContain('A ponte caiu^^^ deixe o carro e vá apé')
    expect(cityNotebookEntry(content, attributions, 'lavras').images[1]?.label)
      .toBe('Universidade Federal de Lavras')
  })

  it('does not expose questions, answers, hints, or other cities', () => {
    const entry = cityNotebookEntry(content, attributions, 'santa-rita-do-sapucai')

    expect(Object.keys(entry)).toEqual([
      'id',
      'name',
      'curiosity',
      'reasonToVisit',
      'experiences',
      'travelProfiles',
      'idealStay',
      'nearbyCities',
      'images',
    ])
    expect(JSON.stringify(entry)).not.toContain('"question"')
    expect(JSON.stringify(entry)).not.toContain('"options"')
    expect(JSON.stringify(entry)).not.toContain('"hints"')
    expect(JSON.stringify(entry)).not.toContain('Varginha vai além do ET')
  })

  it('throws a descriptive error when the city does not exist', () => {
    expect(() => cityNotebookEntry(content, attributions, 'cidade-inexistente'))
      .toThrowError('City notebook city not found: cidade-inexistente')
  })

  it('throws a descriptive error when an image attribution is missing', () => {
    const cityId = 'santa-rita-do-sapucai'
    const city = content.cities.find((candidate) => candidate.id === cityId)
    if (!city) throw new Error('Fixture city is missing')
    const firstAsset = content.assets.find((candidate) => candidate.id === city.imageIds[0])
    if (!firstAsset) throw new Error('Fixture asset is missing')
    const missingAttributionBundle: AttributionBundle = {
      ...attributions,
      attributions: attributions.attributions.filter((candidate) => candidate.id !== firstAsset.attributionId),
    }

    expect(() => cityNotebookEntry(content, missingAttributionBundle, cityId))
      .toThrowError(`City notebook attribution not found: city=${cityId}, image=${firstAsset.id}, attribution=${firstAsset.attributionId}`)
  })

  it('throws a descriptive error when a catalog image asset is missing', () => {
    const cityId = 'santa-rita-do-sapucai'
    const city = content.cities.find((candidate) => candidate.id === cityId)
    if (!city) throw new Error('Fixture city is missing')
    const missingImageContent: ContentManifest = {
      ...content,
      assets: content.assets.filter((candidate) => candidate.id !== city.imageIds[0]),
    }

    expect(() => cityNotebookEntry(missingImageContent, attributions, cityId))
      .toThrowError(`City notebook image asset not found: city=${cityId}, image=${city.imageIds[0]}`)
  })
})
