import { useState } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import type { ClueMedia } from '../content/asset-loader'
import type { ContentCity } from '../content/schema'
import { ResponsiveImage } from './ResponsiveImage'
import styles from './Home.module.css'

export type HomeShowcaseItem = Readonly<{
  city: ContentCity
  media: ClueMedia
}>

const demoOptions = ['Varginha', 'Poços de Caldas', 'Pouso Alegre', 'Itajubá'] as const
const correctDemoIndex = 1

const modePreviews = [
  {
    id: 'classic',
    label: 'Clássico',
    title: 'Fotografias e dicas.',
    summary: 'Observe com calma e peça ajuda quando precisar.',
    rules: ['30 segundos', '2 fotografias', 'até 2 dicas'],
  },
  {
    id: 'challenge',
    label: 'Desafio',
    title: 'Uma foto, sem ajuda.',
    summary: 'Confie no primeiro olhar e vença o relógio.',
    rules: ['15 segundos', '1 fotografia', 'bônus de tempo'],
  },
] as const

const mechanicsSteps = [
  { title: 'Observe', description: 'Procure arquitetura, relevo, vegetação e pequenos detalhes no enquadramento.', example: 'Uma fotografia abre a rodada.' },
  { title: 'Compare', description: 'No Clássico, alterne entre dois pontos de vista da mesma cidade antes de decidir.', example: 'Pista 1 de 2 ⇄ Pista 2 de 2' },
  { title: 'Escolha', description: 'Cruze as pistas e marque a cidade que faz mais sentido entre quatro alternativas.', example: 'Quatro cidades. Uma resposta.' },
  { title: 'Descubra', description: 'Confira o destino correto e conheça uma curiosidade local antes de avançar.', example: 'Resposta + curiosidade' },
] as const

