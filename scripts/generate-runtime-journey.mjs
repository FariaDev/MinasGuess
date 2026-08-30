import { stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { runRuntimeAssetJobs } from './runtime-asset-manifest.mjs'

const root = resolve(import.meta.dirname, '..')
const check = process.argv.includes('--check')
const names = [
  'mascot-compass-kneeling',
  'mascot-thumbs-up',
  'mascot-compass-standing',
  'mascot-jumping',
]
const jobs = names.map((name) => ({
  id: name,
  source: `public/result-journey/characters/${name}.png`,
  output: `public/result-journey/characters/${name}.webp`,
  width: 512,
  options: {
    resize: { width: 512, withoutEnlargement: true },
    webp: { quality: 84, alphaQuality: 100, smartSubsample: true, effort: 6 },
    maxBytes: 120_000,
  },
}))

await runRuntimeAssetJobs({
  root,
  group: 'journey',
  jobs,
  check,
  generate: async (job, sourcePath, outputPath) => {
    await sharp(sourcePath).resize(job.options.resize).webp(job.options.webp).toFile(outputPath)
  },
  validate: async (job, _sourcePath, outputPath) => {
    const [metadata, outputStat] = await Promise.all([sharp(outputPath).metadata(), stat(outputPath)])
    if (metadata.format !== 'webp' || metadata.width !== job.width || outputStat.size > job.options.maxBytes) {
      throw new Error(`Runtime journey asset is invalid: ${job.output}`)
    }
    console.log(`JOURNEY_RUNTIME_${check ? 'CHECK' : 'OK'} ${job.output}`)
  },
})
