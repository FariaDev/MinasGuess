import { BrandNavbarMark } from '../brand/Brand'
import { Mascot } from '../brand/Mascot'
import type { ClueMedia } from '../content/asset-loader'
import { contactMailto } from '../util/external-links'
import { HomePhotoStack } from './HomePhotoStack'
import styles from './Home.module.css'

export function Home({ clues, onChooseMode, onCollection, onCredits }: Readonly<{
  clues: readonly ClueMedia[]
  onChooseMode: () => void
  onCollection: () => void
  onCredits: () => void
}>) {
  return <main className={styles.page} aria-labelledby="atlas-home-title">
    <header className={styles.navbar}>
      <a className={styles.brand} href="#atlas-inicio" aria-label="Voltar ao início"><BrandNavbarMark /></a>
      <nav aria-label="Navegação principal">
        <a href="#atlas-manifesto">O jogo</a>
        <button type="button" onClick={onChooseMode}>Modos</button>
      </nav>
      <button className={styles.collectionButton} onClick={onCollection}>Coleção</button>
    </header>

    <section className={styles.hero} id="atlas-inicio">
      <div className={styles.heroCopy}>
        <h1 id="atlas-home-title">Reconhece Minas só de olhar?</h1>
        <p>Fotos reais do Sul de Minas — o olhar conta mais do que o mapa.</p>
        <div className={styles.heroActions}>
          <button className={styles.primaryButton} onClick={onChooseMode}>Jogar agora</button>
        </div>
      </div>

      <HomePhotoStack clues={clues} />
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
        <button className={styles.primaryButton} onClick={onChooseMode}>Jogar agora</button>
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
