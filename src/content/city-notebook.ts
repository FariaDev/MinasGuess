import { currentClueMedia, type ClueMedia } from './asset-loader'
import type { AttributionBundle, ContentManifest } from './schema'

export type CityNotebookImage = Readonly<{
  order: number
  media: ClueMedia
  label: string
  credit: {
    title: string
    author: string
    credit: string
    processing: string
    sourceUrl: string
    licenseName: string
    licenseUrl: string | null
  }
}>

export type CityNotebookEntry = Readonly<{
  id: string
  name: string
  curiosity: string
  reasonToVisit: string
  experiences: readonly string[]
  travelProfiles: readonly string[]
  idealStay: 'bate-volta' | 'um-dia' | 'fim-de-semana'
  nearbyCities: readonly Readonly<{
    id: string
    name: string
  }>[]
  images: readonly CityNotebookImage[]
}>

export function cityNotebookEntry(
  content: ContentManifest,
  attributions: AttributionBundle,
  cityId: string,
): CityNotebookEntry {
  const city = content.cities.find((candidate) => candidate.id === cityId)
  if (!city) throw new Error(`City notebook city not found: ${cityId}`)
  if (city.imageIds.length < 2 || city.imageIds.length > 4) {
    throw new Error(`City notebook requires two to four images: city=${cityId}, found=${city.imageIds.length}`)
  }

  const nearbyCities = city.nearbyCityIds.map((nearbyCityId) => {
    const nearbyCity = content.cities.find((candidate) => candidate.id === nearbyCityId)
    if (!nearbyCity) throw new Error(`City notebook nearby city not found: city=${cityId}, nearby=${nearbyCityId}`)
    return { id: nearbyCity.id, name: nearbyCity.name }
  })

  const images = city.imageIds.map((imageId, order) => {
    const asset = content.assets.find((candidate) => candidate.id === imageId)
    if (!asset) throw new Error(`City notebook image asset not found: city=${cityId}, image=${imageId}`)
    if (asset.cityId !== cityId) {
      throw new Error(`City notebook image belongs to another city: city=${cityId}, image=${imageId}, assetCity=${asset.cityId}`)
    }

    const attribution = attributions.attributions.find((candidate) => candidate.id === asset.attributionId)
    if (!attribution) {
      throw new Error(`City notebook attribution not found: city=${cityId}, image=${imageId}, attribution=${asset.attributionId}`)
    }
    if (attribution.cityId !== cityId) {
      throw new Error(`City notebook attribution belongs to another city: city=${cityId}, image=${imageId}, attributionCity=${attribution.cityId}`)
    }

    return {
      order,
      media: currentClueMedia(content, cityId, order),
      label: attribution.landmark,
      credit: {
        title: attribution.title,
        author: attribution.author,
        credit: attribution.credit,
        processing: attribution.processing,
        sourceUrl: attribution.sourceUrl,
        licenseName: attribution.license.name,
        licenseUrl: attribution.license.url,
      },
    }
  })

  return {
    id: city.id,
    name: city.name,
    curiosity: city.curiosity,
    reasonToVisit: city.reasonToVisit,
    experiences: [...city.experiences],
    travelProfiles: [...city.travelProfiles],
    idealStay: city.idealStay,
    nearbyCities,
    images,
  }
}
