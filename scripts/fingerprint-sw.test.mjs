import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  SW_FINGERPRINT_PLACEHOLDER,
  assertServiceWorkerFingerprint,
  fingerprintTemplateAndAssets,
  renderServiceWorker,
} from './fingerprint-sw.mjs'
import { collectManifestEntry, createOfflineAssetManifest, serializeOfflineAssetManifest } from './offline-asset-manifest.mjs'

const template = `const VERSION = 'minasguess-${SW_FINGERPRINT_PLACEHOLDER}'\n`

test('fingerprint is stable for the same template and assets', () => {
  const assets = [['brand/logo.svg', Buffer.from('logo')], ['audio/click.mp3', Buffer.from('click')]]
  const first = fingerprintTemplateAndAssets(template, assets)
  const second = fingerprintTemplateAndAssets(template, [...assets].reverse())
  assert.match(first, /^[a-f0-9]{64}$/)
  assert.equal(first, second)
})

test('fingerprint changes when an unhashed asset changes', () => {
  const first = fingerprintTemplateAndAssets(template, [['brand/logo.svg', Buffer.from('one')]])
  const second = fingerprintTemplateAndAssets(template, [['brand/logo.svg', Buffer.from('two')]])
  assert.notEqual(first, second)
})

test('generated output rejects a placeholder or a stale fingerprint', () => {
  const fingerprint = fingerprintTemplateAndAssets(template, [])
  const generated = renderServiceWorker(template, fingerprint)
  assertServiceWorkerFingerprint(generated, template, fingerprint)
  assert.throws(() => assertServiceWorkerFingerprint(template, template, fingerprint), /placeholder/)
  assert.throws(() => assertServiceWorkerFingerprint(`${generated}stale`, template, fingerprint), /does not match/)
})

test('offline manifest records exact bytes and Vite-derived profiles', () => {
  const manifest = createOfflineAssetManifest('f'.repeat(64), {
    publicAssets: [
      { url: '/content/images/city/480.webp', content: Buffer.from('city'), group: 'content', role: 'editorial-image', tiers: ['normal', 'constrained'], profiles: ['solo', 'competition'] },
      { url: '/fonts/game.woff2', content: Buffer.from('font'), group: 'shared', role: 'font', tiers: ['normal', 'constrained'], profiles: ['solo', 'competition'] },
    ],
    shellAssets: [
      { url: '/assets/index-abc.js', content: Buffer.from('entry'), group: 'shell', role: 'application-shell', tiers: ['normal', 'constrained'], profiles: ['solo', 'competition'] },
    ],
    profiles: { solo: ['/assets/index-abc.js'], competition: ['/assets/index-abc.js'] },
  })

  assert.equal(manifest.assets['/content/images/city/480.webp'].bytes, 4)
  assert.equal(manifest.assets['/content/images/city/480.webp'].role, 'editorial-image')
  assert.deepEqual(manifest.assets['/content/images/city/480.webp'].tiers, ['normal', 'constrained'])
  assert.equal(manifest.assets['/fonts/game.woff2'].group, 'shared')
  assert.deepEqual(manifest.assets['/assets/index-abc.js'].profiles, ['solo', 'competition'])
  assert.equal(Buffer.byteLength(serializeOfflineAssetManifest(manifest)), Buffer.byteLength(`${JSON.stringify(manifest)}\n`))
})

test('offline shell includes both HTML navigation and its module entry', () => {
  const selected = new Set()
  collectManifestEntry('index.html', {
    'index.html': { file: 'assets/index-hash.js', imports: ['_shared.js'], css: ['assets/index-hash.css'] },
    '_shared.js': { file: 'assets/shared-hash.js' },
  }, selected)
  assert.deepEqual([...selected].sort(), [
    '/',
    '/assets/index-hash.css',
    '/assets/index-hash.js',
    '/assets/shared-hash.js',
  ])
})
