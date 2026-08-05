import type { MascotPose } from '../brand/mascote'
import type { GameResult } from '../game-core'
import { isVictoryResult } from './result-victory'

/**
 * Same band as the final result SFX in `finish-match` (`resultCue`):
 * - timeout → derrota/suspense → triste
 * - hits ≥ half → finalVictory → corrida
 * - otherwise → finalDefeat → triste
 */
export function selectResultMascot(result: GameResult): MascotPose {
  if (isVictoryResult(result)) return 'corrida'
  return 'triste'
}
