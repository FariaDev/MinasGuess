import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BUNDLE_BUDGETS, evaluateBundleBudget, findEntryName } from './bundle-budget.mjs'

test('finds the entry chunk referenced by the HTML module script', () => {
  assert.equal(findEntryName('<script type="module" crossorigin src="/assets/index-abc.js"></script>'), 'index-abc.js')
  assert.equal(findEntryName('<script type="module" src="/assets/vendor.js?x=1"></script>'), 'vendor.js')
  assert.equal(findEntryName('<script defer src="https://static.cloudflareinsights.com/beacon.min.js"></script>'), null)
  assert.equal(findEntryName('<link rel="modulepreload" href="/assets/index-abc.js">'), null)
})

test('enforces entry, largest chunk, and total budgets independently', () => {
  const ok = evaluateBundleBudget('entry.js', new Map([
    ['entry.js', BUNDLE_BUDGETS.entry],
    ['lazy.js', BUNDLE_BUDGETS.largest],
  ]))
  assert.equal(ok.totalBytes, 1_000_000)
  assert.deepEqual(ok.failures, [`total JS 1000000 B exceeds budget ${BUNDLE_BUDGETS.total} B`])

  const tooLarge = evaluateBundleBudget('entry.js', new Map([
    ['entry.js', BUNDLE_BUDGETS.entry + 1],
    ['lazy.js', 1],
  ]))
  assert.deepEqual(tooLarge.failures, [
    `entry entry.js (${BUNDLE_BUDGETS.entry + 1} B) exceeds budget ${BUNDLE_BUDGETS.entry} B`,
    `largest chunk entry.js (${BUNDLE_BUDGETS.entry + 1} B) exceeds budget ${BUNDLE_BUDGETS.largest} B`,
  ])
})
