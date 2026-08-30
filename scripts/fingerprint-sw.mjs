import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  OFFLINE_ASSET_MANIFEST_NAME,
  collectOfflineBuildAssets,
  createOfflineAssetManifest,
  serializeOfflineAssetManifest,
} from './offline-asset-manifest.mjs'

export const SW_FINGERPRINT_PLACEHOLDER = '__MINASGUESS_SW_FINGERPRINT__'
export const SW_VERSION_PREFIX = 'minasguess-'
export const SW_ASSET_DIRECTORIES = Object.freeze([
  'brand',
  'content/images',
  'audio',
  'fonts',
  'collectibles',
  'result-journey',
])

const WEB_ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)))
const DEFAULT_TEMPLATE_PATH = resolve(WEB_ROOT, 'public/sw.js')
const DEFAULT_OUTPUT_PATH = resolve(WEB_ROOT, 'dist/client/sw.js')
const DEFAULT_PUBLIC_ROOT = resolve(WEB_ROOT, 'public')

/**
 * Hash the service-worker template together with every file in the runtime
 * asset directories. Names and byte lengths are included so that a change in
 * either a route or a file cannot accidentally produce the same fingerprint.
 */
export function fingerprintTemplateAndAssets(template, assets) {
  if (!template.includes(SW_FINGERPRINT_PLACEHOLDER)) {
    throw new Error(`Service-worker template is missing ${SW_FINGERPRINT_PLACEHOLDER}`)
  }

  const hash = createHash('sha256')
  hash.update('template\0')
  hash.update(template)
  hash.update('\0')
  for (const [name, content] of [...assets].sort(([first], [second]) => first.localeCompare(second))) {
    const bytes = typeof content === 'string' ? Buffer.from(content) : content
    hash.update(`asset\0${name}\0${bytes.byteLength}\0`)
    hash.update(bytes)
    hash.update('\0')
  }
  return hash.digest('hex')
}

/** Render a copied service-worker template with its generated cache version. */
export function renderServiceWorker(template, fingerprint) {
  if (!/^[a-f0-9]{64}$/.test(fingerprint)) {
    throw new Error(`Invalid service-worker fingerprint: ${fingerprint}`)
  }
  if (!template.includes(SW_FINGERPRINT_PLACEHOLDER)) {
    throw new Error(`Service-worker template is missing ${SW_FINGERPRINT_PLACEHOLDER}`)
  }
  return template.replaceAll(SW_FINGERPRINT_PLACEHOLDER, fingerprint)
}

/** Assert that a generated service worker is exactly the current fingerprint. */
export function assertServiceWorkerFingerprint(output, template, fingerprint) {
  if (output.includes(SW_FINGERPRINT_PLACEHOLDER)) {
    throw new Error('Generated service worker still contains the fingerprint placeholder')
  }
  const expected = renderServiceWorker(template, fingerprint)
  if (output !== expected) {
    throw new Error(`Generated service worker does not match fingerprint ${fingerprint}`)
  }
}

/**
 * Calculate a fingerprint from the template and the configured public asset
 * directories. The options are injectable so the algorithm is directly
 * testable without mutating the repository.
 */
export async function computeServiceWorkerFingerprint({
  templatePath = DEFAULT_TEMPLATE_PATH,
  publicRoot = DEFAULT_PUBLIC_ROOT,
  assetDirectories = SW_ASSET_DIRECTORIES,
} = {}) {
  const template = await readFile(templatePath, 'utf8')
  const assets = await collectAssetBytes(publicRoot, assetDirectories)
  return fingerprintTemplateAndAssets(template, assets)
}

export const calculateServiceWorkerFingerprint = computeServiceWorkerFingerprint

/** Generate (or, with check=true, validate) dist/client/sw.js. */
export async function fingerprintServiceWorker({
  templatePath = DEFAULT_TEMPLATE_PATH,
  outputPath = DEFAULT_OUTPUT_PATH,
  publicRoot = DEFAULT_PUBLIC_ROOT,
  assetDirectories = SW_ASSET_DIRECTORIES,
  check = false,
} = {}) {
  const template = await readFile(templatePath, 'utf8')
  const clientRoot = dirname(outputPath)
  const buildAssets = await collectOfflineBuildAssets({ clientRoot, publicRoot, assetDirectories })
  const fingerprintAssets = [
    ...buildAssets.publicAssets.map((asset) => [`public${asset.url}`, asset.content]),
    ...buildAssets.shellAssets.map((asset) => [`built-shell${asset.url}`, asset.content]),
  ]
  const fingerprint = fingerprintTemplateAndAssets(template, fingerprintAssets)
  const generated = renderServiceWorker(template, fingerprint)
  const offlineManifest = serializeOfflineAssetManifest(createOfflineAssetManifest(fingerprint, buildAssets))
  const offlineManifestPath = resolve(clientRoot, OFFLINE_ASSET_MANIFEST_NAME)

  if (!check) {
    await mkdir(dirname(outputPath), { recursive: true })
    await writeFile(outputPath, generated)
    await writeFile(offlineManifestPath, offlineManifest)
  }

  let output
  try {
    output = await readFile(outputPath, 'utf8')
  } catch (error) {
    if (check && isMissing(error)) {
      throw new Error(`Generated service worker is missing: ${outputPath}; run npm run build`)
    }
    throw error
  }
  assertServiceWorkerFingerprint(output, template, fingerprint)
  const currentOfflineManifest = await readFile(offlineManifestPath, 'utf8').catch((error) => {
    if (check && isMissing(error)) throw new Error(`Generated offline manifest is missing: ${offlineManifestPath}; run npm run build`)
    throw error
  })
  if (currentOfflineManifest !== offlineManifest) {
    throw new Error(`Generated offline manifest does not match fingerprint ${fingerprint}`)
  }

  return { fingerprint, outputPath, offlineManifestPath }
}

async function collectAssetBytes(publicRoot, assetDirectories) {
  const files = []
  for (const directory of assetDirectories) {
    const directoryPath = resolve(publicRoot, directory)
    const directoryFiles = await listFiles(directoryPath)
    for (const filePath of directoryFiles) {
      const relativePath = relative(publicRoot, filePath).split(sep).join('/')
      files.push([relativePath, await readFile(filePath)])
    }
  }
  return files
}

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries.sort((first, second) => first.name.localeCompare(second.name))) {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) files.push(...await listFiles(path))
    else if (entry.isFile()) files.push(path)
  }
  return files
}

function isMissing(error) {
  return Boolean(error && typeof error === 'object' && 'code' in error && error.code === 'ENOENT')
}

async function main(argv) {
  const check = argv.includes('--check')
  const result = await fingerprintServiceWorker({ check })
  console.log(`SW_FINGERPRINT_${check ? 'CHECK' : 'OK'} ${result.fingerprint}`)
}

const invokedPath = process.argv[1]
if (invokedPath && import.meta.url === pathToFileURL(resolve(invokedPath)).href) {
  try {
    await main(process.argv.slice(2))
  } catch (error) {
    console.error(`sw-fingerprint: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
