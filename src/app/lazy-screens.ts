import { lazy } from 'react'

const loadCollection = () => import('../screens/Collection')
const loadCompetitionHandoff = () => import('../screens/CompetitionHandoff')
const loadCompetitionSetup = () => import('../screens/CompetitionSetup')
const loadCompetitionSummary = () => import('../screens/CompetitionSummary')
const loadCredits = () => import('../screens/Credits')
const loadCustomSetup = () => import('../screens/CustomSetup')
let resultExperienceModule: ReturnType<typeof importResultExperience> | null = null

function importResultExperience() {
  return import('../screens/ResultExperience')
}

function loadResultExperience() {
  resultExperienceModule ??= importResultExperience()
  return resultExperienceModule
}

export const LazyCollection = lazy(async () => ({
  default: (await loadCollection()).Collection,
}))

export const LazyCompetitionHandoff = lazy(async () => ({
  default: (await loadCompetitionHandoff()).CompetitionHandoff,
}))

export const LazyCompetitionSetup = lazy(async () => ({
  default: (await loadCompetitionSetup()).CompetitionSetup,
}))

export const LazyCompetitionSummary = lazy(async () => ({
  default: (await loadCompetitionSummary()).CompetitionSummary,
}))

export const LazyCredits = lazy(async () => ({
  default: (await loadCredits()).Credits,
}))

export const LazyCustomSetup = lazy(async () => ({
  default: (await loadCustomSetup()).CustomSetup,
}))

export const LazyResultExperience = lazy(async () => ({
  default: (await loadResultExperience()).ResultExperience,
}))

/** Starts fetching the result/journey chunk as soon as a match enters a round. */
export function preloadResultExperience(): void {
  void loadResultExperience()
}
