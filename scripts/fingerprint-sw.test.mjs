import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  SW_FINGERPRINT_PLACEHOLDER,
  assertServiceWorkerFingerprint,
  fingerprintTemplateAndAssets,
  renderServiceWorker,
} from './fingerprint-sw.mjs'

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
