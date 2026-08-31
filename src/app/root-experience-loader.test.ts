import { describe, expect, it, vi } from 'vitest'
import { createRootExperienceLoader } from './root-experience-loader'

describe('root experience loader', () => {
  it('starts the app core and ModeSelection in parallel', async () => {
    let releaseCore!: (value: string) => void
    let releaseModes!: () => void
    const core = new Promise<string>((resolve) => { releaseCore = resolve })
    const modes = new Promise<void>((resolve) => { releaseModes = resolve })
    const loadCore = vi.fn(() => core)
    const loadModeSelection = vi.fn(() => modes)
    const loader = createRootExperienceLoader({ loadCore, loadModeSelection })

    const pending = loader.loadModes()

    expect(loadCore).toHaveBeenCalledOnce()
    expect(loadModeSelection).toHaveBeenCalledOnce()

    releaseCore('ready')
    releaseModes()
    await expect(pending).resolves.toEqual(['ready', undefined])
  })

  it('deduplicates preparation across image readiness and user intent', async () => {
    const loadCore = vi.fn(async () => 'ready')
    const loadModeSelection = vi.fn(async () => undefined)
    const loader = createRootExperienceLoader({ loadCore, loadModeSelection })

    await Promise.all([loader.loadModes(), loader.loadModes(), loader.loadCore()])

    expect(loadCore).toHaveBeenCalledOnce()
    expect(loadModeSelection).toHaveBeenCalledOnce()
  })
})
