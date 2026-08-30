import landingManifestJson from '../content/generated/landing-manifest.json'
import { mediaFromAsset } from '../content/asset-loader'
import type { LandingManifest } from '../content/landing-manifest'
import type { HomeRoutePreviews } from '../screens/Home'

const landingManifest = landingManifestJson as LandingManifest

export const homeLandingContent = Object.freeze({
  clues: landingManifest.clues.map(mediaFromAsset),
  routePreviews: Object.fromEntries(landingManifest.routePreviews.map((preview) => [
    preview.routeId,
    {
      media: mediaFromAsset(preview.asset),
      featuredCity: preview.featuredCity,
      cityNames: preview.cityNames,
    },
  ])) as HomeRoutePreviews,
})
