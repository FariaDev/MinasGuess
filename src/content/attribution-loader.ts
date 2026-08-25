import attributionBundleJson from './generated/attributions.json'
import attributionBundleUrl from './generated/attributions.json?url'
import type { AttributionBundle } from './schema'

/** Unit tests render screens directly; production screens receive the lazy-loaded bundle. */
export const testAttributionBundle = import.meta.env.PROD
  ? null
  : attributionBundleJson as AttributionBundle

let attributionBundlePromise: Promise<AttributionBundle> | null = null

export function loadAttributionBundle(): Promise<AttributionBundle> {
  if (testAttributionBundle) return Promise.resolve(testAttributionBundle)
  attributionBundlePromise ??= fetch(attributionBundleUrl).then(async (response) => {
    if (!response.ok) throw new Error(`Could not load image credits (${response.status})`)
    return await response.json() as AttributionBundle
  })
  return attributionBundlePromise
}

export function requireAttributionBundle(bundle: AttributionBundle | null | undefined): AttributionBundle {
  if (!bundle) throw new Error('Image credits were not loaded for this screen')
  return bundle
}
