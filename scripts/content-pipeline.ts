import { createHash } from 'node:crypto'
import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { constants } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import sharp from 'sharp'
import {
  attributionBundleSchema,
  contentManifestSchema,
  type AttributionBundle,
  type ContentManifest,
} from '../src/content/schema'
import {
  AVIF_QUALITY,
  FALLBACK_QUALITY,
  FALLBACK_WIDTH,
  VARIANT_WIDTHS,
  WEBP_QUALITY,
} from './content-config'

const WEB_ROOT = resolve(import.meta.dirname, '..')
const PROJECT_ROOT = resolve(WEB_ROOT, 'source')
const MANIFEST_PATH = resolve(WEB_ROOT, 'src/content/generated/content-manifest.json')
const ATTRIBUTIONS_PATH = resolve(WEB_ROOT, 'src/content/generated/attributions.json')
const PUBLIC_ROOT = resolve(WEB_ROOT, 'public')
const IMAGE_ROOT = resolve(PUBLIC_ROOT, 'content/images')
const FORBIDDEN_RUNTIME_KEY = /^(?:sprite|animation|frame|sid|objecttype|construct)$/i

type RawImage = { sprite?: unknown; frame?: unknown }
type RawRound = {
  id?: unknown
  cidadeCorreta?: unknown
  curiosidade?: unknown
  pergunta?: unknown
  opcoes?: unknown
  indiceCorreto?: unknown
  dicas?: unknown
  imagens?: unknown
}
type RawSource = {
  id?: unknown
  cityId?: unknown
  city?: unknown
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
  spriteFile?: unknown
  width?: unknown
  height?: unknown
}

type Input = { rounds: RawRound[]; sources: RawSource[]; sourceDigest: string }

export async function generateContent({ check }: { check: boolean }): Promise<void> {
  const input = await readInput()
  const expectedFiles = new Set<string>()
  const assets: ContentManifest['assets'] = []
  const cities: ContentManifest['cities'] = []
  const attributions: AttributionBundle['attributions'] = []
  const sourceByFile = new Map(input.sources.map((source) => [requiredString(source.spriteFile, 'spriteFile'), source]))

  for (const rawRound of input.rounds) {
    const cityId = requiredString(rawRound.id, 'round id')
    const images = requiredArray<RawImage>(rawRound.imagens, `images for ${cityId}`)
    if (images.length !== 2) throw new Error(`Expected two active images for ${cityId}`)

    const imageIds: string[] = []
    for (const [order, rawImage] of images.entries()) {
      const source = sourceByFile.get(sourceFileFor(rawImage))
      if (!source) throw new Error(`No licensed source mapping for ${cityId} image ${order + 1}`)
      if (requiredString(source.cityId, 'source cityId') !== cityId) {
        throw new Error(`Source city mismatch for ${cityId} image ${order + 1}`)
      }

      const assetId = requiredString(source.id, 'source id')
      const originalPath = resolve(PROJECT_ROOT, requiredString(source.spriteFile, 'source file'))
      await fileExists(originalPath, `Missing active original image: ${originalPath}`)
      const width = requiredPositiveInteger(source.width, 'source width')
      const height = requiredPositiveInteger(source.height, 'source height')
      const assetDirectory = resolve(IMAGE_ROOT, assetId)
      const sourceMarker = resolve(assetDirectory, '.source-sha256')
      const variants: ContentManifest['assets'][number]['variants'] = []
      const outputFiles = VARIANT_WIDTHS.flatMap((variantWidth) => [
        resolve(assetDirectory, `${variantWidth}.avif`),
        resolve(assetDirectory, `${variantWidth}.webp`),
      ])
      const fallbackFile = resolve(assetDirectory, 'fallback.jpg')
      const sourceHash = await sha256File(originalPath)
      outputFiles.forEach((path) => expectedFiles.add(path))
      expectedFiles.add(fallbackFile)
      expectedFiles.add(sourceMarker)
      const outputsPresent = await everyFileExists([...outputFiles, fallbackFile])
      const markerMatches = outputsPresent && await markerMatchesSource(sourceMarker, sourceHash)

      if (check && !markerMatches) {
        throw new Error(`Generated variants are stale for ${assetId}; run npm run content:generate`)
      }
      if (requiresAssetRegeneration(check, markerMatches)) {
        await mkdir(assetDirectory, { recursive: true })
        for (const variantWidth of VARIANT_WIDTHS) {
          await sharp(originalPath).rotate().resize({ width: variantWidth, withoutEnlargement: true }).avif({ quality: AVIF_QUALITY, effort: 4 }).toFile(resolve(assetDirectory, `${variantWidth}.avif`))
          await sharp(originalPath).rotate().resize({ width: variantWidth, withoutEnlargement: true }).webp({ quality: WEBP_QUALITY }).toFile(resolve(assetDirectory, `${variantWidth}.webp`))
        }
        await sharp(originalPath).rotate().resize({ width: FALLBACK_WIDTH, withoutEnlargement: true }).jpeg({ quality: FALLBACK_QUALITY, mozjpeg: true }).toFile(fallbackFile)
        await writeFile(sourceMarker, `${sourceHash}\n`)
      }

      for (const variantWidth of VARIANT_WIDTHS) {
        const avifFile = resolve(assetDirectory, `${variantWidth}.avif`)
        const webpFile = resolve(assetDirectory, `${variantWidth}.webp`)
        const avifRoute = publicRoute(avifFile)
        const webpRoute = publicRoute(webpFile)
        await fileExists(avifFile, `Missing AVIF variant: ${avifRoute}`)
        await fileExists(webpFile, `Missing WebP variant: ${webpRoute}`)
        variants.push({
          width: variantWidth,
          avif: avifRoute,
          webp: webpRoute,
          integrity: { avif: await sha256File(avifFile), webp: await sha256File(webpFile) },
        })
      }

      await fileExists(fallbackFile, `Missing JPEG fallback: ${publicRoute(fallbackFile)}`)

      assets.push({
        id: assetId,
        cityId,
        order,
        width,
        height,
        alt: 'Fotografia usada como pista de uma cidade mineira.',
        variants,
        fallback: { src: publicRoute(fallbackFile), width: FALLBACK_WIDTH, integrity: await sha256File(fallbackFile) },
        attributionId: assetId,
      })
      imageIds.push(assetId)
      attributions.push(attributionFor(source, assetId, cityId))
    }

    cities.push({
      id: cityId,
      name: requiredString(rawRound.cidadeCorreta, `city name for ${cityId}`),
      question: requiredString(rawRound.pergunta, `question for ${cityId}`),
      curiosity: requiredString(rawRound.curiosidade, `curiosity for ${cityId}`),
      options: requiredStringArray(rawRound.opcoes, `options for ${cityId}`, 4),
      correctOptionIndex: requiredPositiveInteger(rawRound.indiceCorreto, `correct option for ${cityId}`),
      hints: requiredStringArray(rawRound.dicas, `hints for ${cityId}`),
      imageIds,
    })
  }

  const manifest = contentManifestSchema.parse({ schemaVersion: 1, sourceDigest: input.sourceDigest, cities, assets })
  const attributionBundle = attributionBundleSchema.parse({ schemaVersion: 1, sourceDigest: input.sourceDigest, attributions })
  assertRuntimeContract(manifest, attributionBundle)
  await assertExactGeneratedTree(expectedFiles)
  await writeOrCheck(MANIFEST_PATH, manifest, check)
  await writeOrCheck(ATTRIBUTIONS_PATH, attributionBundle, check)

  console.log(`CONTENT_${check ? 'CHECK' : 'GENERATE'}_OK cities=${manifest.cities.length} assets=${manifest.assets.length} variants=${manifest.assets.length * VARIANT_WIDTHS.length * 2} fallback=${manifest.assets.length}`)
}

