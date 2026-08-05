import { FETIMONS, type FetimonId, isFetimonId } from '../collectibles/catalog'
import { MASCOT_POSES } from '../brand/mascote'
import type { CompetitionAvatarId, CompetitionPlayerId } from './types'

export type CompetitionAvatar = Readonly<{
  id: CompetitionAvatarId
  name: string
  assetSrc: string
}>

export const COMPETITION_AVATARS: readonly CompetitionAvatar[] = [
  {
    id: 'mascote',
    name: 'Queijim',
    assetSrc: MASCOT_POSES.festa.webp,
  },
  ...FETIMONS.map((fetimon) => ({
    id: fetimon.id as CompetitionAvatarId,
    name: fetimon.name,
    assetSrc: fetimon.assetSrc,
  })),
]

export function isCompetitionAvatarId(value: unknown): value is CompetitionAvatarId {
  return value === 'mascote' || isFetimonId(value)
}

export function competitionAvatarById(id: CompetitionAvatarId): CompetitionAvatar {
  const avatar = COMPETITION_AVATARS.find((candidate) => candidate.id === id)
  if (!avatar) throw new Error(`Unknown competition avatar: ${id}`)
  return avatar
}

export function defaultAvatarForPlayer(playerId: CompetitionPlayerId): CompetitionAvatarId {
  return playerId === 'p1' ? 'mascote' : 'lobino'
}

/** Prefer typed name; else avatar name; else Jogador 1/2. */
export function resolvePlayerDisplayName(
  rawName: string,
  avatarId: CompetitionAvatarId,
  playerId: CompetitionPlayerId,
): string {
  const trimmed = rawName.trim().slice(0, 20)
  if (trimmed.length > 0) return trimmed
  return competitionAvatarById(avatarId).name || (playerId === 'p1' ? 'Jogador 1' : 'Jogador 2')
}

export function isFetimonAvatar(id: CompetitionAvatarId): id is FetimonId {
  return isFetimonId(id)
}
