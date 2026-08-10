export const POST_MATCH_TIMING = {
  cameraFocusMs: 650,
  firstPostReadableMs: 1_750,
  readablePostMs: 1_750,
  fifthInitialMs: 1_200,
  fifthAfterScrollMs: 700,
  overviewMs: 1_200,
  routeDepartureMs: 700,
  routeRevealMs: 1_050,
  routeRevealStepMs: 90,
  routeArrivalMs: 720,
  overviewFitMs: 850,
  backgroundRevealMs: 1_000,
  autoScrollMinMs: 2_200,
  autoScrollMaxMs: 5_200,
  autoScrollMsPerPixel: 10,
} as const

export function autoScrollDuration(overflowPixels: number): number {
  if (!Number.isFinite(overflowPixels) || overflowPixels <= 0) return 0
  return Math.min(
    POST_MATCH_TIMING.autoScrollMaxMs,
    Math.max(POST_MATCH_TIMING.autoScrollMinMs, Math.round(overflowPixels * POST_MATCH_TIMING.autoScrollMsPerPixel)),
  )
}
