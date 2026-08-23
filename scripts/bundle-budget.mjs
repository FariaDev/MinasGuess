import { readdir, stat } from 'node:fs/promises'
import { join, resolve } from 'node:path'

const assetsDir = resolve(import.meta.dirname, '..', 'dist', 'client', 'assets')
const TOTAL_JS_BUDGET_BYTES = 800_000
const MAX_CHUNK_BUDGET_BYTES = 650_000

const chunkNames = (await readdir(assetsDir)).filter((name) => name.endsWith('.js'))
if (chunkNames.length === 0) {
  console.error(`bundle-budget: no JS chunks found in ${assetsDir}. Run "npm run build" first.`)
  process.exit(1)
}

let totalBytes = 0
let largestName = ''
let largestBytes = 0
for (const name of chunkNames) {
  const { size } = await stat(join(assetsDir, name))
  totalBytes += size
  if (size > largestBytes) {
    largestBytes = size
    largestName = name
  }
}

const failures = []
if (totalBytes > TOTAL_JS_BUDGET_BYTES) {
  failures.push(`total JS ${totalBytes} B exceeds budget ${TOTAL_JS_BUDGET_BYTES} B`)
}
if (largestBytes > MAX_CHUNK_BUDGET_BYTES) {
  failures.push(`largest chunk ${largestName} (${largestBytes} B) exceeds budget ${MAX_CHUNK_BUDGET_BYTES} B`)
}

console.log(`bundle-budget: ${chunkNames.length} chunks · total ${(totalBytes / 1024).toFixed(1)} kB · largest ${largestName} ${(largestBytes / 1024).toFixed(1)} kB`)
for (const failure of failures) console.error(`bundle-budget: FAIL ${failure}`)
if (failures.length > 0) process.exit(1)
console.log('BUNDLE_BUDGET_OK')
