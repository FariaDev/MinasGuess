import { AUDIO_ASSETS, CUE_MAP, type AudioAssetName, type SemanticCue } from './manifest'

export interface AudioElementLike {
  loop: boolean
  volume: number
  play(): Promise<void>
  pause(): void
}

export interface BrowserAudioAdapter {
  unlock(): Promise<void>
  playCue(cue: SemanticCue, cueId: string): Promise<void>
  dispose(): void
}

export function createBrowserAudioAdapter(dependencies: Readonly<{
  createAudio(src: string): AudioElementLike
}>): BrowserAudioAdapter {
  let unlocked = false
  let disposed = false
  const playedCueIds = new Set<string>()

  const safePlay = async (asset: AudioAssetName): Promise<void> => {
    if (disposed || !unlocked) return
    const element = dependencies.createAudio(AUDIO_ASSETS[asset])
    element.loop = false
    // Keep SFX present without competing with the rest of the machine audio.
    element.volume = 0.42
    try { await element.play() } catch { /* autoplay/device failure is non-fatal */ }
  }

  return {
    async unlock() {
      if (disposed) return
      unlocked = true
    },
    async playCue(cue, cueId) {
      if (!unlocked || disposed) return
      if (playedCueIds.has(cueId)) return
      playedCueIds.add(cueId)
      await Promise.all(CUE_MAP[cue].map((asset) => safePlay(asset)))
    },
    dispose() {
      disposed = true
      playedCueIds.clear()
    },
  }
}
