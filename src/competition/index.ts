export {
  COMPETITION_AVATARS,
  competitionAvatarById,
  defaultAvatarForPlayer,
  isCompetitionAvatarId,
  isFetimonAvatar,
  resolvePlayerDisplayName,
  type CompetitionAvatar,
} from './avatars'
export {
  advanceFromLegSummary,
  advanceFromMatchSummary,
  beginPlaying,
  createCompetition,
  playerById,
  recordLeg,
} from './reducer'
export {
  COMPETITION_FORMAT_OPTIONS,
  competitionFormatLabel,
} from './format-label'
export {
  compareResults,
  isTournamentOver,
  matchWinnerFromResults,
  maxMatches,
  otherPlayer,
  resolveChampion,
  seriesLength,
  winsNeeded,
} from './rules'
export type {
  CompetitionAvatarId,
  CompetitionFormat,
  CompetitionLeg,
  CompetitionPhase,
  CompetitionPlayer,
  CompetitionPlayerId,
  CompetitionSetup,
  CompetitionState,
} from './types'
