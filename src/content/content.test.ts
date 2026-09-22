import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import attributionsJson from './generated/attributions.json'
import attributionPreviewsJson from './generated/attribution-previews.json'
import manifestJson from './generated/content-manifest.json'
import { currentClueMedia, prefetchNextLikelyClue } from './asset-loader'
import type { ImagePrefetchRequest } from './asset-loader'
import { attributionBundleSchema, contentManifestSchema } from './schema'
import { requiresAssetRegeneration } from '../../scripts/content-pipeline'
import { avifQualityFor } from '../../scripts/content-config'

const manifest = contentManifestSchema.parse(manifestJson)
const attributions = attributionBundleSchema.parse(attributionsJson)

describe('generated MinasGuess content', () => {
  it('preserves the current beta snapshot at 50 cities and 100 images', () => {
    expect(manifest.cities).toHaveLength(50)
    expect(manifest.assets).toHaveLength(100)
    expect(new Set(manifest.cities.map((city) => city.id))).toHaveLength(50)
    expect(new Set(manifest.assets.map((asset) => asset.id))).toHaveLength(manifest.assets.length)
    expect(manifest.cities.every((city) => city.options.length === 4 && new Set(city.options).size === 4 && city.options[city.correctOptionIndex - 1] === city.name && city.distractorCityIds.length >= 4 && new Set(city.distractorCityIds).size === city.distractorCityIds.length && !city.distractorCityIds.includes(city.id) && city.distractorCityIds.every((id) => manifest.cities.some((candidate) => candidate.id === id)) && city.hints.length === 2 && city.imageIds.length >= 2 && city.imageIds.length <= 4 && city.curiosity.length > 0 && city.reasonToVisit.endsWith('.') && city.experiences.length >= 2 && city.experiences.length <= 3 && city.travelProfiles.length >= 1 && city.travelProfiles.length <= 4 && ['bate-volta', 'um-dia', 'fim-de-semana'].includes(city.idealStay) && city.nearbyCityIds.length >= 2 && city.nearbyCityIds.length <= 4 && new Set(city.nearbyCityIds).size === city.nearbyCityIds.length && !city.nearbyCityIds.includes(city.id) && city.nearbyCityIds.every((id) => manifest.cities.some((candidate) => candidate.id === id)))).toBe(true)
    expect(manifest.assets.every((asset) => asset.variants.length === 4)).toBe(true)
    expect(manifest.assets.every((asset) => asset.width === 1290 && asset.height === 1006)).toBe(true)
  })

  it('keeps two-to-four city images in contiguous order without Construct runtime keys', () => {
    for (const city of manifest.cities) {
      const orderedAssets = city.imageIds.map((id) => manifest.assets.find((asset) => asset.id === id))
      expect(orderedAssets.map((asset) => asset?.order)).toEqual(city.imageIds.map((_, order) => order))
    }

    const keys = collectKeys({ manifest, attributions })
    expect([...keys].some((key) => /^(sprite|animation|frame|sid|objecttype|construct)$/i.test(key))).toBe(false)
  })

  it('carries the oracle curiosity into the derived editorial manifest', () => {
    expect(manifest.cities.find((city) => city.id === 'santa-rita-do-sapucai')?.curiosity).toContain('Santuário de Santa Rita de Cássia')
    expect(manifest.cities.every((city) => city.curiosity.trim().length > 0)).toBe(true)
  })

  it('carries concise tourism metadata for every city', () => {
    expect(manifest.schemaVersion).toBe(2)
    expect(manifest.cities.every((city) => city.reasonToVisit.trim().length > 0 && city.experiences.every((experience) => experience.trim().length > 0) && city.travelProfiles.every((profile) => profile.trim().length > 0))).toBe(true)
    expect(manifest.cities.find((city) => city.id === 'capitolio')).toMatchObject({
      idealStay: 'fim-de-semana',
      nearbyCityIds: expect.arrayContaining(['guape', 'passos']),
    })
  })

  it('keeps a reviewable attribution entry for every published asset', () => {
    expect(attributions.attributions).toHaveLength(manifest.assets.length)
    expect(attributions.attributions.every((entry) => entry.landmark && entry.author && entry.credit && entry.processing && entry.license.name && entry.license.terms)).toBe(true)
    expect(attributions.attributions.every((entry) => entry.license.url?.startsWith('https://'))).toBe(true)
    expect(attributions.attributions.every((entry) => {
      const open = entry.sourceUrl.startsWith('https://commons.wikimedia.org/wiki/File:')
        || entry.sourceUrl.startsWith('https://www.flickr.com/photos/')
      const team = entry.sourceUrl.startsWith('https://github.com/FariaDev/MinasGuess/')
        && entry.imageUrl.startsWith('https://github.com/FariaDev/MinasGuess/')
      return open || team
    })).toBe(true)
    expect(attributions.attributions.every((entry) => !entry.credit.toLowerCase().includes('all rights reserved') && !entry.license.terms.toLowerCase().includes('all rights reserved'))).toBe(true)
    expect(attributions.attributions.find((entry) => entry.id === 'santa-rita-do-sapucai-2')?.sourceUrl).toBe('https://www.flickr.com/photos/foradoeixo/12087509235/')
  })

  it('keeps a compact preview credit indexed by every image id', () => {
    const assetIds = new Set(manifest.assets.map((asset) => asset.id))
    expect(Object.keys(attributionPreviewsJson)).toHaveLength(manifest.assets.length)
    expect(Object.keys(attributionPreviewsJson).every((id) => assetIds.has(id))).toBe(true)
    for (const preview of Object.values(attributionPreviewsJson)) {
      expect(Object.keys(preview).sort()).toEqual(['licenseName', 'licenseUrl', 'sourceUrl'])
      expect(preview.sourceUrl).toMatch(/^https:\/\//)
      expect(preview.licenseName.length).toBeGreaterThan(0)
      expect(preview.licenseUrl).toMatch(/^https:\/\//)
    }
  })

  it('returns the current clue and prefetches the planned next clue', () => {
    const city = manifest.cities[0]
    if (!city) throw new Error('Fixture city is missing')
    const current = currentClueMedia(manifest, city.id)
    const preloaded: ImagePrefetchRequest[] = []

    prefetchNextLikelyClue(manifest, city.id, { preload: (request) => preloaded.push(request) })
    prefetchNextLikelyClue(manifest, city.id, { preload: (request) => preloaded.push(request) }, 1)

    expect(current.sources).toHaveLength(8)
    expect(current.fallback).toContain(`/content/images/${city.imageIds[0]}/fallback.jpg`)
    expect(preloaded).toEqual(city.imageIds.slice(0, 2).map((imageId) => ({
      src: expect.stringContaining(`/content/images/${imageId}/1280.avif`),
      srcSet: expect.stringMatching(new RegExp(`${imageId}/480\\.avif 480w, .+${imageId}/720\\.avif 720w, .+${imageId}/960\\.avif 960w, .+${imageId}/1280\\.avif 1280w`)),
      sizes: '(max-width: 62rem) 100vw, 70vw',
    })))
  })

  it('records the SHA-256 of fallback bytes, not a decoded string', async () => {
    const asset = manifest.assets[0]
    if (!asset) throw new Error('Fixture asset is missing')
    const fallbackPath = resolve(process.cwd(), 'public', asset.fallback.src.slice(1))
    const digest = createHash('sha256').update(await readFile(fallbackPath)).digest('hex')

    expect(digest).toBe(asset.fallback.integrity)
  })

  it('regenerates stale generated output instead of accepting a new marker', () => {
    expect(requiresAssetRegeneration(false, false)).toBe(true)
    expect(requiresAssetRegeneration(false, true)).toBe(false)
    expect(requiresAssetRegeneration(true, false)).toBe(false)
  })

  it('encodes Home gallery AVIF at the delivery budget and compresses only 480px gameplay photos', () => {
    expect(avifQualityFor('caxambu-1', 480)).toBe(46)
    expect(avifQualityFor('caxambu-1', 720)).toBe(46)
    expect(avifQualityFor('lambari-2', 480)).toBe(48)
    expect(avifQualityFor('lambari-2', 720)).toBe(55)
  })
})

function collectKeys(value: unknown, keys = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    value.forEach((item) => collectKeys(item, keys))
    return keys
  }
  if (!value || typeof value !== 'object') return keys
  for (const [key, child] of Object.entries(value)) {
    keys.add(key)
    collectKeys(child, keys)
  }
  return keys
}
