/** Three Home-native route invitations, switchable with ?variant= on ?screen=home&prototype=routes. */
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Mascot } from '../../brand/Mascot'
import type { ClueMedia } from '../../content/asset-loader'
import { THEMATIC_ROUTES, type ThematicRouteId } from '../../game-core'
import { Home, type HomeRoutePreviews } from '../Home'
import { HomeRouteGallery } from '../HomeRouteGallery'
import { ResponsiveImage } from '../ResponsiveImage'
import styles from './HomeRoutePrototype.module.css'

export const HOME_ROUTE_PROTOTYPE_VARIANTS = ['continuidade', 'galeria', 'caderno'] as const
export type HomeRoutePrototypeVariant = (typeof HOME_ROUTE_PROTOTYPE_VARIANTS)[number]

export type HomeRoutePrototypeRoute = Readonly<{
  variant: HomeRoutePrototypeVariant
  routeId: ThematicRouteId
}>

const VARIANT_LABELS: Readonly<Record<HomeRoutePrototypeVariant, string>> = {
  continuidade: 'Continuidade fotográfica',
  galeria: 'Galeria editorial refinada',
  caderno: 'Caderno de viagem',
}

export function HomeRoutePrototype({
  prototype,
  clues,
  routePreviews,
  onChooseMode,
  onCollection,
  onCredits,
}: Readonly<{
  prototype: HomeRoutePrototypeRoute
  clues: readonly ClueMedia[]
  routePreviews: HomeRoutePreviews
  onChooseMode: () => void
  onCollection: () => void
  onCredits: () => void
}>) {
  const [variant, setVariant] = useState<HomeRoutePrototypeVariant>(prototype.variant)
  const [activeRouteId, setActiveRouteId] = useState<ThematicRouteId>(prototype.routeId)
  const [status, setStatus] = useState('')
  const activeRoute = THEMATIC_ROUTES.find((route) => route.id === activeRouteId) ?? THEMATIC_ROUTES[0]
  const activePreview = routePreviews[activeRoute.id]

  const replacePrototypeUrl = (nextVariant: HomeRoutePrototypeVariant, nextRouteId: ThematicRouteId) => {
    const params = new URLSearchParams(window.location.search)
    params.set('screen', 'home')
    params.set('prototype', 'routes')
    params.set('variant', nextVariant)
    params.set('route', nextRouteId)
    window.history.replaceState({}, '', `?${params.toString()}#atlas-rotas`)
  }

  const chooseVariant = (nextVariant: HomeRoutePrototypeVariant) => {
    setVariant(nextVariant)
    setStatus('')
    replacePrototypeUrl(nextVariant, activeRouteId)
  }

  const chooseRoute = (routeId: ThematicRouteId) => {
    setActiveRouteId(routeId)
    setStatus('')
    replacePrototypeUrl(variant, routeId)
  }

  const previewRoute = () => setStatus(`Prévia selecionada: ${activeRoute.label}. Nenhuma partida foi iniciada.`)

  return <>
    <Home
      clues={clues}
      routePreviews={routePreviews}
      routeSection={variant === 'continuidade'
        ? <ContinuityVariant
          activeRouteId={activeRouteId}
          onChooseRoute={chooseRoute}
          onPreviewRoute={previewRoute}
          routePreviews={routePreviews}
        />
        : variant === 'galeria'
          ? <HomeRouteGallery
            activeRouteId={activeRouteId}
            routePreviews={routePreviews}
            onSelectRoute={chooseRoute}
            onExploreRoute={previewRoute}
          />
          : <NotebookVariant
            activeRouteId={activeRouteId}
            onChooseRoute={chooseRoute}
            onPreviewRoute={previewRoute}
            routePreviews={routePreviews}
          />}
      onChooseMode={onChooseMode}
      onCollection={onCollection}
      onCredits={onCredits}
    />
    <p className={styles.prototypeStatus} aria-live="polite">{status}</p>
    <PrototypeSwitcher current={variant} onChange={chooseVariant} />
    <span className={styles.prototypeState} aria-hidden="true">
      Rota mantida entre as opções: {activePreview.featuredCity}
    </span>
  </>
}

type VariantProps = Readonly<{
  activeRouteId: ThematicRouteId
  routePreviews: HomeRoutePreviews
  onChooseRoute: (routeId: ThematicRouteId) => void
  onPreviewRoute: () => void
}>

function ContinuityVariant({ activeRouteId, routePreviews, onChooseRoute, onPreviewRoute }: VariantProps) {
  const activeRoute = THEMATIC_ROUTES.find((route) => route.id === activeRouteId) ?? THEMATIC_ROUTES[0]
  const preview = routePreviews[activeRoute.id]

  return <section className={`${styles.routeSection} ${styles.continuity}`} id="atlas-rotas" aria-labelledby="routes-continuity-title">
    <header className={styles.continuityIntro}>
      <div>
        <span className={styles.eyebrow}>A viagem continua depois do palpite</span>
        <h2 id="routes-continuity-title">Escolha uma paisagem para seguir.</h2>
      </div>
      <p>Cada tema mistura cidades, histórias e lugares reais — como folhear o próximo trecho da viagem.</p>
    </header>

    <RouteWords activeRouteId={activeRouteId} onChooseRoute={onChooseRoute} />

    <div className={styles.continuityFeature} key={activeRoute.id}>
      <figure className={styles.photoStack}>
        <span className={styles.photoSheet} aria-hidden="true" />
        <span className={styles.photoSheet} aria-hidden="true" />
        <div className={styles.photoFrame}>
          <ResponsiveImage media={preview.media} alt={preview.media.alt} preferredFormat="webp" sizes="(max-width: 50rem) calc(100vw - 3rem), 54vw" />
          <figcaption><span>Uma parada da rota</span><strong>{preview.featuredCity}</strong></figcaption>
        </div>
      </figure>
      <div className={styles.continuityCopy}>
        <span className={styles.routeKicker}>Rota {activeRoute.label}</span>
        <h3>{activeRoute.description}</h3>
        <p>Você pode encontrar {humanList(preview.cityNames)} — e outras paisagens pelo caminho.</p>
        <button className={styles.primaryButton} type="button" onClick={onPreviewRoute}>
          Viajar por essa rota <span aria-hidden="true">↗</span>
        </button>
      </div>
    </div>
  </section>
}

