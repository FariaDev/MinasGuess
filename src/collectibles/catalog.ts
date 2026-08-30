export const FETIMON_IDS = ['lobino', 'tourelo', 'capirina'] as const

export type FetimonId = (typeof FETIMON_IDS)[number]

export type FetimonDefinition = Readonly<{
  id: FetimonId
  name: string
  assetSrc: string
  accessibleDescription: string
}>

export type FetimonPlacement = Readonly<{
  fetimonId: FetimonId
  imageId: string
  topPercent: number
  leftPercent: number
  compactTopPercent: number
  compactLeftPercent: number
  widthPercent: number
  artScalePercent: number
}>

export const FETIMONS: readonly FetimonDefinition[] = [
  {
    id: 'lobino',
    name: 'Lobino',
    assetSrc: '/collectibles/fetimons/lobino.webp',
    accessibleDescription: 'Fetimon azul em um pequeno veículo espacial.',
  },
  {
    id: 'tourelo',
    name: 'Tourelo',
    assetSrc: '/collectibles/fetimons/tourelo.webp',
    accessibleDescription: 'Fetimon verde sentado com equipamentos de viagem.',
  },
  {
    id: 'capirina',
    name: 'Capirina',
    assetSrc: '/collectibles/fetimons/capirina.webp',
    accessibleDescription: 'Fetimon rosa usando um moletom claro.',
  },
] as const

export function isFetimonId(value: unknown): value is FetimonId {
  return typeof value === 'string' && (FETIMON_IDS as readonly string[]).includes(value)
}

export function fetimonById(id: FetimonId): FetimonDefinition {
  const fetimon = FETIMONS.find((candidate) => candidate.id === id)
  if (!fetimon) throw new Error(`Unknown Fetimon: ${id}`)
  return fetimon
}
