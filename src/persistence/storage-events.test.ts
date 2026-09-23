import { describe, expect, it, vi } from 'vitest'
import { watchMinasguessStorageChanges } from './storage-events'

describe('storage change watch', () => {
  it('notifies only for MinasGuess progress written by another tab', () => {
    const target = new EventTarget()
    const notify = vi.fn()
    const stopWatching = watchMinasguessStorageChanges(notify, target)

    target.dispatchEvent(new StorageEvent('storage', { key: 'outra_chave_do_origem' }))
    expect(notify).not.toHaveBeenCalled()

    target.dispatchEvent(new StorageEvent('storage', { key: 'minasguess_travel_progress_v1' }))
    expect(notify).toHaveBeenCalledOnce()

    // A cleared storage has no key and always deserves a re-read.
    target.dispatchEvent(new StorageEvent('storage', { key: null }))
    expect(notify).toHaveBeenCalledTimes(2)

    stopWatching()
    target.dispatchEvent(new StorageEvent('storage', { key: 'minasguess_secrets_v1' }))
    expect(notify).toHaveBeenCalledTimes(2)
  })

  it('stays inert without a document target', () => {
    const stopWatching = watchMinasguessStorageChanges(() => { throw new Error('must not run') }, null)
    expect(() => stopWatching()).not.toThrow()
  })
})
