import { useEffect, useRef, useState } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import { Mascot } from '../brand/Mascot'
import type { MascotPose } from '../brand/mascote'
import type { ClueMedia } from '../content/asset-loader'
import { contactMailto } from '../util/external-links'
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

function useOneShotReveal<T extends HTMLElement>() {
  const [revealed, setRevealed] = useState(() => {
    if (typeof window === 'undefined') return true

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    return reduceMotion || !('IntersectionObserver' in window)
  })
  const ref = useRef<T>(null)

  useEffect(() => {
    const target = ref.current
    if (revealed || !target) return

    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return

      setRevealed(true)
      observer.disconnect()
    }, {
      rootMargin: '0px 0px -12% 0px',
      threshold: 0.16,
    })

    observer.observe(target)
    return () => observer.disconnect()
  }, [revealed])

  return [ref, revealed] as const
}

export function Home({ clues, onChooseMode, onCollection, onCredits }: Readonly<{
  clues: readonly ClueMedia[]
  onChooseMode: () => void
  onCollection: () => void
  onCredits: () => void
}>) {
  const [mechanicsRef, mechanicsRevealed] = useOneShotReveal<HTMLElement>()
  const [finalRef, finalRevealed] = useOneShotReveal<HTMLElement>()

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

    <section
      className={styles.mechanics}
      data-revealed={mechanicsRevealed}
      id="atlas-mechanics"
      ref={mechanicsRef}
      aria-labelledby="atlas-mechanics-title"
    >
      <div className={styles.sectionHeading}>
        <h2 id="atlas-mechanics-title">Como funciona</h2>
        <p>O mesmo loop a cada cidade: olhar, decidir e descobrir — em qualquer modo.</p>
      </div>
      <ol
        aria-label="Etapas da mecânica do jogo"
        className={styles.mechanicsTimeline}
        data-testid="home-mechanics-rail"
      >
        {mechanicsSteps.map((step, index) => <li className={styles.timelineStep} key={step.title}>
          <div className={styles.timelineRail} aria-hidden="true">
            <span className={styles.timelineIndex}>{index + 1}</span>
          </div>
          <div className={styles.timelineCopy}>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
          </div>
          <Mascot pose={step.mascot} className={styles.mascotStep} />
        </li>)}
      </ol>
    </section>

    <section
      className={styles.finalCta}
      data-revealed={finalRevealed}
      data-testid="home-final-cta"
      ref={finalRef}
      aria-labelledby="atlas-final-title"
    >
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
