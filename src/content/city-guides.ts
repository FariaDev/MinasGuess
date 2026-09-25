/**
 * Cities that have a published visit guide under their own screen.
 *
 * Keep this list tiny and free of editorial copy: it is imported by the Home,
 * the Collection and the router, while the guide text itself lives in the lazy
 * screen chunk so the landing page does not pay for it.
 */
export const CITY_GUIDE_CITY_IDS = ['santa-rita-do-sapucai'] as const

export type CityGuideCityId = (typeof CITY_GUIDE_CITY_IDS)[number]

/** Screen name of the published guide for `santa-rita-do-sapucai`. */
export const SANTA_RITA_GUIDE_SCREEN = 'santa-rita' as const

/** Route screen → guide city. Used by the router without loading guide copy. */
const CITY_GUIDE_CITY_BY_SCREEN: Readonly<Record<string, CityGuideCityId>> = {
  [SANTA_RITA_GUIDE_SCREEN]: 'santa-rita-do-sapucai',
}

export function cityGuideCityForScreen(screen: string): CityGuideCityId | null {
  return CITY_GUIDE_CITY_BY_SCREEN[screen] ?? null
}

export function hasCityGuide(cityId: string): cityId is CityGuideCityId {
  return (CITY_GUIDE_CITY_IDS as readonly string[]).includes(cityId)
}
