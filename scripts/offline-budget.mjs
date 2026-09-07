import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

export const OFFLINE_SOLO_BUDGETS = Object.freeze({
  normal: 4_000_000,
  constrained: 2_000_000,
})
export const OFFLINE_SOLO_CITY_COUNT = 6
export const OFFLINE_SOLO_MAX_IMAGES = 2

export function quoteOfflinePackage(manifestText, { profile, tier, contentUrls }) {
  const manifest = typeof manifestText === 'string' ? JSON.parse(manifestText) : manifestText
  const assets = manifest.assets ?? {}
  const requested = Array.isArray(contentUrls) ? [...new Set(contentUrls)] : []
  for (const url of requested) {
    if (typeof url !== 'string' || assets[url]?.group !== 'content') {
      throw new Error(`Recurso fora do manifesto offline: ${String(url)}`)
    }
  }

  const urls = Object.entries(assets).flatMap(([url, asset]) => {
    if (asset.tiers && !asset.tiers.includes(tier)) return []
    if (asset.profiles && !asset.profiles.includes(profile)) return []
    if (asset.group === 'shared' || asset.group === 'normal-only') return [url]
    if (asset.group === 'shell' && asset.profiles?.includes(profile)) return [url]
    return []
  })
  urls.push(...requested)
  const uniqueUrls = [...new Set(urls)].sort()
  const text = typeof manifestText === 'string' ? manifestText : `${JSON.stringify(manifest)}\n`
  const manifestBytes = Buffer.byteLength(text)
  const estimatedBytes = manifestBytes + uniqueUrls.reduce((total, url) => total + (assets[url]?.bytes ?? 0), 0)
  return {
    uniqueUrls,
    estimatedBytes,
    assetCount: uniqueUrls.length + 1,
    manifestBytes,
  }
}

export function heaviestSoloContent(content, assets, { cityCount, maxImages, width, format }) {
  const ranked = (content.cities ?? []).map((city) => {
    const imageIds = (city.imageIds ?? []).slice(0, maxImages)
    const urls = imageIds.map((imageId) => `/content/images/${imageId}/${width}.${format}`)
    const bytes = urls.reduce((total, url) => {
      const asset = assets[url]
      if (!asset || asset.group !== 'content') {
        throw new Error(`Imagem ausente do manifesto offline: ${url}`)
      }
      return total + asset.bytes
    }, 0)
    return { cityId: city.id, urls, bytes }
  }).sort((first, second) => second.bytes - first.bytes || first.cityId.localeCompare(second.cityId))

  if (ranked.length < cityCount) {
    throw new Error(`O catálogo tem ${ranked.length} cidades; o pacote solo exige ${cityCount}.`)
  }

  const selected = ranked.slice(0, cityCount)
  return {
    cities: selected.map((entry) => entry.cityId),
    urls: selected.flatMap((entry) => entry.urls).sort(),
    bytes: selected.reduce((total, entry) => total + entry.bytes, 0),
  }
}

export function evaluateOfflineBudgets(quotes) {
  const failures = []
  for (const quote of quotes) {
    const budget = OFFLINE_SOLO_BUDGETS[quote.tier]
    if (budget === undefined) throw new Error(`Unknown offline budget tier: ${quote.tier}`)
    if (quote.estimatedBytes > budget) {
      failures.push(
        `solo ${quote.tier} ${quote.estimatedBytes} B exceeds budget ${budget} B`
        + (quote.cities?.length ? ` (${quote.cities.join(', ')})` : ''),
      )
    }
  }
  return { failures }
}

async function main() {
  const clientRoot = resolve(import.meta.dirname, '..', 'dist', 'client')
  const manifestPath = resolve(clientRoot, 'offline-assets.json')
  const contentPath = resolve(import.meta.dirname, '..', 'src', 'content', 'generated', 'content-manifest.json')
  let manifestText
  try {
    manifestText = await readFile(manifestPath, 'utf8')
  } catch {
    throw new Error(`offline manifest is missing: ${manifestPath}. Run "npm run build" first.`)
  }
  const manifest = JSON.parse(manifestText)
  const content = JSON.parse(await readFile(contentPath, 'utf8'))
  const quotes = []
  for (const [tier, width] of [['constrained', 480], ['normal', 720]]) {
    const heaviest = heaviestSoloContent(content, manifest.assets, {
      cityCount: OFFLINE_SOLO_CITY_COUNT,
      maxImages: OFFLINE_SOLO_MAX_IMAGES,
      width,
      format: 'avif',
    })
    const quote = quoteOfflinePackage(manifestText, {
      profile: 'solo',
      tier,
      contentUrls: heaviest.urls,
    })
    quotes.push({ ...quote, tier, cities: heaviest.cities, contentBytes: heaviest.bytes })
    console.log(
      `OFFLINE_BUDGET_HEAVIEST solo ${tier} ${(quote.estimatedBytes / 1_000_000).toFixed(3)} MB`
      + ` · ${quote.assetCount} assets · cities ${heaviest.cities.join(', ')}`,
    )
  }
  const summary = evaluateOfflineBudgets(quotes)
  for (const failure of summary.failures) console.error(`offline-budget: FAIL ${failure}`)
  if (summary.failures.length > 0) throw new Error('offline package budget exceeded')
  console.log('OFFLINE_BUDGET_OK')
}

const invokedPath = process.argv[1]
if (invokedPath && resolve(invokedPath) === resolve(import.meta.dirname, 'offline-budget.mjs')) {
  try {
    await main()
  } catch (error) {
    console.error(`offline-budget: ${error instanceof Error ? error.message : String(error)}`)
    process.exitCode = 1
  }
}
