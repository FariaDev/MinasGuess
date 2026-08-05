import { useState } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import { Mascot } from '../brand/Mascot'
import type { MascotPose } from '../brand/mascote'
import type { ClueMedia } from '../content/asset-loader'
import { contactMailto } from '../util/external-links'
import { MODE_SELECTION_CARDS, type ModeSelectionChoice } from './mode-copy'
import { ResponsiveImage } from './ResponsiveImage'
import styles from './Home.module.css'

const mechanicsSteps = [
  { title: 'Observe', description: 'Procure arquitetura, relevo, vegetação e pequenos detalhes no enquadramento.', example: 'Uma fotografia abre a rodada.', mascot: 'bussola' },
  { title: 'Compare', description: 'No Clássico, alterne as duas fotos da mesma cidade. Em outros modos, uma pista já basta — e dicas entram se o modo permitir.', example: '1 ou 2 fotos · dicas conforme o modo', mascot: 'cafe' },
  { title: 'Escolha', description: 'Cruze as pistas e marque a cidade que faz mais sentido entre quatro alternativas.', example: 'Quatro cidades. Uma resposta.', mascot: 'foco' },
  { title: 'Descubra', description: 'Confira o destino correto e conheça uma curiosidade local antes de avançar.', example: 'Resposta + curiosidade', mascot: 'festa' },
] as const satisfies ReadonlyArray<{
  title: string
  description: string
  example: string
  mascot: MascotPose
}>

export function Home({ featureMedia, secondaryMedia, onChooseMode, onSelectMode, onCollection, onCredits }: Readonly<{
  featureMedia: ClueMedia
  secondaryMedia: ClueMedia
  onChooseMode: () => void
  onSelectMode: (choice: ModeSelectionChoice) => void
  onCollection: () => void
  onCredits: () => void
}>) {
  const [heroClueIndex, setHeroClueIndex] = useState<0 | 1>(0)
  const heroClues = [featureMedia, secondaryMedia] as const

  return <main className={styles.page} aria-labelledby="atlas-home-title">
    <header className={styles.navbar}>
      <a className={styles.brand} href="#atlas-inicio" aria-label="Voltar ao início"><BrandNavbarMark /></a>
      <nav aria-label="Navegação principal">
        <a href="#atlas-mechanics">Como jogar</a>
        <a href="#atlas-modos">Modos</a>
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
        <figure>
          <ResponsiveImage media={heroClues[heroClueIndex]} objectPosition={heroClueIndex === 0 ? '56% 44%' : '50% 50%'} sizes="(max-width: 48rem) 100vw, 54vw" loading="eager" fetchPriority="high" />
          <figcaption><span>Pista {heroClueIndex + 1} de 2</span><span>Cidade não revelada</span></figcaption>
        </figure>
        <div className={styles.clueSwitcher} aria-label="Alternar fotografia da pista">
          {[0, 1].map((index) => <button
            aria-label={`Mostrar pista ${index + 1}`}
            aria-pressed={heroClueIndex === index}
            key={index}
            onClick={() => setHeroClueIndex(index as 0 | 1)}
          >{index + 1}</button>)}
        </div>
      </div>
    </section>

    <section className={styles.mechanics} id="atlas-mechanics" aria-labelledby="atlas-mechanics-title">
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
            <strong>{step.example}</strong>
          </div>
          <Mascot pose={step.mascot} className={styles.mascotStep} />
        </li>)}
      </ol>
      <p className={styles.mechanicsClose}>
        Pronto?{' '}
        <a className={styles.mechanicsCloseLink} href="#atlas-modos">Escolha um modo abaixo</a>.
      </p>
    </section>

    <section className={styles.modes} id="atlas-modos" aria-labelledby="atlas-modes-title">
      <div className={styles.sectionHeading}>
        <h2 id="atlas-modes-title">Modos de jogar</h2>
        <p>Solo com calma, contra o relógio, disputa no mesmo aparelho, ou regras do seu jeito.</p>
      </div>
      <div
        aria-label="Modos de jogo"
        className={styles.modeStops}
        data-testid="home-modes-rail"
        role="region"
        tabIndex={0}
      >
        {MODE_SELECTION_CARDS.map((mode, index) => {
          const number = String(index + 1).padStart(2, '0')
          if (mode.disabled) {
            return <article
              className={`${styles.modeStop} ${styles.modeStopDisabled}`}
              data-mode={mode.id}
              key={mode.id}
              aria-disabled="true"
            >
              <span className={styles.modeMarker} aria-hidden="true">{number}</span>
              <span className={styles.modeEyebrow}>{mode.eyebrow}</span>
              <strong className={styles.modeTitle}>{mode.cardTitle}</strong>
              <p className={styles.modeSummary}>{mode.cardSummary}</p>
              <ul className={styles.modeFacts}>
                {mode.shortFacts.map((fact) => <li key={fact}>{fact}</li>)}
              </ul>
              <span className={styles.modePlayMuted}>{mode.playLabel}</span>
            </article>
          }

          return <article
            className={styles.modeStop}
            data-mode={mode.id}
            key={mode.id}
          >
            <span className={styles.modeMarker} aria-hidden="true">{number}</span>
            <span className={styles.modeEyebrow}>{mode.eyebrow}</span>
            <strong className={styles.modeTitle}>{mode.cardTitle}</strong>
            <p className={styles.modeSummary}>{mode.cardSummary}</p>
            <ul className={styles.modeFacts}>
              {mode.shortFacts.map((fact) => <li key={fact}>{fact}</li>)}
            </ul>
            <button
              className={styles.modePlay}
              type="button"
              onClick={() => onSelectMode(mode.id as ModeSelectionChoice)}
            >{mode.playLabel}<span aria-hidden="true">→</span></button>
          </article>
        })}
      </div>
    </section>

    <section className={styles.finalCta} aria-labelledby="atlas-final-title">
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
