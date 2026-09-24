export type ExhibitionSurface = 'exhibition' | 'collection-unlocked'

/** Dedicated exhibition URLs stay out of the public navbar and out of the game session. */
export function exhibitionSurfaceFromLocation(
  search: string,
  pathname = '/',
): ExhibitionSurface | null {
  const screen = new URLSearchParams(search).get('screen')
  if (screen === 'exhibition') return 'exhibition'
  if (screen === 'collection-unlocked') return 'collection-unlocked'
  if (screen) return null

  const path = pathname.replace(/\/+$/, '') || '/'
  if (path === '/colecao' || path === '/collection-unlocked') return 'collection-unlocked'
  return null
}
