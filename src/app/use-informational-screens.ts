import { useRef, useState } from 'react'
import { hasCityGuide, SANTA_RITA_GUIDE_SCREEN } from '../content/city-guides'
import { STORY_SCREEN } from '../content/story'
import { screenFromSearch } from './routes'

/**
 * Screens that stand apart from a match: Credits, Collection, the published city
 * guides and the story of the project. They are reachable by URL and by the Home
 * navigation.
 */
export type InformationalScreen = 'credits' | 'collection' | (typeof SANTA_RITA_GUIDE_SCREEN) | (typeof STORY_SCREEN) | null

/**
 * Routing for the informational screens, including the guide return path: the
 * guide goes back to the Collection when it was opened from a city notebook,
 * and to the landing otherwise.
 */
export function useInformationalScreens(options: Readonly<{
  /** Re-reads persisted progress before the Collection is shown. */
  refresh: () => void
  /** Restores the URL of the screen that was in front of the informational one. */
  restoreUrl: () => void
}>) {
  const { refresh, restoreUrl } = options
  const [screen, setScreen] = useState<InformationalScreen>(() => {
    const route = screenFromSearch(window.location.search)
    return route === 'credits' || route === 'collection' || route === SANTA_RITA_GUIDE_SCREEN || route === STORY_SCREEN ? route : null
  })
  const guideReturnRef = useRef<InformationalScreen>(null)

  const open = (next: Exclude<InformationalScreen, null>) => {
    if (next === 'collection') refresh()
    setScreen(next)
    window.history.replaceState({}, '', `?screen=${next}`)
  }
  const close = () => {
    setScreen(null)
    restoreUrl()
  }
  const openGuide = (cityId: string) => {
    if (!hasCityGuide(cityId)) return
    guideReturnRef.current = screen === 'collection' ? 'collection' : null
    open(SANTA_RITA_GUIDE_SCREEN)
  }
  const closeGuide = () => {
    if (guideReturnRef.current === 'collection') {
      open('collection')
      return
    }
    close()
  }

  return { screen, open, close, openGuide, closeGuide }
}
