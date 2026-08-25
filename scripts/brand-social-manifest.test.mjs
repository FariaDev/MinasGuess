import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  brandSocialManifestMatches,
  createBrandSocialManifest,
  fingerprintBrandSocialSources,
} from './brand-social-manifest.mjs'

test('accepts the committed output for the recorded renderer inputs', () => {
  const output = Buffer.from('platform-specific PNG bytes')
  const fingerprint = fingerprintBrandSocialSources([['renderer', Buffer.from('layout v1')]])
  const manifest = createBrandSocialManifest(fingerprint, output)

  assert.equal(brandSocialManifestMatches(manifest, fingerprint, output), true)
})

test('rejects changed output or renderer inputs', () => {
  const output = Buffer.from('platform-specific PNG bytes')
  const fingerprint = fingerprintBrandSocialSources([['renderer', Buffer.from('layout v1')]])
  const manifest = createBrandSocialManifest(fingerprint, output)
  const changedFingerprint = fingerprintBrandSocialSources([['renderer', Buffer.from('layout v2')]])

  assert.equal(brandSocialManifestMatches(manifest, fingerprint, Buffer.from('changed PNG')), false)
  assert.equal(brandSocialManifestMatches(manifest, changedFingerprint, output), false)
})
