import manifestUrl from './generated/content-manifest.json?url'
import type { ContentManifest } from './schema'

let pendingManifest: Promise<ContentManifest> | null = null

/**
 * Loads the full editorial catalog only when the player leaves the landing.
 * The generated JSON remains a separately cacheable build asset instead of
 * becoming 200+ kB of JavaScript in every application chunk.
 */
export function loadContentManifest(): Promise<ContentManifest> {
  pendingManifest ??= fetch(manifestUrl, { credentials: 'same-origin' }).then(async (response) => {
    if (!response.ok) throw new Error('Não foi possível carregar o catálogo de cidades.')
    return await response.json() as ContentManifest
  })
  return pendingManifest
}

export { manifestUrl as contentManifestUrl }
