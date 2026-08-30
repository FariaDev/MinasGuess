import { lazy, Suspense, useState, type ComponentType } from 'react'
import { loadContentManifest } from '../content/content-manifest'
import { Home } from '../screens/Home'
import { homeLandingContent } from './home-content'
import { screenFromSearch } from './routes'
import { currentNetworkPolicy } from './network-policy'

let gameAppModule: Promise<{ default: ComponentType }> | null = null
const loadGameApp = () => gameAppModule ??= (async () => {
  const [{ App }, content] = await Promise.all([import('./App'), loadContentManifest()])
  return { default: () => <App content={content} /> }
})()
const LazyGameApp = lazy(loadGameApp)

export function RootApp() {
  const [fullApp, setFullApp] = useState(() => shouldLoadFullApp(window.location.search))

  if (fullApp) return <Suspense fallback={<main role="status">Abrindo o caderno…</main>}><LazyGameApp /></Suspense>

  const open = (search: string) => {
    window.history.replaceState({}, '', search)
    setFullApp(true)
  }
  const prepareGame = () => {
    if (currentNetworkPolicy().allowIntentPreload) void loadGameApp()
  }

  return <Home
    clues={homeLandingContent.clues}
    routePreviews={homeLandingContent.routePreviews}
    onChooseMode={() => open('?screen=modes')}
    onPrepareModes={prepareGame}
    onChooseRoute={(routeId) => open(`?screen=modes&route=${encodeURIComponent(routeId)}`)}
    onCollection={() => open('?screen=collection')}
    onCredits={() => open('?screen=credits')}
  />
}

function shouldLoadFullApp(search: string): boolean {
  if (screenFromSearch(search) !== 'home') return true
  const params = new URLSearchParams(search)
  return import.meta.env.DEV && params.has('prototype')
}
