export const JOURNEY_PLAYBACK = {
  normalRate: 1,
  boostedRate: 2,
  speedRampMs: 180,
} as const

export type JourneySpeedState = Readonly<{
  rate: number
  targetRate: number
}>

export type JourneySpeedStep = Readonly<{
  state: JourneySpeedState
  scaledDeltaMs: number
}>

export function createJourneySpeedState(): JourneySpeedState {
  return {
    rate: JOURNEY_PLAYBACK.normalRate,
    targetRate: JOURNEY_PLAYBACK.normalRate,
  }
}

export function boostJourneySpeed(state: JourneySpeedState): JourneySpeedState {
  return state.targetRate === JOURNEY_PLAYBACK.boostedRate
    ? state
    : { ...state, targetRate: JOURNEY_PLAYBACK.boostedRate }
}

export function advanceJourneySpeed(state: JourneySpeedState, deltaMs: number): JourneySpeedStep {
  const safeDeltaMs = Number.isFinite(deltaMs) ? Math.max(0, deltaMs) : 0
  const fullRateRange = JOURNEY_PLAYBACK.boostedRate - JOURNEY_PLAYBACK.normalRate
  const maximumRateChange = fullRateRange * safeDeltaMs / JOURNEY_PLAYBACK.speedRampMs
  const rateDifference = state.targetRate - state.rate
  const rateChange = Math.sign(rateDifference) * Math.min(Math.abs(rateDifference), maximumRateChange)
  const nextRate = state.rate + rateChange

  return {
    state: { rate: nextRate, targetRate: state.targetRate },
    scaledDeltaMs: safeDeltaMs * (state.rate + nextRate) / 2,
  }
}
