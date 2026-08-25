import { createHash } from 'node:crypto'

export function sha256(content) {
  return createHash('sha256').update(content).digest('hex')
}

export function fingerprintBrandSocialSources(sources) {
  const hash = createHash('sha256')
  for (const [name, content] of sources) {
    hash.update(`${name}\0${content.length}\0`)
    hash.update(content)
  }
  return hash.digest('hex')
}

export function createBrandSocialManifest(sourceFingerprint, output) {
  return {
    schemaVersion: 1,
    sourceFingerprint,
    outputSha256: sha256(output),
    width: 1200,
    height: 630,
  }
}

export function brandSocialManifestMatches(manifest, sourceFingerprint, output) {
  return manifest?.schemaVersion === 1
    && manifest.sourceFingerprint === sourceFingerprint
    && manifest.outputSha256 === sha256(output)
    && manifest.width === 1200
    && manifest.height === 630
}
