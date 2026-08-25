import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import {
  brandSocialManifestMatches,
  createBrandSocialManifest,
  fingerprintBrandSocialSources,
} from './brand-social-manifest.mjs'
import { renderBrandSocial } from './brand-social-renderer.mjs'

const root = resolve(import.meta.dirname, '..')
const legacyTemplate = resolve(root, 'public/brand/minasguess-og.png')
const lockup = resolve(root, 'public/brand/minasguess-navbar-512.png')
const output = resolve(root, 'public/brand/minasguess-og-v2.png')
const manifestPath = resolve(root, 'public/brand/minasguess-og-v2.manifest.json')
const rendererPath = resolve(root, 'scripts/brand-social-renderer.mjs')

const sourceEntries = await Promise.all([
  ['legacy-template', legacyTemplate],
  ['navbar-lockup', lockup],
  ['renderer', rendererPath],
].map(async ([name, path]) => [name, await readFile(path)]))
const sourceFingerprint = fingerprintBrandSocialSources(sourceEntries)

if (process.argv.includes('--check')) {
  const [current, manifest] = await Promise.all([
    readFile(output).catch(() => null),
    readFile(manifestPath, 'utf8').then(JSON.parse).catch(() => null),
  ])
  if (!current || !brandSocialManifestMatches(manifest, sourceFingerprint, current)) {
    throw new Error('Brand social image is stale; run npm run brand:social')
  }
  const metadata = await sharp(current).metadata()
  if (metadata.width !== manifest.width || metadata.height !== manifest.height) {
    throw new Error(`Unexpected social image dimensions: ${metadata.width}x${metadata.height}`)
  }
  console.log('BRAND_SOCIAL_CHECK public/brand/minasguess-og-v2.png 1200x630')
} else {
  const rendered = await renderBrandSocial(legacyTemplate, lockup)
  const metadata = await sharp(rendered).metadata()
  if (metadata.width !== 1200 || metadata.height !== 630) {
    throw new Error(`Unexpected social image dimensions: ${metadata.width}x${metadata.height}`)
  }
  await writeFile(output, rendered)
  const manifest = createBrandSocialManifest(sourceFingerprint, rendered)
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)
  console.log('BRAND_SOCIAL_OK public/brand/minasguess-og-v2.png 1200x630')
}
