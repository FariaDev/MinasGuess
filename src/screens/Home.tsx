import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import { Mascot } from '../brand/Mascot'
import type { ClueMedia } from '../content/asset-loader'
import { THEMATIC_ROUTES, type ThematicRouteId } from '../game-core/thematic-routes'
import { contactMailto } from '../util/external-links'
import { HomePhotoStack } from './HomePhotoStack'
import { HomeRouteGallery } from './HomeRouteGallery'
import styles from './Home.module.css'

export type HomeRoutePreviews = Readonly<Record<ThematicRouteId, Readonly<{
  media: ClueMedia
  featuredCity: string
  cityNames: readonly string[]
}>>>

export function Home({ clues, routePreviews, routeSection, onChooseMode, onPrepareModes, onChooseRoute, onCollection, onCredits, onCityGuide, onStory }: Readonly<{
  clues: readonly ClueMedia[]
  routePreviews: HomeRoutePreviews
  routeSection?: ReactNode
  onChooseMode: () => void
  onPrepareModes?: () => void
  onChooseRoute?: (routeId: ThematicRouteId) => void
  onCollection: () => void
  onCredits: () => void
  onCityGuide?: () => void
  /** Opens the public “Nossa história” screen: the landing only invites. */
  onStory?: () => void
}>) {
  const [activeRouteId, setActiveRouteId] = useState<ThematicRouteId>(THEMATIC_ROUTES[0].id)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const navRef = useRef<HTMLElement>(null)

  // The disclosure is a small enhancement over the frozen landing: it only
  // exists below 60rem, where the inline navigation is hidden by the CSS.
  useEffect(() => {
    if (!menuOpen) return
    const close = (restoreFocus: boolean) => {
      setMenuOpen(false)
      if (restoreFocus) window.requestAnimationFrame(() => menuButtonRef.current?.focus())
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      close(true)
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (navRef.current?.contains(target) || menuButtonRef.current?.contains(target)) return
      close(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [menuOpen])

  const closeMenu = () => setMenuOpen(false)

  return <main className={styles.page} aria-labelledby="atlas-home-title">
    <header className={styles.navbar}>
      <a className={styles.brand} href="#atlas-inicio" aria-label="Voltar ao início"><BrandNavbarMark /></a>
      <button
        aria-controls="atlas-nav"
        aria-expanded={menuOpen}
        className={styles.menuButton}
        data-testid="home-nav-toggle"
        onClick={() => setMenuOpen((open) => !open)}
        ref={menuButtonRef}
        type="button"
      >Menu</button>
      <nav
        aria-label="Navegação principal"
        data-open={menuOpen ? 'true' : 'false'}
        data-testid="home-primary-nav"
        id="atlas-nav"
        ref={navRef}
      >
        <a href="#atlas-manifesto" onClick={closeMenu}>O jogo</a>
        <a href="#atlas-rotas" onClick={closeMenu}>Rotas</a>
        <button
          data-testid="home-story-nav"
          onClick={() => {
            closeMenu()
            onStory?.()
          }}
          type="button"
        >Nossa história</button>
        <button
          data-testid="home-city-guide-nav"
          onClick={() => {
            closeMenu()
            onCityGuide?.()
          }}
          type="button"
        >Santa Rita</button>
        <button
          onClick={() => {
            closeMenu()
            onChooseMode()
          }}
          onFocus={onPrepareModes}
          onPointerEnter={onPrepareModes}
          onTouchStart={onPrepareModes}
          type="button"
        >Modos</button>
      </nav>
      <button className={styles.collectionButton} onClick={onCollection}>Coleção</button>
    </header>

    <section className={styles.hero} id="atlas-inicio">
      <div className={styles.heroCopy}>
        <h1 id="atlas-home-title">Reconheça a cidade. Encontre o próximo lugar.</h1>
        <p>Fotos reais viram pistas. Depois de cada resposta, descubra o que fazer e guarde cidades na sua rota.</p>
        <div className={styles.heroActions}>
          <button className={styles.primaryButton} onClick={onChooseMode} onFocus={onPrepareModes} onPointerEnter={onPrepareModes} onTouchStart={onPrepareModes}>Jogar agora</button>
          <a className={styles.routeJump} href="#atlas-rotas">Explorar rotas <span aria-hidden="true">↓</span></a>
        </div>
      </div>

      <HomePhotoStack clues={clues} onPrimaryPhotoReady={onPrepareModes} />
    </section>

    {routeSection ?? <HomeRouteGallery
      activeRouteId={activeRouteId}
      routePreviews={routePreviews}
      onSelectRoute={setActiveRouteId}
      onExploreRoute={(routeId) => onChooseRoute?.(routeId)}
    />}

    <section
      className={styles.story}
      data-testid="home-story"
      id="atlas-historia"
      aria-labelledby="atlas-story-title"
    >
      <div className={styles.storyCopy}>
        <p className={styles.eyebrow}>Nossa história</p>
        <h2 id="atlas-story-title">A ideia nasceu numa procura de projeto para a FETIN.</h2>
        <p>
          Maria Clara propôs o jogo e o primeiro protótipo saiu em Construct 3. A história
          completa, com a campanha de turismo que motivou a equipe e o que o projeto é hoje,
          fica na tela Nossa história.
        </p>
        <button className={styles.secondaryButton} data-testid="home-story-invite" onClick={() => onStory?.()} type="button">Ler a história completa</button>
      </div>
    </section>

    <section
      className={styles.manifesto}
      data-testid="home-manifesto"
      id="atlas-manifesto"
      aria-labelledby="atlas-manifesto-title"
    >
      <div className={styles.manifestoCopy}>
        <h2 id="atlas-manifesto-title">Toda cidade deixa pistas.</h2>
        <p>Elas estão na arquitetura, no relevo, na vegetação e naquele detalhe que quase passa despercebido.</p>
        <button className={styles.primaryButton} onClick={onChooseMode} onFocus={onPrepareModes} onPointerEnter={onPrepareModes} onTouchStart={onPrepareModes}>Jogar agora</button>
      </div>
      <Mascot pose="bussola" className={styles.manifestoMascot} />
    </section>

    <footer className={styles.footer}>
      <span>MinasGuess · Sul de Minas Gerais</span>
      <div>
        <button type="button" onClick={onCredits}>Créditos, fontes e licenças</button>
        <a
          className={styles.footerLink}
          data-testid="home-contact"
          href={contactMailto()}
        >Entre em contato</a>
      </div>
    </footer>
  </main>
}
