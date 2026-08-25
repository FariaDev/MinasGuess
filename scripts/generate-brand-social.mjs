import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { imagesHaveEqualPixels } from './image-pixel-equality.mjs'

const root = resolve(import.meta.dirname, '..')
const legacyTemplate = resolve(root, 'public/brand/minasguess-og.png')
const lockup = resolve(root, 'public/brand/minasguess-navbar-512.png')
const output = resolve(root, 'public/brand/minasguess-og-v2.png')

const headerBackground = await sharp({
  create: {
    width: 500,
    height: 128,
    channels: 4,
    background: '#efe6d0',
  },
}).png().toBuffer()

const currentLockup = await sharp(lockup)
  .resize({ width: 370, height: 112, fit: 'inside', withoutEnlargement: true })
  .png()
  .toBuffer()

const rendered = await sharp(legacyTemplate)
  .composite([
    { input: headerBackground, left: 48, top: 35 },
    { input: currentLockup, left: 60, top: 44 },
  ])
  .removeAlpha()
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toBuffer()

const metadata = await sharp(rendered).metadata()
if (metadata.width !== 1200 || metadata.height !== 630) {
  throw new Error(`Unexpected social image dimensions: ${metadata.width}x${metadata.height}`)
}

if (process.argv.includes('--check')) {
  const current = await readFile(output).catch(() => null)
  if (!current || !await imagesHaveEqualPixels(current, rendered)) {
    throw new Error('Brand social image is stale; run npm run brand:social')
  }
  console.log('BRAND_SOCIAL_CHECK public/brand/minasguess-og-v2.png 1200x630')
} else {
  await writeFile(output, rendered)
  console.log('BRAND_SOCIAL_OK public/brand/minasguess-og-v2.png 1200x630')
}
