import { createElement, lazy } from 'react'
import { loadAttributionBundle } from '../content/attribution-loader'

const loadCompetitionHandoff = () => import('../screens/CompetitionHandoff')
const loadCompetitionSetup = () => import('../screens/CompetitionSetup')
const loadCompetitionSummary = () => import('../screens/CompetitionSummary')
const loadCustomSetup = () => import('../screens/CustomSetup')
let modeSelectionModule: ReturnType<typeof importModeSelectionScreen> | null = null
let quizModule: ReturnType<typeof importQuizScreen> | null = null
let resultExperienceModule: ReturnType<typeof importResultExperienceScreen> | null = null

async function importModeSelectionScreen() {
  return { default: (await import('../screens/ModeSelection')).ModeSelection }
}

async function importQuizScreen() {
  return { default: (await import('../screens/Quiz')).Quiz }
}

function loadModeSelectionScreen() {
  modeSelectionModule ??= importModeSelectionScreen()
  return modeSelectionModule
}

function loadQuizScreen() {
  quizModule ??= importQuizScreen()
  return quizModule
}

async function loadCollectionScreen() {
  const [{ Collection }, attributionBundle] = await Promise.all([
    import('../screens/Collection'),
    loadAttributionBundle(),
  ])
  const CollectionScreen = (props: Parameters<typeof Collection>[0]) => createElement(Collection, {
    ...props,
    attributionBundle,
  })
  return { default: CollectionScreen }
}

async function loadCreditsScreen() {
  const [{ Credits }, attributionBundle] = await Promise.all([
    import('../screens/Credits'),
    loadAttributionBundle(),
  ])
  const CreditsScreen = (props: Parameters<typeof Credits>[0]) => createElement(Credits, {
    ...props,
    attributionBundle,
  })
  return { default: CreditsScreen }
}

async function importResultExperienceScreen() {
  const [{ ResultExperience }, attributionBundle] = await Promise.all([
    import('../screens/ResultExperience'),
    loadAttributionBundle(),
  ])
  const ResultExperienceScreen = (props: Parameters<typeof ResultExperience>[0]) => createElement(ResultExperience, {
    ...props,
    attributionBundle,
  })
  return { default: ResultExperienceScreen }
}

function loadResultExperienceScreen() {
  resultExperienceModule ??= importResultExperienceScreen()
  return resultExperienceModule
}

export const LazyCollection = lazy(loadCollectionScreen)
export const LazyModeSelection = lazy(loadModeSelectionScreen)
export const LazyQuiz = lazy(loadQuizScreen)

export const LazyCompetitionHandoff = lazy(async () => ({
  default: (await loadCompetitionHandoff()).CompetitionHandoff,
}))

export const LazyCompetitionSetup = lazy(async () => ({
  default: (await loadCompetitionSetup()).CompetitionSetup,
}))

export const LazyCompetitionSummary = lazy(async () => ({
  default: (await loadCompetitionSummary()).CompetitionSummary,
}))

export const LazyCredits = lazy(loadCreditsScreen)

export const LazyCustomSetup = lazy(async () => ({
  default: (await loadCustomSetup()).CustomSetup,
}))

export const LazyResultExperience = lazy(loadResultExperienceScreen)

export function preloadModeSelection(): void {
  void loadModeSelectionScreen()
}

export function preloadQuiz(): void {
  void loadQuizScreen()
}

/** Starts fetching the result/journey chunk as soon as a match enters a round. */
export function preloadResultExperience(): void {
  void loadResultExperienceScreen()
}
