/**
 * Curated city pools used by Personalizado. They intentionally live outside
 * the editorial content files: a route is a gameplay choice, not another
 * source of city facts.
 */
export const THEMATIC_ROUTES = [
  {
    id: 'aguas',
    label: 'Águas',
    description: 'Fontes, parques e cidades das águas.',
    cityIds: [
      'pocos-de-caldas', 'caxambu', 'lambari', 'sao-lourenco', 'cambuquira',
      'baependi', 'capitolio', 'guape', 'carrancas',
    ],
  },
  {
    id: 'serras-e-cachoeiras',
    label: 'Serras e cachoeiras',
    description: 'Mantiqueira, vales e quedas d’água.',
    cityIds: [
      'itamonte', 'extrema', 'goncalves', 'passa-quatro', 'andradas',
      'aiuruoca', 'bueno-brandao', 'carrancas', 'delfim-moreira',
    ],
  },
  {
    id: 'historia',
    label: 'História',
    description: 'Centros antigos, ferrovias e memórias.',
    cityIds: [
      'campanha', 'passa-quatro', 'cruzilia', 'baependi', 'cristina',
      'pouso-alegre', 'lavras', 'ouro-fino', 'tres-coracoes',
    ],
  },
  {
    id: 'sabores-e-cafe',
    label: 'Sabores e café',
    description: 'Café de altitude, queijos e ingredientes com sotaque mineiro.',
    cityIds: [
      'tres-pontas', 'machado', 'carmo-de-minas', 'guaxupe', 'paraguacu',
      'poco-fundo', 'conceicao-dos-ouros', 'cruzilia', 'delfim-moreira',
    ],
  },
  {
    id: 'furnas',
    label: 'Furnas',
    description: 'O lago, seus cânions e um giro pelo entorno do Mar de Minas.',
    cityIds: [
      'capitolio', 'guape', 'alfenas', 'passos', 'ibiraci', 'machado',
      'paraguacu', 'tres-pontas', 'guaxupe',
    ],
  },
] as const

export type ThematicRoute = (typeof THEMATIC_ROUTES)[number]
export type ThematicRouteId = ThematicRoute['id']

export function thematicRouteById(id: ThematicRouteId | undefined): ThematicRoute | undefined {
  return THEMATIC_ROUTES.find((route) => route.id === id)
}

export function thematicRouteForCityPool(cityPool: readonly string[] | undefined): ThematicRoute | undefined {
  if (!cityPool) return undefined
  return THEMATIC_ROUTES.find((route) => route.cityIds.length === cityPool.length
    && route.cityIds.every((cityId, index) => cityPool[index] === cityId))
}
