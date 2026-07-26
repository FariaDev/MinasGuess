import type { GameMode } from '../game-core'
import { BrandNavbarMark } from '../brand/Brand'
import styles from './ModeSelection.module.css'

const modes: ReadonlyArray<Readonly<{
  id: GameMode
  eyebrow: string
  title: string
  description: string
  facts: readonly string[]
  action: string
}>> = [
  {
    id: 'classic',
    eyebrow: 'Modo Clássico',
    title: 'Fotografias e dicas.',
    description: 'Observe com calma e peça ajuda quando precisar.',
    facts: ['30 segundos', '2 fotografias', 'até 2 dicas'],
    action: 'Jogar Clássico',
  },
  {
    id: 'challenge',
    eyebrow: 'Modo Desafio',
    title: 'Uma foto, sem ajuda.',
    description: 'Confie no primeiro olhar e vença o relógio.',
    facts: ['15 segundos', '1 fotografia', 'bônus de tempo'],
    action: 'Jogar Desafio',
  },
]

export function ModeSelection({ onSelect, onBack }: Readonly<{
  onSelect: (mode: GameMode) => void
  onBack: () => void
}>) {
  return <main className={styles.screen} aria-labelledby="mode-title">
    <header className={styles.header}>
      <div className={styles.headerIdentity}>
        <button className={styles.brand} onClick={onBack} aria-label="Voltar para a Home"><BrandNavbarMark /></button>
      </div>
      <button className={styles.back} onClick={onBack}>← Voltar</button>
    </header>

    <section className={styles.intro}>
      <span>Dois ritmos para o mesmo olhar</span>
      <h1 id="mode-title">Escolha seu ritmo.</h1>
      <p>As duas partidas percorrem seis cidades. O que muda é quanto tempo e ajuda você terá.</p>
    </section>

    <section className={styles.grid} aria-label="Modos de jogo">
      {modes.map((mode, index) => <button
        aria-label={mode.id === 'classic' ? 'Clássico' : 'Desafio'}
        className={styles.card}
        data-mode={mode.id}
        key={mode.id}
        onClick={() => onSelect(mode.id)}
      >
        <span className={styles.number} aria-hidden="true">0{index + 1}</span>
        <span className={styles.eyebrow}>{mode.eyebrow}</span>
        <strong className={styles.title}>{mode.title}</strong>
        <span className={styles.description}>{mode.description}</span>
        <span className={styles.facts}>
          {mode.facts.map((fact) => <span key={fact}>{fact}</span>)}
        </span>
        <span className={styles.action}>{mode.action}<b aria-hidden="true">→</b></span>
      </button>)}
    </section>
  </main>
}
