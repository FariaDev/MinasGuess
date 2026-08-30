import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'

const SCHEMA_VERSION = 1

export async function runRuntimeAssetJobs({ root, group, jobs, check, generate, validate }) {
  const manifestPath = resolve(root, 'assets/runtime-assets.manifest.json')
  const manifest = await readManifest(manifestPath)
  const existingGroup = manifest.groups[group] ?? {}
  const nextGroup = {}

  for (const job of jobs) {
    const sourcePath = resolve(root, job.source)
    const outputPath = resolve(root, job.output)
    if (!check) await generate(job, sourcePath, outputPath)
    await validate(job, sourcePath, outputPath)
    const record = {
      source: portable(relative(root, sourcePath)),
      output: portable(relative(root, outputPath)),
      sourceSha256: await fileSha256(sourcePath),
      optionsSha256: sha256(JSON.stringify(job.options)),
      outputSha256: await fileSha256(outputPath),
    }
    if (check && !sameRecord(existingGroup[job.id], record)) {
      throw new Error(`Runtime asset is stale: ${job.output}`)
    }
    nextGroup[job.id] = record
  }

  if (!check) {
    await writeFile(manifestPath, `${JSON.stringify({
      schemaVersion: SCHEMA_VERSION,
      groups: { ...manifest.groups, [group]: nextGroup },
    }, null, 2)}\n`)
  }
}

async function readManifest(path) {
  try {
    const parsed = JSON.parse(await readFile(path, 'utf8'))
    if (parsed.schemaVersion === SCHEMA_VERSION && parsed.groups && typeof parsed.groups === 'object') return parsed
  } catch {
    // Generation creates the first manifest; check mode will fail each job.
  }
  return { schemaVersion: SCHEMA_VERSION, groups: {} }
}

function sameRecord(first, second) {
  return Boolean(first)
    && first.source === second.source
    && first.output === second.output
    && first.sourceSha256 === second.sourceSha256
    && first.optionsSha256 === second.optionsSha256
    && first.outputSha256 === second.outputSha256
}

async function fileSha256(path) {
  return sha256(await readFile(path))
}

function sha256(value) {
  return createHash('sha256').update(value).digest('hex')
}

function portable(path) {
  return path.split(sep).join('/')
}