export function Home({ featureMedia, secondaryMedia, demoCuriosity, showcase, cityCount, onChooseMode, onCollection, onCredits }: Readonly<{
  featureMedia: ClueMedia
  secondaryMedia: ClueMedia
  demoCuriosity: string
  showcase: readonly HomeShowcaseItem[]
  cityCount: number
  onChooseMode: () => void
  onCollection: () => void
  onCredits: () => void
}>) {
  const [demoAnswer, setDemoAnswer] = useState<number | null>(null)
  const [heroClueIndex, setHeroClueIndex] = useState<0 | 1>(0)
  const [activeMode, setActiveMode] = useState<(typeof modePreviews)[number]['id']>('classic')
  const heroClues = [featureMedia, secondaryMedia] as const

  return <main className={styles.page} aria-labelledby="atlas-home-title">
    <header className={styles.navbar}>
      <a className={styles.brand} href="#atlas-inicio" aria-label="Voltar ao início"><BrandNavbarMark /></a>
      <nav aria-label="Navegação principal">
        <a href="#atlas-demo">Como joga</a>
        <a href="#atlas-modos">Modos</a>
        <a href="#atlas-cidades">Cidades</a>
      </nav>
      <button className={styles.collectionButton} onClick={onCollection}>Coleção</button>
    </header>

    <section className={styles.hero} id="atlas-inicio">
      <div className={styles.heroCopy}>
        <h1 id="atlas-home-title">Reconhece Minas só de olhar?</h1>
        <p>Compare pistas reais, escolha entre quatro cidades e descubra o Sul de Minas em seis rodadas.</p>
        <div className={styles.heroActions}>
          <button className={styles.primaryButton} onClick={onChooseMode}>Jogar agora</button>
          <a className={styles.secondaryButton} href="#atlas-demo">Experimentar uma rodada</a>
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

    <section className={styles.demo} id="atlas-demo" aria-labelledby="atlas-demo-title">
      <div className={styles.demoPhoto}>
        <ResponsiveImage media={featureMedia} objectPosition="56% 44%" sizes="(max-width: 54rem) 100vw, 52vw" />
        <span>Fotografia real · pista 1 de 2</span>
        {demoAnswer !== null ? <aside className={styles.demoPhotoNote} aria-hidden="true" data-testid="home-demo-photo-note">
          <span>Nota sobre a fotografia</span>
          <p data-note={demoCuriosity} />
        </aside> : null}
      </div>
      <div className={styles.demoDecision}>
        <p className={styles.sectionIndex}>Demonstração</p>
        <h2 id="atlas-demo-title">Onde é esse lugar?</h2>
        <p>Escolha uma cidade. Esta resposta serve apenas para mostrar como uma rodada funciona.</p>
        <div className={styles.demoOptions} aria-label="Alternativas da demonstração">
          {demoOptions.map((option, index) => {
            const answered = demoAnswer !== null
            const correct = answered && index === correctDemoIndex
            const wrong = answered && index === demoAnswer && index !== correctDemoIndex
            return <button
              className={`${correct ? styles.demoCorrect : ''} ${wrong ? styles.demoWrong : ''}`}
              disabled={answered}
              key={option}
              onClick={() => setDemoAnswer(index)}
            >
              <span>{option}</span>
              <span aria-hidden="true">{correct ? '✓' : wrong ? '×' : index + 1}</span>
            </button>
          })}
        </div>
        {demoAnswer !== null ? <div className={styles.demoFeedback} role="status">
          <p>{demoAnswer === correctDemoIndex ? 'Certo: esta pista mostra Poços de Caldas.' : 'A resposta era Poços de Caldas.'}</p>
          <div className={styles.demoCuriosity}>
            <span>Curiosidade local</span>
            <p>{demoCuriosity}</p>
          </div>
        </div> : null}
      </div>
    </section>

    <section className={styles.mechanics} aria-labelledby="atlas-mechanics-title">
      <div className={styles.sectionHeading}>
        <h2 id="atlas-mechanics-title">O jogo em quatro passos.</h2>
        <p>Uma estrutura curta, repetida por seis cidades sorteadas a cada partida.</p>
      </div>
      <div
        aria-label="Etapas da mecânica do jogo"
        className={styles.editorialSteps}
        data-testid="home-mechanics-rail"
        role="region"
        tabIndex={0}
      >
        {mechanicsSteps.map((step, index) => <article className={styles.editorialStep} key={step.title}>
          <span>{String(index + 1).padStart(2, '0')}</span>
          <div>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
            <strong>{step.example}</strong>
          </div>
        </article>)}
      </div>
    </section>

    <section className={styles.modes} id="atlas-modos" aria-labelledby="atlas-modes-title">
      <div className={styles.sectionHeading}>
        <h2 id="atlas-modes-title">Dois ritmos para o mesmo olhar.</h2>
        <p>Escolha entre observar com ajuda ou responder contra o relógio.</p>
      </div>
      <div
        aria-label="Modos de jogo"
        className={styles.modeStops}
        data-testid="home-modes-rail"
        role="region"
        tabIndex={0}
      >
        {modePreviews.map((mode, index) => <button
          aria-label={`Ver modo ${mode.label}`}
          aria-pressed={activeMode === mode.id}
          className={styles.modeStop}
          key={mode.id}
          onClick={() => setActiveMode(mode.id)}
        >
          <span className={styles.modeMarker}>{String(index + 1).padStart(2, '0')}</span>
          <span className={styles.modeEyebrow}>Modo {mode.label}</span>
          <strong>{mode.title}</strong>
          <span className={styles.modeSummary}>{mode.summary}</span>
          <span className={styles.modeRules}>{mode.rules.map((rule) => <span key={rule}>{rule}</span>)}</span>
          <span className={styles.modeState}>{activeMode === mode.id ? 'Selecionado para comparar' : 'Toque para ver este ritmo'}</span>
        </button>)}
      </div>
      <div className={styles.modeAction} aria-live="polite">
        <p>Você está vendo o ritmo <strong>{modePreviews.find((mode) => mode.id === activeMode)!.label}</strong>.</p>
        <button className={styles.primaryButton} onClick={onChooseMode}>Escolher um modo</button>
      </div>
    </section>

    <section className={styles.cities} id="atlas-cidades" aria-labelledby="atlas-cities-title">
      <div className={styles.sectionHeading}>
        <h2 id="atlas-cities-title">{cityCount} cidades no banco atual.</h2>
        <p>Arquitetura, relevo, praças e detalhes cotidianos viram material de investigação.</p>
      </div>
      <div
        aria-label="Amostra de cidades do banco fotográfico"
        className={styles.contactSheet}
        data-testid="home-cities-rail"
        role="region"
        tabIndex={0}
      >
        {showcase.map(({ city, media }, index) => <figure key={city.id} data-sheet-index={index + 1}>
          <ResponsiveImage media={media} sizes="(max-width: 48rem) 88vw, 32vw" />
          <figcaption><span>{String(index + 1).padStart(2, '0')}</span><strong>Pista do banco fotográfico</strong></figcaption>
        </figure>)}
      </div>
    </section>

    <section className={styles.finalCta} aria-labelledby="atlas-final-title">
      <div>
        <h2 id="atlas-final-title">A próxima cidade começa com uma fotografia.</h2>
        <p>Escolha o modo e inicie uma partida com seis cidades sorteadas.</p>
      </div>
      <button className={styles.primaryButton} onClick={onChooseMode}>Jogar agora</button>
    </section>

    <footer className={styles.footer}>
      <span>MinasGuess · Sul de Minas Gerais</span>
      <div>
        <button type="button" onClick={onCollection}>Coleção</button>
        <button type="button" onClick={onCredits}>Créditos, fontes e licenças</button>
      </div>
    </footer>
  </main>
}
