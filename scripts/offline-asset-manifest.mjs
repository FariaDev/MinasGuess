import { readFile, readdir } from 'node:fs/promises'
import { relative, resolve, sep } from 'node:path'

export const OFFLINE_ASSET_MANIFEST_NAME = 'offline-assets.json'

const PROFILE_ROOTS = Object.freeze({
  solo: [
    'index.html',
    'src/app/App.tsx',
    'src/screens/ModeSelection.tsx',
    'src/screens/Quiz.tsx',
    'src/screens/ResultExperience.tsx',
  ],
  competition: [
    'index.html',
    'src/app/App.tsx',
    'src/screens/ModeSelection.tsx',
    'src/screens/Quiz.tsx',
    'src/screens/ResultExperience.tsx',
    'src/screens/CompetitionSetup.tsx',
    'src/screens/CompetitionHandoff.tsx',
    'src/screens/CompetitionSummary.tsx',
  ],
})

export async function collectOfflineBuildAssets({ clientRoot, publicRoot, assetDirectories }) {
  const publicAssets = await collectPublicAssets(publicRoot, assetDirectories)
  const { assets: shellAssets, profiles } = await collectShellAssets(clientRoot)
  return { publicAssets, shellAssets, profiles }
}

export function createOfflineAssetManifest(fingerprint, buildAssets) {
  const assets = {}
  for (const asset of [...buildAssets.publicAssets, ...buildAssets.shellAssets]) {
    if (!asset.group) continue
    assets[asset.url] = {
      bytes: asset.content.byteLength,
      group: asset.group,
      role: asset.role,
      tiers: asset.tiers,
      ...(asset.profiles?.length ? { profiles: asset.profiles } : {}),
    }
  }
  return {
    schemaVersion: 1,
    buildFingerprint: `minasguess-${fingerprint}`,
    assets,
    profiles: buildAssets.profiles,
  }
}

export function serializeOfflineAssetManifest(manifest) {
  return `${JSON.stringify(manifest)}\n`
}

async function collectPublicAssets(publicRoot, assetDirectories) {
  const assets = []
  for (const directory of assetDirectories) {
    for (const filePath of await listFiles(resolve(publicRoot, directory))) {
      const relativePath = relative(publicRoot, filePath).split(sep).join('/')
      assets.push({
        url: `/${relativePath}`,
        content: await readFile(filePath),
        ...classifyPublicAsset(`/${relativePath}`),
      })
    }
  }
  return assets
}

function classifyPublicAsset(url) {
  const allProfiles = ['solo', 'competition']
  const allTiers = ['normal', 'constrained']
  if (url.startsWith('/content/images/') && /\/(?:480|720)\.(?:avif|webp)$/.test(url)) {
    return { group: 'content', role: 'editorial-image', tiers: allTiers, profiles: allProfiles }
  }
  if (url.startsWith('/audio/')) return { group: 'shared', role: 'audio', tiers: allTiers, profiles: allProfiles }
  if (url.startsWith('/fonts/') && url.endsWith('.woff2')) return { group: 'shared', role: 'font', tiers: allTiers, profiles: allProfiles }
  if (url.startsWith('/collectibles/') && url.endsWith('.webp')) return { group: 'shared', role: 'collectible', tiers: allTiers, profiles: allProfiles }
  if (url === '/result-journey/mapa-sul-minas.avif'
    || /^\/result-journey\/characters\/[^/]+\.webp$/.test(url)) {
    return { group: 'shared', role: 'result-journey', tiers: allTiers, profiles: ['solo'] }
  }
  if (url === '/brand/minasguess-navbar-256.webp'
    || url === '/brand/minasguess-monogram.svg'
    || /^\/brand\/mascote\/(?:bussola|canto|corrida|triste)-256\.webp$/.test(url)) {
    return { group: 'shared', role: 'brand', tiers: allTiers, profiles: allProfiles }
  }
  if (url === '/brand/mascote/festa-256.webp') {
    return { group: 'shared', role: 'brand', tiers: allTiers, profiles: ['competition'] }
  }
  if (url === '/brand/minasguess-navbar-512.webp'
    || /^\/brand\/mascote\/(?:bussola|canto|corrida|triste)\.webp$/.test(url)) {
    return { group: 'normal-only', role: 'brand', tiers: ['normal'], profiles: allProfiles }
  }
  if (url === '/brand/mascote/festa.webp') {
    return { group: 'normal-only', role: 'brand', tiers: ['normal'], profiles: ['competition'] }
  }
  return { group: null, role: 'ignored', tiers: [], profiles: [] }
}

async function collectShellAssets(clientRoot) {
  const viteManifestPath = resolve(clientRoot, '.vite', 'manifest.json')
  const manifest = JSON.parse(await readFile(viteManifestPath, 'utf8'))
  const profiles = {}
  const routes = new Map()

  for (const [profile, roots] of Object.entries(PROFILE_ROOTS)) {
    const selected = new Set()
    for (const root of roots) collectManifestEntry(root, manifest, selected)
    profiles[profile] = [...selected].sort()
    for (const url of selected) {
      const existing = routes.get(url) ?? new Set()
      existing.add(profile)
      routes.set(url, existing)
    }
  }

  const assets = []
  for (const [url, profileSet] of routes) {
    const filePath = url === '/' ? resolve(clientRoot, 'index.html') : resolve(clientRoot, url.slice(1))
    assets.push({
      url,
      content: await readFile(filePath),
      group: 'shell',
      role: 'application-shell',
      tiers: ['normal', 'constrained'],
      profiles: [...profileSet].sort(),
    })
  }
  return { assets, profiles }
}

export function collectManifestEntry(key, manifest, selected, visiting = new Set()) {
  if (visiting.has(key)) return
  const entry = manifest[key]
  if (!entry) throw new Error(`Vite manifest is missing offline root: ${key}`)
  visiting.add(key)
  if (key === 'index.html') selected.add('/')
  selected.add(`/${entry.file}`)
  for (const css of entry.css ?? []) selected.add(`/${css}`)
  for (const asset of entry.assets ?? []) selected.add(`/${asset}`)
  for (const imported of entry.imports ?? []) collectManifestEntry(imported, manifest, selected, visiting)
  visiting.delete(key)
}

async function listFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true })
  const files = []
  for (const entry of entries.sort((first, second) => first.name.localeCompare(second.name))) {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) files.push(...await listFiles(path))
    else if (entry.isFile()) files.push(path)
  }
  return files
}