function NotebookVariant({ activeRouteId, routePreviews, onChooseRoute, onPreviewRoute }: VariantProps) {
  const activeRoute = THEMATIC_ROUTES.find((route) => route.id === activeRouteId) ?? THEMATIC_ROUTES[0]
  const preview = routePreviews[activeRoute.id]
  const activeTabRef = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const centerActiveTab = () => window.requestAnimationFrame(() => {
      const active = activeTabRef.current
      const tabs = active?.parentElement
      if (!active || !tabs) return
      const activeRect = active.getBoundingClientRect()
      const tabsRect = tabs.getBoundingClientRect()
      tabs.scrollLeft += activeRect.left - tabsRect.left - (tabs.clientWidth - activeRect.width) / 2
    })
    const frame = centerActiveTab()
    window.addEventListener('resize', centerActiveTab)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', centerActiveTab)
    }
  }, [activeRouteId])

  return <section className={`${styles.routeSection} ${styles.notebookSection}`} id="atlas-rotas" aria-labelledby="routes-notebook-title">
    <header className={styles.notebookIntro}>
      <span className={styles.eyebrow}>Seu guia pelo Sul de Minas</span>
      <h2 id="routes-notebook-title">Abra o caderno por onde der vontade.</h2>
    </header>

    <div className={styles.notebookTabs} role="tablist" aria-label="Capítulos do guia">
      {THEMATIC_ROUTES.map((route) => <button
        aria-controls="route-notebook-page"
        aria-selected={route.id === activeRouteId}
        className={styles.notebookTab}
        key={route.id}
        onClick={() => onChooseRoute(route.id)}
        ref={route.id === activeRouteId ? activeTabRef : undefined}
        role="tab"
        type="button"
      >{route.label}</button>)}
    </div>

    <article className={styles.notebook} id="route-notebook-page" key={activeRoute.id} role="tabpanel">
      <div className={styles.notebookPhotoPage}>
        <figure>
          <ResponsiveImage media={preview.media} alt={preview.media.alt} preferredFormat="webp" sizes="(max-width: 50rem) calc(100vw - 4rem), 42vw" />
          <figcaption>{preview.featuredCity} · Sul de Minas</figcaption>
        </figure>
        <span className={styles.handNote}>Comece por aqui ↗</span>
      </div>
      <div className={styles.notebookCopyPage}>
        <span className={styles.routeKicker}>Capítulo aberto · {activeRoute.label}</span>
        <h3>{activeRoute.description}</h3>
        <p>Uma seleção para reconhecer pela foto e depois descobrir com calma.</p>
        <ol className={styles.notebookStops} aria-label={`Paradas sugeridas para ${activeRoute.label}`}>
          {preview.cityNames.map((cityName, index) => <li key={cityName}>
            <span>{String(index + 1).padStart(2, '0')}</span>{cityName}
          </li>)}
        </ol>
        <button className={styles.primaryButton} type="button" onClick={onPreviewRoute}>
          Levar este roteiro para o jogo <span aria-hidden="true">↗</span>
        </button>
        <Mascot className={styles.notebookMascot} pose="bussola" />
      </div>
    </article>
  </section>
}

function RouteWords({ activeRouteId, onChooseRoute }: Readonly<{
  activeRouteId: ThematicRouteId
  onChooseRoute: (routeId: ThematicRouteId) => void
}>) {
  return <nav className={styles.routeWords} aria-label="Escolher uma rota temática">
    {THEMATIC_ROUTES.map((route) => <button
      aria-pressed={route.id === activeRouteId}
      key={route.id}
      onClick={() => onChooseRoute(route.id)}
      type="button"
    >{route.label}</button>)}
  </nav>
}

function PrototypeSwitcher({ current, onChange }: Readonly<{
  current: HomeRoutePrototypeVariant
  onChange: (variant: HomeRoutePrototypeVariant) => void
}>) {
  const currentIndex = HOME_ROUTE_PROTOTYPE_VARIANTS.indexOf(current)
  const cycle = (direction: -1 | 1) => {
    const nextIndex = (currentIndex + direction + HOME_ROUTE_PROTOTYPE_VARIANTS.length) % HOME_ROUTE_PROTOTYPE_VARIANTS.length
    onChange(HOME_ROUTE_PROTOTYPE_VARIANTS[nextIndex]!)
  }

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target?.matches('input, textarea, select, [contenteditable="true"]')) return
      if (event.key === 'ArrowLeft') cycle(-1)
      if (event.key === 'ArrowRight') cycle(1)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  })

  return <nav className={styles.prototypeSwitcher} aria-label="Alternar protótipos de rotas">
    <button aria-label="Ver protótipo anterior" onClick={() => cycle(-1)} type="button">←</button>
    <p><span>Protótipo {currentIndex + 1} de 3</span><strong>{VARIANT_LABELS[current]}</strong></p>
    <button aria-label="Ver próximo protótipo" onClick={() => cycle(1)} type="button">→</button>
  </nav>
}

function humanList(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`
}
