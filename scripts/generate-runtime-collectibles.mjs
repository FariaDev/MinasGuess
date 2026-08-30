import { stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import sharp from 'sharp'
import { runRuntimeAssetJobs } from './runtime-asset-manifest.mjs'

const root = resolve(import.meta.dirname, '..')
const check = process.argv.includes('--check')
const jobs = ['capirina', 'lobino', 'tourelo'].map((name) => ({
  id: name,
  source: `public/collectibles/fetimons/${name}.png`,
  output: `public/collectibles/fetimons/${name}.webp`,
  width: 256,
  options: {
    resize: { width: 256, withoutEnlargement: true },
    webp: { quality: 88, alphaQuality: 100, smartSubsample: true, effort: 6 },
    maxBytes: 40_000,
  },
}))

await runRuntimeAssetJobs({
  root,
  group: 'collectibles',
  jobs,
  check,
  generate: async (job, sourcePath, outputPath) => {
    await sharp(sourcePath).resize(job.options.resize).webp(job.options.webp).toFile(outputPath)
  },
  validate: async (job, sourcePath, outputPath) => {
    const [sourceMetadata, outputMetadata, outputStat] = await Promise.all([sharp(sourcePath).metadata(), sharp(outputPath).metadata(), stat(outputPath)])
    if (outputMetadata.format !== 'webp'
      || outputMetadata.width !== job.width
      || !sourceMetadata.width
      || outputStat.size > job.options.maxBytes) {
      throw new Error(`Runtime collectible is invalid: ${job.output}`)
    }
    console.log(`COLLECTIBLE_RUNTIME_${check ? 'CHECK' : 'OK'} ${job.output}`)
  },
})
