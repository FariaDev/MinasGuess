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
    assetSrc: '/collectibles/fetimons/lobino.png',
    accessibleDescription: 'Fetimon azul em um pequeno veículo espacial.',
  },
  {
    id: 'tourelo',
    name: 'Tourelo',
    assetSrc: '/collectibles/fetimons/tourelo.png',
    accessibleDescription: 'Fetimon verde sentado com equipamentos de viagem.',
  },
  {
    id: 'capirina',
    name: 'Capirina',
    assetSrc: '/collectibles/fetimons/capirina.png',
    accessibleDescription: 'Fetimon rosa usando um moletom claro.',
  },
] as const

export const FETIMON_PLACEMENTS: readonly FetimonPlacement[] = [
  {
    fetimonId: 'lobino',
    imageId: 'varginha-2',
    topPercent: 31.8,
    leftPercent: 20.3,
    compactTopPercent: 37,
    compactLeftPercent: 45,
    widthPercent: 11.6,
    artScalePercent: 58,
  },
  {
    fetimonId: 'tourelo',
    imageId: 'caxambu-2',
    topPercent: 33.1,
    leftPercent: 81,
    compactTopPercent: 38,
    compactLeftPercent: 13,
    widthPercent: 11.2,
    artScalePercent: 58,
  },
  {
    fetimonId: 'capirina',
    imageId: 'passa-quatro-2',
    topPercent: 67.8,
    leftPercent: 40.3,
    compactTopPercent: 44,
    compactLeftPercent: 48,
    widthPercent: 11.2,
    artScalePercent: 56,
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

export function fetimonPlacementForImage(imageId: string): FetimonPlacement | null {
  return FETIMON_PLACEMENTS.find((placement) => placement.imageId === imageId) ?? null
}
