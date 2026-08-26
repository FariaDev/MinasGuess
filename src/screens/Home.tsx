import { useEffect, useRef } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import { Mascot } from '../brand/Mascot'
import type { MascotPose } from '../brand/mascote'
import type { ClueMedia } from '../content/asset-loader'
import { contactMailto } from '../util/external-links'
import { HomeObservationEye } from './HomeObservationEye'
import { ResponsiveImage } from './ResponsiveImage'
import styles from './Home.module.css'

const trailOnePath = 'M610 98C535 104 479 128 425 159S359 191 326 207'
const trailTwoPath = 'M630 106C682 160 672 220 637 260S600 306 584 331'
const mechanicsRoutePath = 'M66 86C220 22 410 22 548 86C680 148 650 252 540 270C420 290 220 250 76 350C220 470 410 420 548 350C680 286 814 330 934 418'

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

export function Home({ featureMedia, secondaryMedia, onChooseMode, onCollection, onCredits }: Readonly<{
  featureMedia: ClueMedia
  secondaryMedia: ClueMedia
  onChooseMode: () => void
  onCollection: () => void
  onCredits: () => void
}>) {
  const mechanicsRef = useRef<HTMLElement>(null)
  const finalRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const sections = [mechanicsRef.current, finalRef.current].filter((section): section is HTMLElement => Boolean(section))
    const reveal = (section: HTMLElement) => { section.dataset.revealed = 'true' }
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

    if (reducedMotion || typeof IntersectionObserver !== 'function') {
      sections.forEach(reveal)
      return
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        reveal(entry.target as HTMLElement)
        observer.unobserve(entry.target)
      })
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 })

    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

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

      <div className={styles.clueViewer} aria-label="Duas fotografias usadas como pistas no jogo" data-testid="atlas-clue-viewer">
        <HomeObservationEye className={styles.observationEye} pupilClassName={styles.observationPupil} />

        <svg className={styles.heroTrails} viewBox="0 0 760 620" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <mask id="home-trail-one-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="760" height="620">
              <rect width="760" height="620" fill="black" />
              <path className={`${styles.heroTrailMask} ${styles.heroTrailRevealOne}`} d={trailOnePath} pathLength="1" />
              <path className={`${styles.heroTrailMask} ${styles.heroTrailEraseOne}`} d={trailOnePath} pathLength="1" />
            </mask>
            <mask id="home-trail-two-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="760" height="620">
              <rect width="760" height="620" fill="black" />
              <path className={`${styles.heroTrailMask} ${styles.heroTrailRevealTwo}`} d={trailTwoPath} pathLength="1" />
              <path className={`${styles.heroTrailMask} ${styles.heroTrailEraseTwo}`} d={trailTwoPath} pathLength="1" />
            </mask>
          </defs>
          <path className={styles.heroTrailOne} d={trailOnePath} mask="url(#home-trail-one-mask)" pathLength="1" />
          <path className={styles.heroTrailTwo} d={trailTwoPath} mask="url(#home-trail-two-mask)" pathLength="1" />
          <circle className={styles.heroDestinationOne} cx="326" cy="207" r="8" />
          <circle className={styles.heroDestinationTwo} cx="584" cy="331" r="8" />
        </svg>

        <figure className={`${styles.cluePhoto} ${styles.clueOne}`}>
          <div className={styles.photoFrame}>
            <ResponsiveImage media={featureMedia} objectPosition="56% 44%" sizes="(max-width: 42rem) 82vw, (max-width: 60rem) 52vw, 28vw" loading="eager" fetchPriority="high" />
          </div>
          <figcaption><span>Pista 1 de 2</span><strong>Cidade não revelada</strong></figcaption>
        </figure>

        <figure className={`${styles.cluePhoto} ${styles.clueTwo}`}>
          <div className={styles.photoFrame}>
            <ResponsiveImage media={secondaryMedia} objectPosition="50% 50%" sizes="(max-width: 42rem) 74vw, (max-width: 60rem) 46vw, 24vw" loading="eager" />
          </div>
          <figcaption><span>Pista 2 de 2</span><strong>Cidade não revelada</strong></figcaption>
        </figure>
      </div>
    </section>

    <section className={styles.mechanics} id="atlas-mechanics" aria-labelledby="atlas-mechanics-title" ref={mechanicsRef}>
      <div className={styles.sectionHeading}>
        <h2 id="atlas-mechanics-title">Como funciona</h2>
        <p>O mesmo loop a cada cidade: olhar, decidir e descobrir — em qualquer modo.</p>
      </div>

      <div className={styles.mechanicsStage}>
        <svg className={styles.mechanicsRoute} viewBox="0 0 1000 520" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <mask id="home-mechanics-route-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="520">
              <path className={styles.mechanicsRouteMask} d={mechanicsRoutePath} pathLength="1" />
            </mask>
          </defs>
          <path className={styles.mechanicsRouteGuide} d={mechanicsRoutePath} pathLength="1" />
          <path className={styles.mechanicsRouteProgress} d={mechanicsRoutePath} mask="url(#home-mechanics-route-mask)" pathLength="1" />
        </svg>

        <ol
          aria-label="Etapas da mecânica do jogo"
          className={styles.mechanicsTimeline}
          data-testid="home-mechanics-rail"
        >
          {mechanicsSteps.map((step, index) => <li className={styles.timelineStep} key={step.title}>
            <span className={styles.timelineIndex} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            <div className={styles.timelineCopy}>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </div>
            <Mascot pose={step.mascot} className={styles.mascotStep} />
          </li>)}
        </ol>
      </div>
      <p className={styles.mechanicsClose}>
        Pronto?{' '}
        <button className={styles.mechanicsCloseLink} onClick={onChooseMode} type="button">Jogar agora</button>.
      </p>
    </section>

    <section className={styles.finalCta} aria-labelledby="atlas-final-title" ref={finalRef}>
      <Mascot pose="onda" className={styles.mascotCta} />
      <div className={styles.finalCtaCopy}>
        <h2 id="atlas-final-title">Pronto para jogar?</h2>
        <p>Escolha o modo e comece a adivinhar cidades do Sul de Minas.</p>
        <button className={styles.primaryButton} onClick={onChooseMode}>Jogar agora</button>
      </div>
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
