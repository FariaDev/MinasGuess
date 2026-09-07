import { createHash } from 'node:crypto'
import { access, mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises'
import { constants } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import sharp, { type Metadata } from 'sharp'
import {
  attributionBundleSchema,
  contentManifestSchema,
  travelProfileSchema,
  type AttributionBundle,
  type AttributionPreviews,
  type ContentManifest,
} from '../src/content/schema'
import { THEMATIC_ROUTES, type ThematicRouteId } from '../src/game-core/thematic-routes'
import type { LandingManifest } from '../src/content/landing-manifest'
import {
  AVIF_EFFORT,
  AVIF_QUALITY,
  FALLBACK_QUALITY,
  FALLBACK_WIDTH,
  VARIANT_WIDTHS,
  WEBP_QUALITY,
  ROUTE_GALLERY_ASSET_IDS,
  ROUTE_GALLERY_AVIF_QUALITY,
  ROUTE_GALLERY_WEBP_QUALITY,
  avifQualityFor,
  webpQualityFor,
} from './content-config'

type EncoderSettings = {
  avif: Record<string, number>
  webp: Record<string, number>
  jpeg: { width: number; quality: number }
  avifEffort: number
}

const WEB_ROOT = resolve(import.meta.dirname, '..')
const PROJECT_ROOT = resolve(WEB_ROOT, 'source')
const MANIFEST_PATH = resolve(WEB_ROOT, 'src/content/generated/content-manifest.json')
const ATTRIBUTIONS_PATH = resolve(WEB_ROOT, 'src/content/generated/attributions.json')
const ATTRIBUTION_PREVIEWS_PATH = resolve(WEB_ROOT, 'src/content/generated/attribution-previews.json')
const LANDING_MANIFEST_PATH = resolve(WEB_ROOT, 'src/content/generated/landing-manifest.json')
const PUBLIC_ROOT = resolve(WEB_ROOT, 'public')
const IMAGE_ROOT = resolve(PUBLIC_ROOT, 'content/images')
const FORBIDDEN_RUNTIME_KEY = /^(?:sprite|animation|frame|sid|objecttype|construct)$/i
const CITY_COUNT = 50
const MIN_IMAGES_PER_CITY = 2
const MAX_IMAGES_PER_CITY = 4
const HINT_COUNT = 2
const SOURCE_WIDTH = 1290
const SOURCE_HEIGHT = 1006
const ALLOWED_SOURCE_TYPES = new Set(['wikimedia-commons', 'flickr', 'team-submission'])
const ALLOWED_LICENSES = new Set([
  'Public domain',
  'CC0',
  'CC BY 2.0',
  'CC BY 3.0',
  'CC BY 4.0',
  'CC BY-SA 2.0',
  'CC BY-SA 2.5',
  'CC BY-SA 3.0',
  'CC BY-SA 4.0',
  'Authorized original',
])

type RawImage = { sprite?: unknown; frame?: unknown }
type RawRound = {
  id?: unknown
  cidadeCorreta?: unknown
  curiosidade?: unknown
  reasonToVisit?: unknown
  experiences?: unknown
  travelProfiles?: unknown
  idealStay?: unknown
  nearbyCityIds?: unknown
  pergunta?: unknown
  opcoes?: unknown
  distractorCityIds?: unknown
  indiceCorreto?: unknown
  dicas?: unknown
  imagens?: unknown
}
type RawSource = {
  id?: unknown
  cityId?: unknown
  city?: unknown
  landmark?: unknown
  title?: unknown
  sourceUrl?: unknown
  imageUrl?: unknown
  author?: unknown
  artist?: unknown
  credit?: unknown
  licenseShortName?: unknown
  licenseUrl?: unknown
  usageTerms?: unknown
  attributionRequired?: unknown
  sourceType?: unknown
  copyrightRisk?: unknown
  processing?: unknown
  spriteFile?: unknown
  width?: unknown
  height?: unknown
  mime?: unknown
}

type Input = { rounds: RawRound[]; sources: RawSource[]; sourceDigest: string }

export async function generateContent({ check }: { check: boolean }): Promise<void> {
  const input = await readInput()
  const expectedFiles = new Set<string>()
  const assets: ContentManifest['assets'] = []
  const cities: ContentManifest['cities'] = []
  const attributions: AttributionBundle['attributions'] = []
  const activeCityIds = new Set(input.rounds.map((round) => requiredString(round.id, 'round id')))
  const sourceByFile = new Map(input.sources.map((source) => [requiredString(source.spriteFile, 'spriteFile'), source]))

  for (const rawRound of input.rounds) {
    const cityId = requiredString(rawRound.id, 'round id')
    const images = requiredArray<RawImage>(rawRound.imagens, `images for ${cityId}`)
    if (images.length < MIN_IMAGES_PER_CITY || images.length > MAX_IMAGES_PER_CITY) {
      throw new Error(`Expected ${MIN_IMAGES_PER_CITY}-${MAX_IMAGES_PER_CITY} active images for ${cityId}`)
    }

    const imageIds: string[] = []
    for (const [order, rawImage] of images.entries()) {
      const source = sourceByFile.get(sourceFileFor(rawImage))
      if (!source) throw new Error(`No licensed source mapping for ${cityId} image ${order + 1}`)
      if (requiredString(source.cityId, 'source cityId') !== cityId) {
        throw new Error(`Source city mismatch for ${cityId} image ${order + 1}`)
      }
      assertSourceRights(source, cityId, order)

      const assetId = requiredString(source.id, 'source id')
      const originalPath = resolve(PROJECT_ROOT, requiredString(source.spriteFile, 'source file'))
      await fileExists(originalPath, `Missing active original image: ${originalPath}`)
      const width = requiredPositiveInteger(source.width, 'source width')
      const height = requiredPositiveInteger(source.height, 'source height')
      await validateSourceImage(originalPath, source, assetId)
      const assetDirectory = resolve(IMAGE_ROOT, assetId)
      const sourceMarker = resolve(assetDirectory, '.source-sha256')
      const variants: ContentManifest['assets'][number]['variants'] = []
      const outputFiles = VARIANT_WIDTHS.flatMap((variantWidth) => [
        resolve(assetDirectory, `${variantWidth}.avif`),
        resolve(assetDirectory, `${variantWidth}.webp`),
      ])
      const fallbackFile = resolve(assetDirectory, 'fallback.jpg')
      const sourceHash = await sha256File(originalPath)
      const encoder = encoderSettingsFor(assetId)
      const expectedMarker = serializeEncoderMarker(sourceHash, encoder)
      outputFiles.forEach((path) => expectedFiles.add(path))
      expectedFiles.add(fallbackFile)
      expectedFiles.add(sourceMarker)
      const outputsPresent = await everyFileExists([...outputFiles, fallbackFile])
      const markerMatches = outputsPresent && await markerMatchesExpected(sourceMarker, expectedMarker)

      if (check && !markerMatches) {
        throw new Error(`Generated variants are stale for ${assetId}; run npm run content:generate`)
      }
      if (requiresAssetRegeneration(check, markerMatches)) {
        await mkdir(assetDirectory, { recursive: true })
        const previous = await readEncoderMarker(sourceMarker)
        const sourceChanged = !previous || previous.sourceSha256 !== sourceHash
        const previousEncoder = !sourceChanged ? (previous.encoder ?? legacyEncoderSettings(assetId)) : null
        for (const variantWidth of VARIANT_WIDTHS) {
          const avifQuality = avifQualityFor(assetId, variantWidth)
          const webpQuality = webpQualityFor(assetId)
          if (sourceChanged || previousEncoder?.avif[String(variantWidth)] !== avifQuality) {
            await sharp(originalPath).rotate().resize({ width: variantWidth, withoutEnlargement: true }).avif({ quality: avifQuality, effort: AVIF_EFFORT }).toFile(resolve(assetDirectory, `${variantWidth}.avif`))
          }
          if (sourceChanged || previousEncoder?.webp[String(variantWidth)] !== webpQuality) {
            await sharp(originalPath).rotate().resize({ width: variantWidth, withoutEnlargement: true }).webp({ quality: webpQuality }).toFile(resolve(assetDirectory, `${variantWidth}.webp`))
          }
        }
        if (sourceChanged || previousEncoder?.jpeg.width !== FALLBACK_WIDTH || previousEncoder?.jpeg.quality !== FALLBACK_QUALITY) {
          await sharp(originalPath).rotate().resize({ width: FALLBACK_WIDTH, withoutEnlargement: true }).jpeg({ quality: FALLBACK_QUALITY, mozjpeg: true }).toFile(fallbackFile)
        }
        await writeFile(sourceMarker, expectedMarker)
      }

      for (const variantWidth of VARIANT_WIDTHS) {
        const avifFile = resolve(assetDirectory, `${variantWidth}.avif`)
        const webpFile = resolve(assetDirectory, `${variantWidth}.webp`)
        const avifRoute = publicRoute(avifFile)
        const webpRoute = publicRoute(webpFile)
        await fileExists(avifFile, `Missing AVIF variant: ${avifRoute}`)
        await fileExists(webpFile, `Missing WebP variant: ${webpRoute}`)
        const expectedHeight = Math.round(SOURCE_HEIGHT * variantWidth / SOURCE_WIDTH)
        await validateGeneratedImage(avifFile, assetId, 'heif', variantWidth, expectedHeight)
        await validateGeneratedImage(webpFile, assetId, 'webp', variantWidth, expectedHeight)
        variants.push({
          width: variantWidth,
          avif: avifRoute,
          webp: webpRoute,
          bytes: { avif: (await stat(avifFile)).size, webp: (await stat(webpFile)).size },
          integrity: { avif: await sha256File(avifFile), webp: await sha256File(webpFile) },
        })
      }

      await fileExists(fallbackFile, `Missing JPEG fallback: ${publicRoute(fallbackFile)}`)
      await validateGeneratedImage(
        fallbackFile,
        assetId,
        'jpeg',
        FALLBACK_WIDTH,
        Math.round(SOURCE_HEIGHT * FALLBACK_WIDTH / SOURCE_WIDTH),
      )

      assets.push({
        id: assetId,
        cityId,
        order,
        width,
        height,
        alt: 'Fotografia usada como pista de uma cidade mineira.',
        dominantColor: await dominantColorFor(originalPath),
        variants,
        fallback: { src: publicRoute(fallbackFile), width: FALLBACK_WIDTH, bytes: (await stat(fallbackFile)).size, integrity: await sha256File(fallbackFile) },
        attributionId: assetId,
      })
      imageIds.push(assetId)
      attributions.push(attributionFor(source, assetId, cityId))
    }

    const cityName = requiredString(rawRound.cidadeCorreta, `city name for ${cityId}`)
    const options = requiredStringArray(rawRound.opcoes, `options for ${cityId}`, 4)
    const distractorCityIds = requiredStringArray(rawRound.distractorCityIds, `distractor pool for ${cityId}`)
    const correctOptionIndex = requiredPositiveInteger(rawRound.indiceCorreto, `correct option for ${cityId}`)
    const hints = requiredStringArray(rawRound.dicas, `hints for ${cityId}`, HINT_COUNT)
    assertEditorialRound(cityId, cityName, options, correctOptionIndex, hints)
    assertDistractorPool(cityId, distractorCityIds, activeCityIds)

    const reasonToVisit = requiredString(rawRound.reasonToVisit, `reason to visit for ${cityId}`)
    const experiences = requiredStringArray(rawRound.experiences, `experiences for ${cityId}`)
    const travelProfiles = travelProfileSchema.array().parse(requiredStringArray(rawRound.travelProfiles, `travel profiles for ${cityId}`))
    const idealStay = requiredString(rawRound.idealStay, `ideal stay for ${cityId}`)
    const nearbyCityIds = requiredStringArray(rawRound.nearbyCityIds, `nearby cities for ${cityId}`)
    assertTourismMetadata(cityId, reasonToVisit, experiences, travelProfiles, idealStay, nearbyCityIds, activeCityIds)

    cities.push({
      id: cityId,
      name: cityName,
      question: requiredString(rawRound.pergunta, `question for ${cityId}`),
      curiosity: requiredString(rawRound.curiosidade, `curiosity for ${cityId}`),
      reasonToVisit,
      experiences,
      travelProfiles,
      idealStay: idealStay as 'bate-volta' | 'um-dia' | 'fim-de-semana',
      nearbyCityIds,
      options,
      distractorCityIds,
      correctOptionIndex,
      hints,
      imageIds,
    })
  }

  const manifest = contentManifestSchema.parse({ schemaVersion: 2, sourceDigest: input.sourceDigest, cities, assets })
  const attributionBundle = attributionBundleSchema.parse({ schemaVersion: 1, sourceDigest: input.sourceDigest, attributions })
  assertRuntimeContract(manifest, attributionBundle)
  const attributionPreviews = createAttributionPreviews(attributionBundle)
  const landingManifest = createLandingManifest(manifest)
  await assertExactGeneratedTree(expectedFiles)
  await writeOrCheck(MANIFEST_PATH, manifest, check)
  await writeOrCheck(ATTRIBUTIONS_PATH, attributionBundle, check)
  await writeOrCheck(ATTRIBUTION_PREVIEWS_PATH, attributionPreviews, check)
  await writeOrCheck(LANDING_MANIFEST_PATH, landingManifest, check)

  console.log(`CONTENT_${check ? 'CHECK' : 'GENERATE'}_OK cities=${manifest.cities.length} assets=${manifest.assets.length} variants=${manifest.assets.length * VARIANT_WIDTHS.length * 2} fallback=${manifest.assets.length} quality=${manifest.assets.length} rights=${attributionBundle.attributions.length}`)
}

function createLandingManifest(manifest: ContentManifest): LandingManifest {
  const assetAt = (cityId: string, imageIndex: number) => {
    const city = manifest.cities.find((candidate) => candidate.id === cityId)
    const asset = manifest.assets.find((candidate) => candidate.id === city?.imageIds[imageIndex])
    if (!asset) throw new Error(`Missing landing asset for ${cityId}/${imageIndex}`)
    return asset
  }
  const cityName = (cityId: string) => manifest.cities.find((candidate) => candidate.id === cityId)?.name ?? cityId
  const routeSelection: Readonly<Record<ThematicRouteId, readonly [string, number]>> = {
    aguas: ['caxambu', 0],
    'serras-e-cachoeiras': ['goncalves', 0],
    historia: ['passa-quatro', 0],
    'sabores-e-cafe': ['conceicao-dos-ouros', 1],
    furnas: ['capitolio', 0],
  }
  return {
    schemaVersion: 1,
    sourceDigest: manifest.sourceDigest,
    clues: [
      assetAt('pocos-de-caldas', 0),
      assetAt('pocos-de-caldas', 1),
      assetAt('capitolio', 0),
      assetAt('sao-thome-das-letras', 0),
    ],
    routePreviews: THEMATIC_ROUTES.map((route) => {
      const [featuredCityId, imageIndex] = routeSelection[route.id]
      return {
        routeId: route.id,
        asset: assetAt(featuredCityId, imageIndex),
        featuredCity: cityName(featuredCityId),
        cityNames: [featuredCityId, ...route.cityIds.filter((id) => id !== featuredCityId)].slice(0, 4).map(cityName),
      }
    }),
  }
}

async function dominantColorFor(path: string): Promise<string> {
  const { data } = await sharp(path).rotate().resize(1, 1, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  return `#${[data[0], data[1], data[2]].map((channel) => (channel ?? 0).toString(16).padStart(2, '0')).join('')}`
}

export function createAttributionPreviews(bundle: AttributionBundle): AttributionPreviews {
  const previews: Record<string, AttributionPreviews[string]> = {}
  for (const attribution of bundle.attributions) {
    if (!attribution.license.url) {
      throw new Error(`Every attribution preview requires a license URL: ${attribution.id}`)
    }
    previews[attribution.id] = {
      sourceUrl: attribution.sourceUrl,
      licenseName: attribution.license.name,
      licenseUrl: attribution.license.url,
    }
  }
  return previews
}

async function readInput(): Promise<Input> {
  const roundsPath = resolve(PROJECT_ROOT, 'files/classic_rounds.json')
  const sourcesPath = resolve(PROJECT_ROOT, 'assets/city_images/sources.json')
  const [roundsText, sourcesText] = await Promise.all([readFile(roundsPath, 'utf8'), readFile(sourcesPath, 'utf8')])
  const parsedRounds = JSON.parse(roundsText) as { classicModeRounds?: unknown }
  const parsedSources = JSON.parse(sourcesText) as unknown
  const rounds = requiredArray<RawRound>(parsedRounds.classicModeRounds, 'classicModeRounds')
  const sources = requiredArray<RawSource>(parsedSources, 'image sources')
  const activeImageCount = rounds.reduce((total, round) => total
    + requiredArray<RawImage>(round.imagens, `images for ${requiredString(round.id, 'round id')}`).length, 0)
  if (rounds.length !== CITY_COUNT || sources.length !== activeImageCount) {
    throw new Error(`Expected ${CITY_COUNT} rounds and ${activeImageCount} sources, received ${rounds.length} and ${sources.length}`)
  }
  return { rounds, sources, sourceDigest: sha256(`${roundsText}\n${sourcesText}`) }
}

function sourceFileFor(image: RawImage): string {
  const sprite = requiredString(image.sprite, 'image sprite')
  const frame = requiredPositiveInteger(Number(image.frame) + 1, 'image frame plus one') - 1
  return `images/${sprite.toLowerCase()}-animation 1-${String(frame).padStart(3, '0')}.png`
}

function assertSourceRights(source: RawSource, cityId: string, order: number): void {
  const label = `${cityId} image ${order + 1}`
  const sourceType = requiredString(source.sourceType, `${label} source type`)
  if (!ALLOWED_SOURCE_TYPES.has(sourceType)) throw new Error(`Unsupported source type for ${label}: ${sourceType}`)

  const licenseName = requiredString(source.licenseShortName, `${label} license`)
  if (!ALLOWED_LICENSES.has(licenseName)) throw new Error(`License is not approved for ${label}: ${licenseName}`)
  if (sourceType === 'team-submission' && licenseName !== 'Authorized original') {
    throw new Error(`Team-submission must use Authorized original for ${label}`)
  }
  if (licenseName === 'Authorized original' && sourceType !== 'team-submission') {
    throw new Error(`Authorized original is only valid on team-submission for ${label}`)
  }
  const rightsText = [source.title, source.author, source.artist, source.credit, source.sourceUrl, source.imageUrl, source.usageTerms, source.licenseShortName].filter((value) => typeof value === 'string').join(' ')
  if (/all\s+rights\s+reserved|\bNC\b|\bND\b/i.test(rightsText)) throw new Error(`Blocked rights statement for ${label}`)
  if (source.copyrightRisk !== 'low') throw new Error(`Expected low copyright risk for ${label}`)
  if (typeof source.attributionRequired !== 'boolean') throw new Error(`Expected attributionRequired boolean for ${label}`)
  if (requiredString(source.mime, `${label} MIME`) !== 'image/png') throw new Error(`Active originals must be PNG for ${label}`)
  requiredString(source.title, `${label} source title`)
  requiredString(source.author ?? source.artist, `${label} source author`)
  requiredString(source.credit, `${label} credit/evidence`)
  requiredString(source.usageTerms, `${label} license terms`)
  const processingRecord = requiredString(source.processing, `${label} processing record`)
  if (/\b(?:Downloaded|Restored|cropped|converted|Replaces|upscale|source image|live crop|team-submission)\b/i.test(processingRecord)) {
    throw new Error(`Processing record must be written in Portuguese for ${label}`)
  }

  const sourceUrl = requiredUrl(source.sourceUrl, `${label} source URL`)
  const imageUrl = requiredUrl(source.imageUrl, `${label} image URL`)
  const sourceHost = new URL(sourceUrl).hostname.toLowerCase()
  const imageHost = new URL(imageUrl).hostname.toLowerCase()
  if (sourceType === 'wikimedia-commons' && sourceHost !== 'commons.wikimedia.org') {
    throw new Error(`Wikimedia source URL must point to Commons for ${label}`)
  }
  if (sourceType === 'flickr' && !sourceHost.endsWith('flickr.com')) {
    throw new Error(`Flickr source URL must point to Flickr for ${label}`)
  }
  if (sourceType === 'team-submission' && !isProjectRepoUrl(sourceUrl)) {
    throw new Error(`Team-submission source URL must point to FariaDev/MinasGuess for ${label}`)
  }
  if (sourceType === 'wikimedia-commons' && imageHost !== 'upload.wikimedia.org') {
    throw new Error(`Wikimedia image URL must point to upload.wikimedia.org for ${label}`)
  }
  if (sourceType === 'flickr' && !imageHost.endsWith('flickr.com')) {
    throw new Error(`Flickr image URL must point to Flickr for ${label}`)
  }
  if (sourceType === 'team-submission' && !isProjectRepoUrl(imageUrl)) {
    throw new Error(`Team-submission image URL must point to FariaDev/MinasGuess for ${label}`)
  }
  const licenseUrl = requiredUrl(source.licenseUrl, `${label} license URL`)
  if (sourceType === 'team-submission' && !isProjectRepoUrl(licenseUrl)) {
    throw new Error(`Team-submission license URL must point to FariaDev/MinasGuess for ${label}`)
  }
}

function isProjectRepoUrl(url: string): boolean {
  const parsed = new URL(url)
  const host = parsed.hostname.toLowerCase()
  const path = parsed.pathname.toLowerCase()
  return (host === 'github.com' || host === 'raw.githubusercontent.com')
    && path.startsWith('/fariadev/minasguess/')
}

async function validateSourceImage(path: string, source: RawSource, assetId: string): Promise<void> {
  const metadata = await readSourceMetadata(path, assetId)

  const declaredWidth = requiredPositiveInteger(source.width, `${assetId} source width`)
  const declaredHeight = requiredPositiveInteger(source.height, `${assetId} source height`)
  if (metadata.format !== 'png' || metadata.width !== SOURCE_WIDTH || metadata.height !== SOURCE_HEIGHT) {
    throw new Error(`Source image ${assetId} must be a real ${SOURCE_WIDTH}x${SOURCE_HEIGHT} PNG; found ${metadata.format ?? 'unknown'} ${metadata.width ?? '?'}x${metadata.height ?? '?'}`)
  }
  if (declaredWidth !== metadata.width || declaredHeight !== metadata.height) {
    throw new Error(`Declared dimensions do not match source image ${assetId}: declared ${declaredWidth}x${declaredHeight}, actual ${metadata.width}x${metadata.height}`)
  }
  if (metadata.depth !== 'uchar' || metadata.bitsPerSample !== 8 || metadata.space !== 'srgb' || metadata.channels !== 3) {
    throw new Error(`Source image ${assetId} must be 8-bit sRGB RGB; found depth=${metadata.depth ?? 'unknown'} bits=${metadata.bitsPerSample ?? '?'} space=${metadata.space ?? 'unknown'} channels=${metadata.channels ?? '?'}`)
  }
}

async function readSourceMetadata(path: string, assetId: string) {
  try {
    return await sharp(path).metadata()
  } catch (error) {
    throw new Error(`Unable to decode source image ${assetId}: ${error instanceof Error ? error.message : String(error)}`)
  }
}

async function validateGeneratedImage(
  path: string,
  assetId: string,
  expectedFormat: 'heif' | 'webp' | 'jpeg',
  expectedWidth: number,
  expectedHeight: number,
): Promise<void> {
  let metadata: Metadata
  try {
    metadata = await sharp(path).metadata()
  } catch (error) {
    throw new Error(`Unable to decode generated image for ${assetId}: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (metadata.format !== expectedFormat || metadata.width !== expectedWidth || metadata.height !== expectedHeight) {
    throw new Error(`Generated image for ${assetId} must be ${expectedFormat} ${expectedWidth}x${expectedHeight}; found ${metadata.format ?? 'unknown'} ${metadata.width ?? '?'}x${metadata.height ?? '?'}`)
  }
  if (metadata.depth !== 'uchar' || metadata.space !== 'srgb' || metadata.channels !== 3 || metadata.hasAlpha) {
    throw new Error(`Generated image for ${assetId} must be 8-bit sRGB RGB; found depth=${metadata.depth ?? 'unknown'} space=${metadata.space ?? 'unknown'} channels=${metadata.channels ?? '?'} alpha=${metadata.hasAlpha ?? 'unknown'}`)
  }
  if (metadata.bitsPerSample !== undefined && metadata.bitsPerSample !== 8) {
    throw new Error(`Generated image for ${assetId} must use 8 bits per sample; found ${metadata.bitsPerSample}`)
  }
}

function attributionFor(source: RawSource, assetId: string, cityId: string): AttributionBundle['attributions'][number] {
  return {
    id: assetId,
    cityId,
    city: requiredString(source.city, 'source city'),
    landmark: requiredString(source.landmark, 'source landmark'),
    title: requiredString(source.title, 'source title'),
    sourceUrl: requiredString(source.sourceUrl, 'source URL'),
    imageUrl: requiredString(source.imageUrl, 'image URL'),
    author: requiredFirstString([source.author, source.artist], 'source author'),
    credit: requiredString(source.credit, 'source credit'),
    processing: requiredString(source.processing, 'source processing record'),
    license: {
      name: requiredString(source.licenseShortName, 'license name'),
      url: optionalUrl(source.licenseUrl),
      terms: requiredString(source.usageTerms, 'license terms'),
      attributionRequired: source.attributionRequired === true,
    },
  }
}

function assertRuntimeContract(manifest: ContentManifest, attributions: AttributionBundle): void {
  if (new Set(manifest.cities.map((city) => city.id)).size !== CITY_COUNT) throw new Error('City IDs must be unique')
  if (new Set(manifest.assets.map((asset) => asset.id)).size !== manifest.assets.length) throw new Error('Asset IDs must be unique')
  if (manifest.cities.some((city) => city.imageIds.length < MIN_IMAGES_PER_CITY || city.imageIds.length > MAX_IMAGES_PER_CITY)) throw new Error('Every city must preserve between two and four ordered images')
  if (manifest.cities.some((city) => new Set(city.options).size !== 4)) throw new Error('Every city must have four unique answer options')
  const activeCityNames = new Set(manifest.cities.map((city) => city.name))
  if (manifest.cities.some((city) => city.options.some((option) => !activeCityNames.has(option)))) throw new Error('Every answer option must reference an active city')
  if (manifest.cities.some((city) => city.distractorCityIds.length < 4 || new Set(city.distractorCityIds).size !== city.distractorCityIds.length)) throw new Error('Every city must have a varied, unique distractor pool')
  if (manifest.cities.some((city) => city.options[city.correctOptionIndex - 1] !== city.name)) throw new Error('Every city must align the correct answer index with its name')
  if (manifest.cities.some((city) => city.hints.length !== HINT_COUNT)) throw new Error(`Every city must have exactly ${HINT_COUNT} progressive hints`)
  if (manifest.cities.some((city) => city.experiences.length < 2 || city.experiences.length > 3 || city.travelProfiles.length < 1 || city.travelProfiles.length > 4)) {
    throw new Error('Every city must have two to three experiences and one to four travel profiles')
  }
  if (manifest.cities.some((city) => city.nearbyCityIds.length < 2 || city.nearbyCityIds.length > 4 || new Set(city.nearbyCityIds).size !== city.nearbyCityIds.length || city.nearbyCityIds.includes(city.id) || city.nearbyCityIds.some((nearbyId) => !manifest.cities.some((candidate) => candidate.id === nearbyId)))) {
    throw new Error('Every city must have two to four unique nearby active cities without self references')
  }
  if (manifest.cities.some((city) => city.imageIds.some((imageId, order) => {
    const asset = manifest.assets.find((candidate) => candidate.id === imageId)
    return !asset || asset.cityId !== city.id || asset.order !== order
  }))) throw new Error('Every city asset must preserve contiguous image order')
  const attributionIds = new Set(attributions.attributions.map((attribution) => attribution.id))
  if (attributions.attributions.length !== manifest.assets.length || attributionIds.size !== manifest.assets.length) {
    throw new Error('Every active asset must have one unique attribution')
  }
  if (manifest.assets.some((asset) => {
    const attribution = attributions.attributions.find((candidate) => candidate.id === asset.attributionId)
    return !attribution || attribution.cityId !== asset.cityId
  })) throw new Error('Every asset attribution must belong to the same city')
  if (attributions.attributions.some((attribution) => !attribution.landmark || !attribution.license.name || !attribution.author || !attribution.credit)) {
    throw new Error('Every active asset must retain complete license and attribution metadata')
  }
  if (attributions.attributions.some((attribution) => attribution.license.url === null)) {
    throw new Error('Every active asset must retain a license URL')
  }
  assertNoForbiddenRuntimeKeys({ manifest, attributions })
}

async function writeOrCheck(path: string, value: unknown, check: boolean): Promise<void> {
  const expected = `${stableStringify(value)}\n`
  if (check) {
    await fileExists(path, `Missing generated file: ${relative(WEB_ROOT, path)}`)
    const actual = await readFile(path, 'utf8')
    if (actual !== expected) throw new Error(`Generated file is stale: ${relative(WEB_ROOT, path)}; run npm run content:generate`)
    return
  }
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, expected)
}

async function assertExactGeneratedTree(expectedFiles: ReadonlySet<string>): Promise<void> {
  const actualFiles = await listFiles(IMAGE_ROOT)
  const unexpected = actualFiles.filter((path) => !expectedFiles.has(path))
  if (unexpected.length) throw new Error(`Unexpected generated asset: ${relative(WEB_ROOT, unexpected[0] ?? IMAGE_ROOT)}`)
  if (actualFiles.length !== expectedFiles.size) throw new Error(`Generated asset count mismatch: expected ${expectedFiles.size}, found ${actualFiles.length}`)
}

async function listFiles(directory: string): Promise<string[]> {
  try {
    const entries = await readdir(directory, { withFileTypes: true })
    const children = await Promise.all(entries.map(async (entry) => {
      const path = resolve(directory, entry.name)
      return entry.isDirectory() ? listFiles(path) : [path]
    }))
    return children.flat()
  } catch (error: unknown) {
    if (isMissing(error)) return []
    throw error
  }
}

function publicRoute(path: string): string {
  return `/${relative(PUBLIC_ROOT, path).split('\\').join('/')}`
}

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>
    return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(record[key])}`).join(',')}}`
  }
  return JSON.stringify(value)
}

function sha256(value: string | Buffer): string {
  return createHash('sha256').update(value).digest('hex')
}

async function sha256File(path: string): Promise<string> {
  return sha256(await readFile(path))
}

export function requiresAssetRegeneration(check: boolean, markerMatches: boolean): boolean {
  return !check && !markerMatches
}

async function fileExists(path: string, message: string): Promise<void> {
  try {
    await access(path, constants.R_OK)
  } catch {
    throw new Error(message)
  }
}

async function everyFileExists(paths: readonly string[]): Promise<boolean> {
  try {
    await Promise.all(paths.map((path) => access(path, constants.R_OK)))
    return true
  } catch {
    return false
  }
}

function encoderSettingsFor(assetId: string): EncoderSettings {
  return {
    avif: Object.fromEntries(VARIANT_WIDTHS.map((width) => [String(width), avifQualityFor(assetId, width)])),
    webp: Object.fromEntries(VARIANT_WIDTHS.map((width) => [String(width), webpQualityFor(assetId)])),
    jpeg: { width: FALLBACK_WIDTH, quality: FALLBACK_QUALITY },
    avifEffort: AVIF_EFFORT,
  }
}

function legacyEncoderSettings(assetId: string): EncoderSettings {
  const gallery = ROUTE_GALLERY_ASSET_IDS.has(assetId)
  const avifQuality = gallery ? ROUTE_GALLERY_AVIF_QUALITY : AVIF_QUALITY
  const webpQuality = gallery ? ROUTE_GALLERY_WEBP_QUALITY : WEBP_QUALITY
  return {
    avif: Object.fromEntries(VARIANT_WIDTHS.map((width) => [String(width), avifQuality])),
    webp: Object.fromEntries(VARIANT_WIDTHS.map((width) => [String(width), webpQuality])),
    jpeg: { width: FALLBACK_WIDTH, quality: FALLBACK_QUALITY },
    avifEffort: AVIF_EFFORT,
  }
}

function serializeEncoderMarker(sourceSha256: string, encoder: EncoderSettings): string {
  return `${JSON.stringify({ sourceSha256, encoder })}\n`
}

async function readEncoderMarker(path: string): Promise<{ sourceSha256: string; encoder: EncoderSettings | null } | null> {
  try {
    const trimmed = (await readFile(path, 'utf8')).trim()
    if (/^[a-f0-9]{64}$/i.test(trimmed)) return { sourceSha256: trimmed.toLowerCase(), encoder: null }
    const parsed = JSON.parse(trimmed) as { sourceSha256?: unknown; encoder?: EncoderSettings }
    if (typeof parsed.sourceSha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(parsed.sourceSha256)) return null
    return { sourceSha256: parsed.sourceSha256.toLowerCase(), encoder: parsed.encoder ?? null }
  } catch (error: unknown) {
    if (isMissing(error)) return null
    return null
  }
}

async function markerMatchesExpected(path: string, expected: string): Promise<boolean> {
  try {
    return await readFile(path, 'utf8') === expected
  } catch (error: unknown) {
    if (isMissing(error)) return false
    throw error
  }
}

function isMissing(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ENOENT'
}

function requiredString(value: unknown, label: string): string {
  if (typeof value !== 'string' || !value.trim()) throw new Error(`Expected non-empty ${label}`)
  return value
}

function requiredFirstString(values: unknown[], label: string): string {
  const value = values.find((candidate): candidate is string => typeof candidate === 'string' && Boolean(candidate.trim()))
  if (!value) throw new Error(`Expected non-empty ${label}`)
  return value
}

function optionalUrl(value: unknown): string | null {
  if (value === undefined || value === null || value === '') return null
  return requiredUrl(value, 'license URL')
}

function requiredUrl(value: unknown, label: string): string {
  const url = requiredString(value, label)
  try {
    new URL(url)
  } catch {
    throw new Error(`Expected valid ${label}`)
  }
  return url
}

function assertNoForbiddenRuntimeKeys(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(assertNoForbiddenRuntimeKeys)
    return
  }
  if (!value || typeof value !== 'object') return
  for (const [key, child] of Object.entries(value)) {
    if (FORBIDDEN_RUNTIME_KEY.test(key)) throw new Error(`Runtime contract leaked a Construct key: ${key}`)
    assertNoForbiddenRuntimeKeys(child)
  }
}

function requiredArray<T>(value: unknown, label: string): T[] {
  if (!Array.isArray(value)) throw new Error(`Expected array: ${label}`)
  return value as T[]
}

function requiredStringArray(value: unknown, label: string, expectedLength?: number): string[] {
  const values = requiredArray<unknown>(value, label)
  if (expectedLength !== undefined && values.length !== expectedLength) throw new Error(`Expected ${expectedLength} values: ${label}`)
  return values.map((item, index) => requiredString(item, `${label}[${index}]`))
}

function assertEditorialRound(cityId: string, cityName: string, options: string[], correctOptionIndex: number, hints: string[]): void {
  if (new Set(options).size !== options.length) throw new Error(`Answer options must be unique for ${cityId}`)
  if (options[correctOptionIndex - 1] !== cityName) throw new Error(`Correct answer index does not match ${cityName} for ${cityId}`)
  if (hints.length !== HINT_COUNT) throw new Error(`Expected exactly ${HINT_COUNT} hints for ${cityId}`)
}

function assertDistractorPool(cityId: string, distractorCityIds: string[], activeCityIds: ReadonlySet<string>): void {
  if (distractorCityIds.length < 4 || distractorCityIds.length > 10) throw new Error(`Distractor pool for ${cityId} must contain 4 to 10 cities`)
  if (new Set(distractorCityIds).size !== distractorCityIds.length) throw new Error(`Distractor pool must be unique for ${cityId}`)
  if (distractorCityIds.includes(cityId)) throw new Error(`Distractor pool cannot contain its answer for ${cityId}`)
  const unknown = distractorCityIds.find((candidateId) => !activeCityIds.has(candidateId))
  if (unknown) throw new Error(`Unknown distractor city for ${cityId}: ${unknown}`)
}

function assertTourismMetadata(
  cityId: string,
  reasonToVisit: string,
  experiences: string[],
  travelProfiles: string[],
  idealStay: string,
  nearbyCityIds: string[],
  activeCityIds: ReadonlySet<string>,
): void {
  if (reasonToVisit.length < 12 || !/[.!?]$/.test(reasonToVisit.trim())) {
    throw new Error(`Reason to visit must be a concise sentence for ${cityId}`)
  }
  if (experiences.length < 2 || experiences.length > 3) throw new Error(`Experiences for ${cityId} must contain two to three items`)
  if (new Set(experiences).size !== experiences.length) throw new Error(`Experiences for ${cityId} must be unique`)
  if (travelProfiles.length < 1 || travelProfiles.length > 4) throw new Error(`Travel profiles for ${cityId} must contain one to four tags`)
  if (new Set(travelProfiles).size !== travelProfiles.length) throw new Error(`Travel profiles for ${cityId} must be unique`)
  if (!['bate-volta', 'um-dia', 'fim-de-semana'].includes(idealStay)) throw new Error(`Unsupported ideal stay for ${cityId}: ${idealStay}`)
  if (nearbyCityIds.length < 2 || nearbyCityIds.length > 4) throw new Error(`Nearby cities for ${cityId} must contain two to four cities`)
  if (new Set(nearbyCityIds).size !== nearbyCityIds.length) throw new Error(`Nearby cities for ${cityId} must be unique`)
  if (nearbyCityIds.includes(cityId)) throw new Error(`Nearby cities cannot include the answer city for ${cityId}`)
  const unknown = nearbyCityIds.find((nearbyId) => !activeCityIds.has(nearbyId))
  if (unknown) throw new Error(`Unknown nearby city for ${cityId}: ${unknown}`)
}

function requiredPositiveInteger(value: unknown, label: string): number {
  if (!Number.isInteger(value) || (value as number) <= 0) throw new Error(`Expected positive integer: ${label}`)
  return value as number
}
