import { useState, type ReactNode } from 'react'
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

export function Home({ clues, routePreviews, routeSection, onChooseMode, onPrepareModes, onChooseRoute, onCollection, onCredits }: Readonly<{
  clues: readonly ClueMedia[]
  routePreviews: HomeRoutePreviews
  routeSection?: ReactNode
  onChooseMode: () => void
  onPrepareModes?: () => void
  onChooseRoute?: (routeId: ThematicRouteId) => void
  onCollection: () => void
  onCredits: () => void
}>) {
  const [activeRouteId, setActiveRouteId] = useState<ThematicRouteId>(THEMATIC_ROUTES[0].id)

  return <main className={styles.page} aria-labelledby="atlas-home-title">
    <header className={styles.navbar}>
      <a className={styles.brand} href="#atlas-inicio" aria-label="Voltar ao início"><BrandNavbarMark /></a>
      <nav aria-label="Navegação principal">
        <a href="#atlas-manifesto">O jogo</a>
        <a href="#atlas-rotas">Rotas</a>
        <button type="button" onClick={onChooseMode} onFocus={onPrepareModes} onPointerEnter={onPrepareModes} onTouchStart={onPrepareModes}>Modos</button>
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
