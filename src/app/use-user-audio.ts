import { useCallback, useEffect, useRef } from 'react'
import type { BrowserAudioAdapter } from '../audio'

export type UserCue = (cue: Parameters<BrowserAudioAdapter['playCue']>[0], cueId: string) => void

/** Owns browser audio activation, StrictMode-safe disposal, and unique interaction cue ids. */
export function useUserAudio(audio: BrowserAudioAdapter): UserCue {
  const disposeTimerRef = useRef<number | null>(null)
  const cueSequenceRef = useRef(0)

  useEffect(() => {
    if (disposeTimerRef.current !== null) {
      window.clearTimeout(disposeTimerRef.current)
      disposeTimerRef.current = null
    }
    return () => {
      disposeTimerRef.current = window.setTimeout(() => audio.dispose(), 0)
    }
  }, [audio])

  useEffect(() => {
    const removeListeners = () => {
      window.removeEventListener('pointerdown', unlockFromInteraction, true)
      window.removeEventListener('keydown', unlockFromInteraction, true)
    }
    const unlockFromInteraction = () => {
      removeListeners()
      void audio.unlock()
    }
    window.addEventListener('pointerdown', unlockFromInteraction, true)
    window.addEventListener('keydown', unlockFromInteraction, true)
    return removeListeners
  }, [audio])

  return useCallback((cue, cueId) => {
    cueSequenceRef.current += 1
    const occurrenceId = `${cueId}:interaction:${cueSequenceRef.current}`
    void audio.unlock().then(() => audio.playCue(cue, occurrenceId))
  }, [audio])
}