async function readInput(): Promise<Input> {
  const roundsPath = resolve(PROJECT_ROOT, 'files/classic_rounds.json')
  const sourcesPath = resolve(PROJECT_ROOT, 'assets/city_images/sources.json')
  const [roundsText, sourcesText] = await Promise.all([readFile(roundsPath, 'utf8'), readFile(sourcesPath, 'utf8')])
  const parsedRounds = JSON.parse(roundsText) as { classicModeRounds?: unknown }
  const parsedSources = JSON.parse(sourcesText) as unknown
  const rounds = requiredArray<RawRound>(parsedRounds.classicModeRounds, 'classicModeRounds')
  const sources = requiredArray<RawSource>(parsedSources, 'image sources')
  if (rounds.length !== 18 || sources.length !== 36) throw new Error(`Expected 18 rounds and 36 sources, received ${rounds.length} and ${sources.length}`)
  return { rounds, sources, sourceDigest: sha256(`${roundsText}\n${sourcesText}`) }
}

function sourceFileFor(image: RawImage): string {
  const sprite = requiredString(image.sprite, 'image sprite')
  const frame = requiredPositiveInteger(Number(image.frame) + 1, 'image frame plus one') - 1
  return `images/${sprite.toLowerCase()}-animation 1-${String(frame).padStart(3, '0')}.png`
}

function attributionFor(source: RawSource, assetId: string, cityId: string): AttributionBundle['attributions'][number] {
  return {
    id: assetId,
    cityId,
    city: requiredString(source.city, 'source city'),
    title: requiredString(source.title, 'source title'),
    sourceUrl: requiredString(source.sourceUrl, 'source URL'),
    imageUrl: requiredString(source.imageUrl, 'image URL'),
    author: requiredFirstString([source.author, source.artist], 'source author'),
    credit: requiredString(source.credit, 'source credit'),
    license: {
      name: requiredString(source.licenseShortName, 'license name'),
      url: optionalUrl(source.licenseUrl),
      terms: requiredString(source.usageTerms, 'license terms'),
      attributionRequired: source.attributionRequired === true,
    },
  }
}

function assertRuntimeContract(manifest: ContentManifest, attributions: AttributionBundle): void {
  if (new Set(manifest.cities.map((city) => city.id)).size !== 18) throw new Error('City IDs must be unique')
  if (new Set(manifest.assets.map((asset) => asset.id)).size !== 36) throw new Error('Asset IDs must be unique')
  if (manifest.cities.some((city) => city.imageIds.length !== 2)) throw new Error('Every city must preserve primary and secondary image order')
  if (manifest.assets.some((asset) => asset.order < 0 || asset.order > 1)) throw new Error('Asset order must remain primary or secondary')
  if (attributions.attributions.some((attribution) => !attribution.license.name || !attribution.author || !attribution.credit)) {
    throw new Error('Every active asset must retain complete license and attribution metadata')
  }
  if (attributions.attributions.some((attribution) => attribution.license.url === null && attribution.license.name !== 'Public domain')) {
    throw new Error('Only public-domain assets may omit a license URL')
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

async function markerMatchesSource(path: string, sourceHash: string): Promise<boolean> {
  try {
    return (await readFile(path, 'utf8')).trim() === sourceHash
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
  return requiredString(value, 'license URL')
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

function requiredPositiveInteger(value: unknown, label: string): number {
  if (!Number.isInteger(value) || (value as number) <= 0) throw new Error(`Expected positive integer: ${label}`)
  return value as number
}
