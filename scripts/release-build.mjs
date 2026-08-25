import { readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const siteUrl = process.env.VITE_SITE_URL
if (!siteUrl) throw new Error('Set VITE_SITE_URL to the final HTTPS origin, for example https://jogo.example')

const parsed = new URL(siteUrl)
if (parsed.protocol !== 'https:') throw new Error('VITE_SITE_URL must use HTTPS')
const origin = parsed.toString().replace(/\/$/, '')

await run('npm', ['run', 'brand:check'], root)
await run('npm', ['run', 'build'], root)
const html = await readFile(resolve(root, 'dist', 'client', 'index.html'), 'utf8')
for (const expected of [`rel="canonical" href="${origin}/"`, `property="og:url" content="${origin}/"`, `content="${origin}/brand/minasguess-og-v2.png"`, 'data-cf-beacon']) {
  if (!html.includes(expected)) throw new Error(`release metadata missing: ${expected}`)
}
const workerConfig = JSON.parse(await readFile(resolve(root, 'dist', 'server', 'wrangler.json'), 'utf8'))
if (workerConfig.assets?.run_worker_first !== true) {
  throw new Error('release Worker must run before static assets so headers and analytics metadata are applied')
}
console.log(`RELEASE_BUILD_OK url=${origin}`)

function run(command, args, cwd) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, { cwd, env: process.env, stdio: 'inherit' })
    child.on('error', reject)
    child.on('close', (code) => code === 0 ? resolvePromise() : reject(new Error(`${command} failed with code ${code}`)))
  })
}
