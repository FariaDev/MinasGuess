import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  OFFLINE_SOLO_BUDGETS,
  evaluateOfflineBudgets,
  heaviestSoloContent,
  quoteOfflinePackage,
} from './offline-budget.mjs'

function manifestWith(assets) {
  return `${JSON.stringify({
    schemaVersion: 1,
    buildFingerprint: 'minasguess-test',
    assets,
    profiles: { solo: ['/assets/app.js'], competition: ['/assets/app.js'] },
  })}\n`
}

test('quote includes shared, shell, requested content and the manifest itself', () => {
  const text = manifestWith({
    '/fonts/game.woff2': { bytes: 100, group: 'shared', role: 'font', tiers: ['normal', 'constrained'], profiles: ['solo', 'competition'] },
    '/brand/wide.webp': { bytes: 500, group: 'normal-only', role: 'brand', tiers: ['normal'], profiles: ['solo', 'competition'] },
    '/assets/app.js': { bytes: 200, group: 'shell', role: 'application-shell', tiers: ['normal', 'constrained'], profiles: ['solo', 'competition'] },
    '/content/images/a-1/480.avif': { bytes: 50, group: 'content', role: 'editorial-image', tiers: ['normal', 'constrained'], profiles: ['solo', 'competition'] },
    '/content/images/b-1/480.avif': { bytes: 80, group: 'content', role: 'editorial-image', tiers: ['normal', 'constrained'], profiles: ['solo', 'competition'] },
  })
  const constrained = quoteOfflinePackage(text, {
    profile: 'solo',
    tier: 'constrained',
    contentUrls: ['/content/images/b-1/480.avif'],
  })
  assert.equal(constrained.estimatedBytes, Buffer.byteLength(text) + 100 + 200 + 80)
  assert.equal(constrained.assetCount, 4)
  assert.deepEqual(constrained.uniqueUrls, [
    '/assets/app.js',
    '/content/images/b-1/480.avif',
    '/fonts/game.woff2',
  ])

  const normal = quoteOfflinePackage(text, {
    profile: 'solo',
    tier: 'normal',
    contentUrls: ['/content/images/a-1/480.avif'],
  })
  assert.equal(normal.estimatedBytes, Buffer.byteLength(text) + 100 + 500 + 200 + 50)
})

test('quote rejects content URLs that are not in the offline manifest', () => {
  const text = manifestWith({
    '/fonts/game.woff2': { bytes: 100, group: 'shared', role: 'font', tiers: ['normal', 'constrained'], profiles: ['solo'] },
  })
  assert.throws(
    () => quoteOfflinePackage(text, { profile: 'solo', tier: 'constrained', contentUrls: ['/content/images/missing/480.avif'] }),
    /fora do manifesto/,
  )
})

test('selects the heaviest city combination instead of a random draw', () => {
  const assets = {
    '/content/images/light-1/480.avif': { bytes: 10, group: 'content' },
    '/content/images/light-2/480.avif': { bytes: 10, group: 'content' },
    '/content/images/heavy-1/480.avif': { bytes: 40, group: 'content' },
    '/content/images/heavy-2/480.avif': { bytes: 50, group: 'content' },
    '/content/images/mid-1/480.avif': { bytes: 20, group: 'content' },
    '/content/images/mid-2/480.avif': { bytes: 21, group: 'content' },
  }
  const content = {
    cities: [
      { id: 'light', imageIds: ['light-1', 'light-2'] },
      { id: 'heavy', imageIds: ['heavy-1', 'heavy-2'] },
      { id: 'mid', imageIds: ['mid-1', 'mid-2'] },
    ],
  }
  const selected = heaviestSoloContent(content, assets, { cityCount: 2, maxImages: 2, width: 480, format: 'avif' })
  assert.deepEqual(selected.cities, ['heavy', 'mid'])
  assert.equal(selected.bytes, 131)
  assert.deepEqual(selected.urls, [
    '/content/images/heavy-1/480.avif',
    '/content/images/heavy-2/480.avif',
    '/content/images/mid-1/480.avif',
    '/content/images/mid-2/480.avif',
  ])
})

test('fails only when the heaviest constrained package exceeds 2 MB', () => {
  const ok = evaluateOfflineBudgets([
    { tier: 'constrained', estimatedBytes: OFFLINE_SOLO_BUDGETS.constrained, cities: ['a'] },
    { tier: 'normal', estimatedBytes: OFFLINE_SOLO_BUDGETS.normal, cities: ['a'] },
  ])
  assert.deepEqual(ok.failures, [])

  const over = evaluateOfflineBudgets([
    { tier: 'constrained', estimatedBytes: OFFLINE_SOLO_BUDGETS.constrained + 1, cities: ['caxambu', 'goncalves'] },
  ])
  assert.deepEqual(over.failures, [
    `solo constrained ${OFFLINE_SOLO_BUDGETS.constrained + 1} B exceeds budget ${OFFLINE_SOLO_BUDGETS.constrained} B (caxambu, goncalves)`,
  ])
})
