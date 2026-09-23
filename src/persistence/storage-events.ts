/**
 * Keep the namespace literal local: importing the backup constants pulls a
 * shared chunk into the App graph and breaks the Modos prepared-asset budget
 * measured by `npm run network:check`.
 */
const MINASGUESS_KEY_PREFIX = 'minasguess_'

/**
 * Report progress written by another tab of the same origin.
 *
 * The browser fires `storage` only at the documents that did **not** make the
 * change, so the writing tab never notifies itself. Keys outside the MinasGuess
 * namespace and per-tab `sessionStorage` writes are ignored.
 */
export function watchMinasguessStorageChanges(
  onChange: () => void,
  target: EventTarget | null = documentTarget(),
): () => void {
  if (!target) return () => undefined
  const listener = (event: Event) => {
    const key = (event as Partial<StorageEvent>).key
    // `null` or `undefined` means the whole storage was replaced or cleared.
    if (typeof key === 'string' && !key.startsWith(MINASGUESS_KEY_PREFIX)) return
    onChange()
  }
  target.addEventListener('storage', listener)
  return () => target.removeEventListener('storage', listener)
}

function documentTarget(): EventTarget | null {
  return typeof window === 'undefined' ? null : window
}
