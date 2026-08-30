import type { ContentAsset } from './schema'
import type { ThematicRouteId } from '../game-core/thematic-routes'

export type LandingManifest = Readonly<{
  schemaVersion: 1
  sourceDigest: string
  clues: readonly ContentAsset[]
  routePreviews: readonly Readonly<{
    routeId: ThematicRouteId
    asset: ContentAsset
    featuredCity: string
    cityNames: readonly string[]
  }>[]
}>
