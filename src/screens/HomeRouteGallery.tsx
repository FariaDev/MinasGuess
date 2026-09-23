import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'
import { THEMATIC_ROUTES, type ThematicRouteId } from '../game-core/thematic-routes'
import type { HomeRoutePreviews } from './Home'
import { ResponsiveImage } from './ResponsiveImage'
import styles from './HomeRouteGallery.module.css'

export function HomeRouteGallery({
  activeRouteId,
  routePreviews,
  onSelectRoute,
  onExploreRoute,
}: Readonly<{
  activeRouteId: ThematicRouteId
  routePreviews: HomeRoutePreviews
  onSelectRoute: (routeId: ThematicRouteId) => void
  onExploreRoute: (routeId: ThematicRouteId) => void
}>) {
  const activeRoute = THEMATIC_ROUTES.find((route) => route.id === activeRouteId) ?? THEMATIC_ROUTES[0]
  const preview = routePreviews[activeRoute.id]
  const activeDestinationRef = useRef<HTMLLIElement>(null)
  const galleryRef = useRef<HTMLUListElement>(null)

  useLayoutEffect(() => {
    let frame = 0
    const centerActiveDestination = () => {
      window.cancelAnimationFrame(frame)
      frame = window.requestAnimationFrame(() => {
        // No segundo frame o layout do commit já foi calculado: medir aqui não
        // força reflow sincronamente (o primeiro frame roda antes da pintura).
        frame = window.requestAnimationFrame(() => {
          const active = activeDestinationRef.current
          const gallery = active?.parentElement
          if (!active || !gallery) return
          const activeRect = active.getBoundingClientRect()
          const galleryRect = gallery.getBoundingClientRect()
          const galleryWidth = gallery.clientWidth
          gallery.scrollLeft += activeRect.left - galleryRect.left - (galleryWidth - activeRect.width) / 2
        })
      })
    }

    centerActiveDestination()
    const settleTimer = window.setTimeout(centerActiveDestination, 250)
    window.addEventListener('resize', centerActiveDestination)
    return () => {
      window.clearTimeout(settleTimer)
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', centerActiveDestination)
    }
  }, [activeRouteId])

  return <section
    className={styles.routeSection}
    data-testid="home-route-gallery"
    id="atlas-rotas"
    aria-labelledby="home-route-gallery-title"
  >
    <header className={styles.galleryIntro}>
      <div>
        <span className={styles.eyebrow}>Cinco caminhos pelo Sul de Minas</span>
        <h2 id="home-route-gallery-title">Passe os olhos. Pare onde der vontade.</h2>
      </div>
      <p>Águas, serras, histórias, sabores e o Mar de Minas — cada caminho reúne lugares reais para descobrir durante e depois do jogo.</p>
    </header>

    <ul className={styles.destinationGallery} aria-label="Rotas temáticas em fotografias" ref={galleryRef}>
      {THEMATIC_ROUTES.map((route) => {
        const item = routePreviews[route.id]
        const active = route.id === activeRouteId
        return <li
          className={styles.destinationItem}
          data-active={active}
          key={route.id}
          ref={active ? activeDestinationRef : undefined}
        >
          <button
            aria-pressed={active}
            className={styles.destination}
            data-testid={`home-route-gallery-${route.id}`}
            onClick={() => onSelectRoute(route.id)}
            type="button"
          >
            <span className={styles.destinationPhoto} onDoubleClick={() => onExploreRoute(route.id)}>
              <DeferredRoutePhoto active={active} galleryRef={galleryRef} media={item.media} />
            </span>
            <span className={styles.destinationCaption}>
              <span>
                <strong>{route.label}</strong>{' '}
                <small>{item.featuredCity}</small>
              </span>
            </span>
          </button>
          <button
            aria-label={`Explorar rota ${route.label}`}
            className={styles.destinationArrow}
            onClick={() => onExploreRoute(route.id)}
            type="button"
          >↗</button>
        </li>
      })}
    </ul>

    <div className={styles.galleryStory} data-testid="home-route-gallery-story" key={activeRoute.id}>
      <div className={styles.galleryStoryTitle}>
        <span className={styles.routeKicker}>Caminho em destaque</span>
        <h3>{activeRoute.label}</h3>
      </div>
      <div className={styles.galleryStoryCopy}>
        <p>{activeRoute.description}</p>
        <span>Entre as paradas: {humanList(preview.cityNames)}.</span>
      </div>
      <button className={styles.primaryButton} type="button" onClick={() => onExploreRoute(activeRoute.id)}>
        Explorar esta rota <span aria-hidden="true">↗</span>
      </button>
    </div>
  </section>
}

function DeferredRoutePhoto({ active, galleryRef, media }: Readonly<{
  active: boolean
  galleryRef: RefObject<HTMLUListElement | null>
  media: HomeRoutePreviews[ThematicRouteId]['media']
}>) {
  const hostRef = useRef<HTMLSpanElement>(null)
  const [nearViewport, setNearViewport] = useState(() => typeof IntersectionObserver === 'undefined')
  const shouldLoad = active || nearViewport

  useEffect(() => {
    if (nearViewport || typeof IntersectionObserver === 'undefined') return
    const host = hostRef.current
    if (!host) return
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      setNearViewport(true)
      observer.disconnect()
    }, { root: galleryRef.current, rootMargin: '0px 45%', threshold: 0.01 })
    observer.observe(host)
    return () => observer.disconnect()
  }, [galleryRef, nearViewport])

  return <span
    className={styles.progressivePhoto}
    data-loaded={shouldLoad ? 'true' : 'false'}
    ref={hostRef}
    style={{ '--route-photo-placeholder': media.dominantColor } as CSSProperties}
  >
    {shouldLoad ? <ResponsiveImage media={media} alt="" preferredFormat="avif" sizes="(max-width: 48rem) 78vw, 30vw" onLoad={() => setNearViewport(true)} /> : null}
  </span>
}

function humanList(items: readonly string[]): string {
  if (items.length < 2) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`
}
