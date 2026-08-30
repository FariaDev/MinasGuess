import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { runRuntimeAssetJobs } from './runtime-asset-manifest.mjs'

test('runtime asset check detects source, options and output drift without regenerating', async () => {
  const root = await mkdtemp(resolve(tmpdir(), 'minasguess-runtime-assets-'))
  try {
    await mkdir(resolve(root, 'assets'))
    await mkdir(resolve(root, 'source'))
    await mkdir(resolve(root, 'public'))
    await writeFile(resolve(root, 'source/input.bin'), 'source-v1')
    const job = { id: 'asset', source: 'source/input.bin', output: 'public/output.bin', options: { quality: 80 } }
    const run = (check, jobs = [job]) => runRuntimeAssetJobs({
      root,
      group: 'test',
      jobs,
      check,
      generate: async (_job, source, output) => writeFile(output, await readFile(source)),
      validate: async () => undefined,
    })

    await run(false)
    await run(true)
    await writeFile(resolve(root, 'source/input.bin'), 'source-v2')
    await assert.rejects(run(true), /stale/)

    await writeFile(resolve(root, 'source/input.bin'), 'source-v1')
    await assert.rejects(run(true, [{ ...job, options: { quality: 81 } }]), /stale/)
    await writeFile(resolve(root, 'public/output.bin'), 'tampered')
    await assert.rejects(run(true), /stale/)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
