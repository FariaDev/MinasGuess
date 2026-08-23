import type { FetimonId } from './catalog'

export type UnlockedSecretFeedback = Readonly<{
  id: string
  title: string
}>

export type FetimonDiscoveryFeedback = Readonly<{
  fetimonId: FetimonId
  fetimonName: string
  discovery: 'new' | 'repeat'
  freeHint: boolean
  foundCount: number
  totalCount: number
  unlockedSecrets: readonly UnlockedSecretFeedback[]
}>

export type DiscoverFetimon = (id: FetimonId) => FetimonDiscoveryFeedback | void
