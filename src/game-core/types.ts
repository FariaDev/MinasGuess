export type GameMode = 'classic' | 'challenge'
export type GamePhase = 'menu' | 'mode-selection' | 'active-round' | 'answered-feedback' | 'result-completed' | 'result-timeout'
export type RoundOutcome = true | false | null

/** Per-match rules. Classic/Challenge are presets via `rulesForMode`. */
export type MatchRules = Readonly<{
  roundDurationMs: number
  totalDurationMs: number | null
  cityCount: number
  maxHints: number
  maxImages: number
}>

export type ActiveRoundState = Readonly<{
  phase: 'active-round'
  mode: GameMode
  rules: MatchRules
  cityOrder: readonly string[]
  roundIndex: number
  score: number
  hits: number
  elapsedMs: number
  totalRemainingMs: number | null
  roundRemainingMs: number
  history: readonly RoundOutcome[]
  hintIndex: number
  roundPenalty: number
  /** True after a Fetimon free hint was granted this round (max one). */
  fetimonFreeHintUsed: boolean
  imageIndex: number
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
  status: 'completed' | 'timeout'
  cityOrder: readonly string[]
  score: number
  hits: number
  elapsedMs: number
  remainingMs: number | null
  speedBonus: number
  history: readonly RoundOutcome[]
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
  | Readonly<{ type: 'start'; mode: GameMode; cityOrder: readonly string[]; atMs: number; rules?: MatchRules }>
  | Readonly<{ type: 'tick'; deltaMs: number }>
  | Readonly<{ type: 'answer'; optionIndex: number; atMs: number }>
  | Readonly<{ type: 'hint' }>
  /** Reveal next city hint without penalty (Fetimon gift; once per round). */
  | Readonly<{ type: 'fetimon-free-hint' }>
  | Readonly<{ type: 'navigate-image'; direction: -1 | 1; atMs: number }>
  | Readonly<{ type: 'continue'; atMs: number }>
  | Readonly<{ type: 'finish'; atMs: number }>
  | Readonly<{ type: 'replay'; cityOrder: readonly string[]; atMs: number; rules?: MatchRules }>
  | Readonly<{ type: 'home' }>

export type GameClock = Readonly<{ nowMs(): number }>
export type GameRng = Readonly<{ next(): number }>
