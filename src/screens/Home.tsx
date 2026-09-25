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

const STORY_BULLETS = [
  'Quatro modos: Clássico, Desafio, Competição e Personalizado.',
  '50 cidades do Sul de Minas e 100 fotografias de fontes públicas, com autoria e licença registradas.',
  'Coleção com Caderno por cidade, Fetimons da FETIN, Segredos e Conquistas.',
  'Funciona offline depois da primeira visita e o progresso sai numa cópia .json.',
] as const

export function Home({ clues, routePreviews, routeSection, onChooseMode, onPrepareModes, onChooseRoute, onCollection, onCredits, onCityGuide }: Readonly<{
  clues: readonly ClueMedia[]
  routePreviews: HomeRoutePreviews
  routeSection?: ReactNode
  onChooseMode: () => void
  onPrepareModes?: () => void
  onChooseRoute?: (routeId: ThematicRouteId) => void
  onCollection: () => void
  onCredits: () => void
  onCityGuide?: () => void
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
        <a href="#atlas-historia" onClick={closeMenu}>Nossa história</a>
        <button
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
          Maria Clara propôs o jogo quando a equipe procurava o que apresentar no festival de
          tecnologia e inovação do Inatel. A motivação veio de uma campanha de projetos turísticos
          para a cidade: a ideia era fazer um turismo que beneficiasse Santa Rita do Sapucaí e
          olhasse também para os seus problemas.
        </p>
        <p>
          O primeiro protótipo foi feito no Construct 3. Ele foi arquivado e o jogo virou aplicação
          web: a mesma ideia, agora com fotografia real, progresso guardado no próprio navegador e
          funcionamento offline.
        </p>
        <ul className={styles.storyList} data-testid="home-story-bullets">
          {STORY_BULLETS.map((item) => <li key={item}>{item}</li>)}
        </ul>
        <button className={styles.secondaryButton} onClick={onCredits} type="button">Quem construiu e as fontes</button>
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
