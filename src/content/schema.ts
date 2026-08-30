import { z } from 'zod'

const routeSchema = z.string().startsWith('/')

export const travelProfileSchema = z.enum([
  'aventura',
  'artesanato',
  'aguas',
  'cafe',
  'ciencia',
  'cultura',
  'esportes',
  'familia',
  'ferrovia',
  'gastronomia',
  'historia',
  'montanha',
  'musica',
  'natureza',
  'religiao',
  'romantico',
  'rural',
])

export const responsiveVariantSchema = z.object({
  width: z.number().int().positive(),
  avif: routeSchema,
  webp: routeSchema,
  bytes: z.object({
    avif: z.number().int().positive(),
    webp: z.number().int().positive(),
  }).strict(),
  integrity: z.object({
    avif: z.string().regex(/^[a-f0-9]{64}$/),
    webp: z.string().regex(/^[a-f0-9]{64}$/),
  }).strict(),
}).strict()

export const contentAssetSchema = z.object({
  id: z.string().min(1),
  cityId: z.string().min(1),
  order: z.number().int().nonnegative(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  alt: z.string().min(1),
  dominantColor: z.string().regex(/^#[a-f0-9]{6}$/),
  variants: z.array(responsiveVariantSchema).min(1),
  fallback: z.object({
    src: routeSchema,
    width: z.number().int().positive(),
    bytes: z.number().int().positive(),
    integrity: z.string().regex(/^[a-f0-9]{64}$/),
  }).strict(),
  attributionId: z.string().min(1),
}).strict()

export const contentCitySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  question: z.string().min(1),
  curiosity: z.string().min(1),
  reasonToVisit: z.string().min(1),
  experiences: z.array(z.string().min(1)).min(2).max(3),
  travelProfiles: z.array(travelProfileSchema).min(1).max(4),
  idealStay: z.enum(['bate-volta', 'um-dia', 'fim-de-semana']),
  nearbyCityIds: z.array(z.string().min(1)).min(2).max(4),
  options: z.array(z.string().min(1)).length(4),
  /** Curated active-city candidates; runtime samples three per round. */
  distractorCityIds: z.array(z.string().min(1)).min(4).max(10),
  correctOptionIndex: z.number().int().min(1).max(4),
  hints: z.array(z.string().min(1)).length(2),
  imageIds: z.array(z.string().min(1)).min(2).max(4),
}).strict()

export const contentManifestSchema = z.object({
  schemaVersion: z.literal(2),
  sourceDigest: z.string().regex(/^[a-f0-9]{64}$/),
  cities: z.array(contentCitySchema).length(50),
  assets: z.array(contentAssetSchema).min(100).max(200),
}).strict()

export const attributionSchema = z.object({
  id: z.string().min(1),
  cityId: z.string().min(1),
  city: z.string().min(1),
  landmark: z.string().min(1),
  title: z.string().min(1),
  sourceUrl: z.string().url(),
  imageUrl: z.string().url(),
  author: z.string().min(1),
  credit: z.string().min(1),
  processing: z.string().min(1),
  license: z.object({
    name: z.string().min(1),
    url: z.string().url().nullable(),
    terms: z.string().min(1),
    attributionRequired: z.boolean(),
  }).strict(),
}).strict()

export const attributionBundleSchema = z.object({
  schemaVersion: z.literal(1),
  sourceDigest: z.string().regex(/^[a-f0-9]{64}$/),
  attributions: z.array(attributionSchema).min(100).max(200),
}).strict()

export type ContentManifest = z.infer<typeof contentManifestSchema>
export type ContentAsset = z.infer<typeof contentAssetSchema>
export type ContentCity = z.infer<typeof contentCitySchema>
export type AttributionBundle = z.infer<typeof attributionBundleSchema>
export type AttributionPreview = Readonly<{
  sourceUrl: string
  licenseName: string
  licenseUrl: string
}>
export type AttributionPreviews = Readonly<Record<string, AttributionPreview>>
