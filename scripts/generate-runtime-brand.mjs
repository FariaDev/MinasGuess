import { resolve } from 'node:path'
import sharp from 'sharp'
import { runRuntimeAssetJobs } from './runtime-asset-manifest.mjs'

const root = resolve(import.meta.dirname, '..')
const check = process.argv.includes('--check')
const jobs = [
  ['navbar-png', 'public/brand/minasguess-navbar-512.png', 'public/brand/minasguess-navbar-256.png', 256, 'png'],
  ['navbar-webp', 'public/brand/minasguess-navbar-512.webp', 'public/brand/minasguess-navbar-256.webp', 256, 'webp'],
  ...['festa', 'bussola', 'cafe', 'foco', 'onda', 'triste', 'corrida', 'canto'].map((pose) => [
    `mascot-${pose}-webp`,
    `public/brand/mascote/${pose}.webp`,
    `public/brand/mascote/${pose}-256.webp`,
    256,
    'webp',
  ]),
  ...['festa', 'bussola', 'cafe', 'foco', 'onda', 'triste', 'corrida', 'canto'].map((pose) => [
    `mascot-${pose}-png`,
    `public/brand/mascote/${pose}.png`,
    `public/brand/mascote/${pose}-256.png`,
    256,
    'png',
  ]),
].map(([id, source, output, width, format]) => ({
  id,
  source,
  output,
  width,
  format,
  options: format === 'webp'
    ? { resize: { width, withoutEnlargement: true }, webp: { quality: 80, effort: 5 } }
    : { resize: { width, withoutEnlargement: true }, png: { compressionLevel: 9 } },
}))

await runRuntimeAssetJobs({
  root,
  group: 'brand',
  jobs,
  check,
  generate: async (job, sourcePath, outputPath) => {
    let pipeline = sharp(sourcePath).resize(job.options.resize)
    pipeline = job.format === 'webp' ? pipeline.webp(job.options.webp) : pipeline.png(job.options.png)
    await pipeline.toFile(outputPath)
  },
  validate: async (job, _sourcePath, outputPath) => {
    const metadata = await sharp(outputPath).metadata()
    if (metadata.width !== job.width || metadata.format !== job.format) throw new Error(`Runtime brand asset is invalid: ${job.output}`)
    console.log(`BRAND_RUNTIME_${check ? 'CHECK' : 'OK'} ${job.output}`)
  },
})
