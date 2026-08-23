import { describe, expect, it, vi } from 'vitest'
import { createBrowserAudioAdapter, type AudioElementLike } from './browser-adapter'

describe('browser audio adapter', () => {
  it('blocks playback before unlock, maps cues, deduplicates ids, and disposes', async () => {
    const created: FakeAudio[] = []
    const adapter = createBrowserAudioAdapter({ createAudio: (src) => { const audio = fakeAudio(src); created.push(audio); return audio } })
    await adapter.playCue('victory', 'cue-1')
    expect(created).toHaveLength(0)
    await adapter.unlock()
    expect(created.map((audio) => audio.src)).toEqual(['/audio/mg_audio_botao_click.mp3'])
    expect(created[0]?.volume).toBe(0)
    expect(created[0]?.play).toHaveBeenCalledOnce()
    await adapter.playCue('victory', 'cue-1')
    await adapter.playCue('victory', 'cue-1')
    await adapter.playCue('transition', 'cue-2')
    expect(created.map((audio) => audio.src)).toEqual([
      '/audio/mg_audio_botao_click.mp3',
      '/audio/mg_audio_vitoria_curta.mp3',
      '/audio/mg_audio_transicao_tela.mp3',
    ])
    expect(created[1]?.volume).toBe(0.42)
    adapter.dispose()
    await adapter.playCue('defeat', 'cue-after-dispose')
    expect(created).toHaveLength(3)
  })

})

type FakeAudio = AudioElementLike & { src: string }
function fakeAudio(src: string): FakeAudio {
  return {
    src,
    loop: false,
    volume: 1,
    play: vi.fn(async () => undefined) as unknown as () => Promise<void>,
    pause: vi.fn() as unknown as () => void,
  }
}
