import { readFile, readdir, stat } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'

export const BUNDLE_BUDGETS = Object.freeze({
  // Routes, tourism planning, the city notebook and Pablo's Home/mode/journey
  // overlays add useful surfaces while entry and largest-chunk ceilings stay put.
  total: 615_000,
  entry: 500_000,
  largest: 500_000,
})
export const TOTAL_JS_BUDGET_BYTES = BUNDLE_BUDGETS.total
export const ENTRY_JS_BUDGET_BYTES = BUNDLE_BUDGETS.entry
export const MAX_CHUNK_BUDGET_BYTES = BUNDLE_BUDGETS.largest

export function findEntryName(html) {
  const scripts = html.matchAll(/<script\b([^>]*)>/gi)
  for (const match of scripts) {
    const attributes = match[1] ?? ''
    if (!/\btype=["']module["']/i.test(attributes)) continue
    const source = attributes.match(/\bsrc=["']([^"']+\.js(?:\?[^"']*)?)["']/i)?.[1]
    if (source) return basename(source.split('?')[0])
  }
  return null
}

export function evaluateBundleBudget(entryName, sizes) {
  const chunkNames = [...sizes.keys()]
  let totalBytes = 0
  let largestName = ''
  let largestBytes = 0
  for (const name of chunkNames) {
    const size = sizes.get(name)
    if (size === undefined) continue
    totalBytes += size
    if (size > largestBytes) {
      largestBytes = size
      largestName = name
    }
  }

  const entryBytes = sizes.get(entryName) ?? 0
  const failures = []
  if (totalBytes > BUNDLE_BUDGETS.total) {
    failures.push(`total JS ${totalBytes} B exceeds budget ${BUNDLE_BUDGETS.total} B`)
  }
  if (entryBytes > BUNDLE_BUDGETS.entry) {
    failures.push(`entry ${entryName} (${entryBytes} B) exceeds budget ${BUNDLE_BUDGETS.entry} B`)
  }
  if (largestBytes > BUNDLE_BUDGETS.largest) {
    failures.push(`largest chunk ${largestName} (${largestBytes} B) exceeds budget ${BUNDLE_BUDGETS.largest} B`)
  }
  return { totalBytes, largestName, largestBytes, entryBytes, failures }
}

async function main() {
  const clientDir = resolve(import.meta.dirname, '..', 'dist', 'client')
  const assetsDir = resolve(clientDir, 'assets')
  const indexPath = resolve(clientDir, 'index.html')
  const chunkNames = (await readdir(assetsDir)).filter((name) => name.endsWith('.js'))
  if (chunkNames.length === 0) {
    throw new Error(`no JS chunks found in ${assetsDir}. Run "npm run build" first.`)
  }

  const html = await readFile(indexPath, 'utf8')
  const entryName = findEntryName(html)
  if (!entryName) throw new Error(`could not find the module entry in ${indexPath}`)
  if (!chunkNames.includes(entryName)) {
    throw new Error(`HTML entry ${entryName} is not present in ${assetsDir}`)
  }

  const sizes = new Map()
  for (const name of chunkNames) sizes.set(name, (await stat(join(assetsDir, name))).size)
  const summary = evaluateBundleBudget(entryName, sizes)
  console.log(`bundle-budget: entry ${entryName} ${(summary.entryBytes / 1024).toFixed(1)} kB · ${chunkNames.length} chunks · total ${(summary.totalBytes / 1024).toFixed(1)} kB · largest ${summary.largestName} ${(summary.largestBytes / 1024).toFixed(1)} kB`)
  for (const failure of summary.failures) console.error(`bundle-budget: FAIL ${failure}`)
  if (summary.failures.length > 0) throw new Error('bundle budget exceeded')
  console.log('BUNDLE_BUDGET_OK')
}

const invokedPath = process.argv[1]
if (invokedPath && resolve(invokedPath) === resolve(import.meta.dirname, 'bundle-budget.mjs')) {
  try {
    await main()
  } catch (error) {
    console.error(`bundle-budget: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
