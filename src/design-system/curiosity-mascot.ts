import type { MascotPose } from '../brand/mascote'

export type CuriositySpeechTone = 'correct' | 'wrong' | 'timeout' | 'note'

/**
 * Curiosity always uses the corner-peek pose — the guide peeks in to tell
 * the local fact. Win/lose tone stays on the feedback panel chrome.
 */
export function selectCuriosityMascot(tone: CuriositySpeechTone): MascotPose {
  void tone
  return 'canto'
}
