export type GameMode = 'classic' | 'challenge'
export type GamePhase = 'menu' | 'mode-selection' | 'active-round' | 'answered-feedback' | 'result-completed' | 'result-timeout'
export type RoundOutcome = true | false | null

/** Runtime variation chosen before a round starts; reducer stays deterministic. */
export type RoundPlan = Readonly<{
  options: readonly string[]
  initialImageIndex: number
}>

/** Per-match rules. Classic/Challenge are presets via `rulesForMode`. */
export type MatchRules = Readonly<{
  roundDurationMs: number
  totalDurationMs: number | null
  cityCount: number
  maxHints: number
  maxImages: number
}>

/** Complete deterministic match selection, created before gameplay begins. */
export type MatchPlan = Readonly<{
  mode: GameMode
  rules: MatchRules
  cityOrder: readonly string[]
  roundPlans: readonly RoundPlan[]
  cityPool?: readonly string[]
}>

export type ActiveRoundState = Readonly<{
  phase: 'active-round'
  mode: GameMode
  rules: MatchRules
  /** Optional ordered pool selected by a Personalizado thematic route. */
  cityPool?: readonly string[]
  cityOrder: readonly string[]
  roundPlans: readonly RoundPlan[]
  roundIndex: number
  score: number
  hits: number
  elapsedMs: number
  totalRemainingMs: number | null
  roundRemainingMs: number
  /** Absolute deadline used to reject input between scheduler ticks. */
  roundDeadlineAtMs?: number
  /** Absolute match deadline; absent when there is no total clock. */
  totalDeadlineAtMs?: number
  history: readonly RoundOutcome[]
  hintIndex: number
  roundPenalty: number
  /** True after a Fetimon free hint was granted this round (max one). */
  fetimonFreeHintUsed: boolean
  imageIndex: number
  /** Unique clue indices actually presented in each round reached so far. */
  viewedImageIndices: readonly (readonly number[])[]
  nowMs: number
  lastImageNavAtMs: number | null
}>

export type AnsweredFeedbackState = Omit<ActiveRoundState, 'phase'> & Readonly<{
  phase: 'answered-feedback'
  outcome: RoundOutcome
  selectedOptionIndex: number | null
  continueAvailableAtMs: number
}>

export type GameResult = Readonly<{
  mode: GameMode
  rules: MatchRules
  /** Optional ordered pool selected by a Personalizado thematic route. */
  cityPool?: readonly string[]
  status: 'completed' | 'timeout'
  cityOrder: readonly string[]
  score: number
  hits: number
  elapsedMs: number
  remainingMs: number | null
  speedBonus: number
  history: readonly RoundOutcome[]
  /** Number of rounds actually presented before completion/total timeout. */
  roundsSeen?: number
  /** Initial clue chosen for each round, used to avoid the same next start. */
  initialImageIndices?: readonly number[]
  /** Unique clue indices actually presented in every reached round. */
  viewedImageIndices?: readonly (readonly number[])[]
}>

export type GameState =
  | Readonly<{ phase: 'menu' }>
  | Readonly<{ phase: 'mode-selection' }>
  | ActiveRoundState
  | AnsweredFeedbackState
  | Readonly<{ phase: 'result-completed'; result: GameResult }>
  | Readonly<{ phase: 'result-timeout'; result: GameResult }>

export type GameEvent =
  | Readonly<{ type: 'open-mode-selection' }>
  | Readonly<{ type: 'start'; mode: GameMode; cityOrder: readonly string[]; roundPlans?: readonly RoundPlan[]; atMs: number; rules?: MatchRules; cityPool?: readonly string[] }>
  | Readonly<{ type: 'tick'; deltaMs: number; atMs?: number }>
  | Readonly<{ type: 'answer'; optionIndex: number; atMs: number }>
  | Readonly<{ type: 'hint' }>
  /** Reveal next city hint without penalty (Fetimon gift; once per round). */
  | Readonly<{ type: 'fetimon-free-hint' }>
  | Readonly<{ type: 'navigate-image'; direction: -1 | 1; atMs: number }>
  | Readonly<{ type: 'continue'; atMs: number }>
  | Readonly<{ type: 'finish'; atMs: number }>
  | Readonly<{ type: 'replay'; cityOrder: readonly string[]; roundPlans?: readonly RoundPlan[]; atMs: number; rules?: MatchRules; cityPool?: readonly string[] }>
  | Readonly<{ type: 'home' }>

export type GameClock = Readonly<{ nowMs(): number }>
export type GameRng = Readonly<{ next(): number }>
