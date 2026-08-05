import type { GameMode } from '../game-core'
import { BrandNavbarMark } from '../brand/Brand'
import { MODE_SELECTION_CARDS, type ModeSelectionChoice } from './mode-copy'
import styles from './ModeSelection.module.css'

export function ModeSelection({ onSelect, onBack }: Readonly<{
  onSelect: (choice: ModeSelectionChoice) => void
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
      <span>Modos de jogo</span>
      <h1 id="mode-title">Escolha o modo</h1>
      <p>Solo com fotos e dicas, contra o relógio, disputa local, ou monte as regras do jeito que quiser.</p>
    </section>

    <section className={styles.grid} aria-label="Modos de jogo">
      {MODE_SELECTION_CARDS.map((mode, index) => {
        const number = String(index + 1).padStart(2, '0')
        if (mode.disabled) {
          return <div
            aria-disabled="true"
            className={`${styles.card} ${styles.cardDisabled}`}
            data-mode={mode.id}
            key={mode.id}
          >
            <span className={styles.number} aria-hidden="true">{number}</span>
            <span className={styles.eyebrow}>{mode.eyebrow}</span>
            <strong className={styles.title}>{mode.cardTitle}</strong>
            <span className={styles.description}>{mode.cardSummary}</span>
            <span className={styles.facts}>
              {mode.shortFacts.map((fact) => <span key={fact}>{fact}</span>)}
            </span>
            <span className={styles.actionMuted}>{mode.playLabel}</span>
          </div>
        }

        return <button
          aria-label={mode.label}
          className={styles.card}
          data-mode={mode.id}
          key={mode.id}
          onClick={() => onSelect(mode.id as ModeSelectionChoice)}
          type="button"
        >
          <span className={styles.number} aria-hidden="true">{number}</span>
          <span className={styles.eyebrow}>{mode.eyebrow}</span>
          <strong className={styles.title}>{mode.cardTitle}</strong>
          <span className={styles.description}>{mode.cardSummary}</span>
          <span className={styles.facts}>
            {mode.shortFacts.map((fact) => <span key={fact}>{fact}</span>)}
          </span>
          <span className={styles.action}>{mode.playLabel}<b aria-hidden="true">→</b></span>
        </button>
      })}
    </section>
  </main>
}

export type { ModeSelectionChoice, GameMode }
