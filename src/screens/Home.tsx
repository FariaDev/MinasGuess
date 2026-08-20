import { BrandNavbarMark } from '../brand/Brand'
import type { MascotPose } from '../brand/mascote'
import type { ClueMedia } from '../content/asset-loader'
import { contactMailto } from '../util/external-links'
import { HomeClosingMotionPrototype } from './home-closing-motion-prototype/HomeClosingMotionPrototype'
import { HomePhotoStack } from './HomePhotoStack'
import styles from './Home.module.css'

const mechanicsSteps = [
  { title: 'Observe', description: 'Procure arquitetura, relevo, vegetação e um detalhe no quadro.', mascot: 'bussola' },
  { title: 'Compare', description: 'Se houver duas fotos, alterne. Dica só entra se o modo deixar.', mascot: 'cafe' },
  { title: 'Escolha', description: 'Quatro cidades. Marque a que faz mais sentido.', mascot: 'foco' },
  { title: 'Descubra', description: 'A resposta certa e uma curiosidade do lugar.', mascot: 'festa' },
] as const satisfies ReadonlyArray<{
  title: string
  description: string
  mascot: MascotPose
}>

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
        <a href="#atlas-mechanics">Como jogar</a>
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

    <HomeClosingMotionPrototype onChooseMode={onChooseMode} steps={mechanicsSteps} />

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
