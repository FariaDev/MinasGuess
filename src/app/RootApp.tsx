import { lazy, startTransition, Suspense, useState, type ComponentType } from 'react'
import { loadContentManifest } from '../content/content-manifest'
import { Home } from '../screens/Home'
import { exhibitionSurfaceFromLocation } from '../screens/exhibition/exhibition-routes'
import { homeLandingContent } from './home-content'
import { screenFromSearch } from './routes'
import { createRootExperienceLoader } from './root-experience-loader'

const experienceLoader = createRootExperienceLoader({
  loadCore: async () => {
    const [{ App }, content] = await Promise.all([import('./App'), loadContentManifest()])
    return { App, content }
  },
  loadModeSelection: () => import('../screens/ModeSelection'),
})
type GameAppModule = Readonly<{ default: ComponentType }>
let coreGameAppModule: Promise<GameAppModule> | null = null
let modesGameAppModule: Promise<GameAppModule> | null = null
let preparedModesApp: ComponentType | null = null

const loadCoreGameApp = () => coreGameAppModule ??= (async () => {
  const { App, content } = await experienceLoader.loadCore()
  return { default: () => <App content={content} /> }
})()

const loadModesGameApp = () => modesGameAppModule ??= (async () => {
  const [{ App, content }, { ModeSelection }] = await experienceLoader.loadModes()
  const ModesApp = () => <App content={content} screens={{ ModeSelection }} />
  preparedModesApp = ModesApp
  return { default: ModesApp }
})()

const LazyGameApp = lazy(() => screenFromSearch(window.location.search) === 'modes'
  ? loadModesGameApp()
  : loadCoreGameApp())

// Exhibition surfaces have no game session or persistence and load only on their URLs.
const Exhibition = lazy(() => import('../screens/exhibition/Exhibition'))
const UnlockedCollection = lazy(() => import('../screens/exhibition/UnlockedCollection'))

export function RootApp() {
  const [fullApp, setFullApp] = useState(() => shouldLoadFullApp(window.location.search))
  const exhibitionSurface = exhibitionSurfaceFromLocation(window.location.search, window.location.pathname)

  if (exhibitionSurface === 'exhibition') {
    return <Suspense fallback={<main role="status">Preparando a exposição…</main>}><Exhibition /></Suspense>
  }

  if (exhibitionSurface === 'collection-unlocked') {
    return <Suspense fallback={<main role="status">Abrindo o álbum…</main>}><UnlockedCollection /></Suspense>
  }

  if (fullApp) {
    const PreparedGameApp = screenFromSearch(window.location.search) === 'modes' ? preparedModesApp : null
    return <Suspense fallback={<main role="status">Abrindo o caderno…</main>}>
      {PreparedGameApp ? <PreparedGameApp /> : <LazyGameApp />}
    </Suspense>
  }

  const open = (search: string) => {
    window.history.replaceState({}, '', search)
    startTransition(() => setFullApp(true))
  }
  const prepareGame = () => void loadModesGameApp()

  return <Suspense fallback={<main role="status">Abrindo o caderno…</main>}>
    <Home
      clues={homeLandingContent.clues}
      routePreviews={homeLandingContent.routePreviews}
      onChooseMode={() => open('?screen=modes')}
      onPrepareModes={prepareGame}
      onChooseRoute={(routeId) => open(`?screen=modes&route=${encodeURIComponent(routeId)}`)}
      onCollection={() => open('?screen=collection')}
      onCredits={() => open('?screen=credits')}
    />
  </Suspense>
}

function shouldLoadFullApp(search: string): boolean {
  if (screenFromSearch(search) !== 'home') return true
  const params = new URLSearchParams(search)
  return import.meta.env.DEV && params.has('prototype')
}
