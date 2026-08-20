import type { KeyboardEvent } from 'react'
import { BrandNavbarMark } from '../../brand/Brand'
import {
  MODE_SELECTION_CARDS,
  type ModeSelectionChoice,
  type SelectionCardCopy,
} from '../mode-copy'
import styles from './ModeSelectionDialPrototype.module.css'

// PROTOTYPE: one tactile dial direction for ModeSelection.
// Available only at ?screen=modes&variant=dial in the development server.

const MODE_IDS = MODE_SELECTION_CARDS.map((mode) => mode.id)

type PrototypeProps = Readonly<{
  selected: SelectionCardCopy
  selectedId: ModeSelectionChoice
  onInspect: (choice: ModeSelectionChoice) => void
  onSelect: (choice: ModeSelectionChoice) => void
  onBack: () => void
  registerTab: (id: ModeSelectionChoice, node: HTMLButtonElement | null) => void
}>

export function ModeSelectionDialPrototype({
  selected,
  selectedId,
  onInspect,
  onSelect,
  onBack,
  registerTab,
}: PrototypeProps) {
  const onTabListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = MODE_IDS.indexOf(selectedId)
    const index = currentIndex < 0 ? 0 : currentIndex
    const last = MODE_IDS.length - 1
    const nextId = event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? MODE_IDS[(index + 1) % MODE_IDS.length]
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? MODE_IDS[(index - 1 + MODE_IDS.length) % MODE_IDS.length]
        : event.key === 'Home'
          ? MODE_IDS[0]
          : event.key === 'End'
            ? MODE_IDS[last]
            : undefined
    if (!nextId) return
    event.preventDefault()
    onInspect(nextId)
  }

  return <main className={styles.screen} aria-labelledby="mode-title" data-testid="mode-dial-prototype">
    <header className={styles.header}>
      <button className={styles.brand} onClick={onBack} aria-label="Voltar para a Home">
        <BrandNavbarMark />
      </button>
      <button className={styles.back} onClick={onBack}>← Voltar</button>
    </header>

    <section className={styles.canvas}>
      <div className={styles.intro}>
        <h1 id="mode-title">Escolha o modo</h1>
      </div>

      <div className={styles.playground}>
        <ModeDetails mode={selected} onSelect={onSelect} />

        <div className={styles.selectorArea}>
          <div
            aria-label="Modos de jogo"
            className={styles.modeTabs}
            onKeyDown={onTabListKeyDown}
            role="tablist"
          >
            <div
              className={styles.dial}
              data-mode={selectedId}
            >
              <div className={styles.dialFace} aria-hidden="true">
                <div className={styles.pointer} />
                <div className={styles.hub}><span>MG</span></div>
              </div>
              <div className={styles.lowerStops} aria-hidden="true" />

              {MODE_SELECTION_CARDS.map((mode) => (
                <ModeTab
                  key={mode.id}
                  mode={mode}
                  onInspect={onInspect}
                  registerTab={registerTab}
                  selectedId={selectedId}
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  </main>
}

function ModeTab({
  mode,
  onInspect,
  registerTab,
  selectedId,
}: Readonly<{
  mode: SelectionCardCopy
  onInspect: (choice: ModeSelectionChoice) => void
  registerTab: (id: ModeSelectionChoice, node: HTMLButtonElement | null) => void
  selectedId: ModeSelectionChoice
}>) {
  return <button
    aria-controls="mode-sheet"
    aria-selected={mode.id === selectedId}
    className={styles.modeTab}
    data-mode={mode.id}
    id={`mode-tab-${mode.id}`}
    onClick={() => onInspect(mode.id)}
    ref={(node) => registerTab(mode.id, node)}
    role="tab"
    tabIndex={mode.id === selectedId ? 0 : -1}
    type="button"
  >{mode.label}</button>
}

function ModeDetails({
  mode,
  onSelect,
}: Readonly<{
  mode: SelectionCardCopy
  onSelect: (choice: ModeSelectionChoice) => void
}>) {
  return <section
    aria-labelledby={`mode-tab-${mode.id}`}
    className={styles.details}
    data-mode={mode.id}
    data-testid="mode-sheet"
    id="mode-sheet"
    role="tabpanel"
  >
    <h2>{mode.label}</h2>
    <p className={styles.modePromise}>{mode.cardTitle}</p>
    <p className={styles.modeSummary}>{mode.cardSummary}</p>
    <p className={styles.facts}>
      {mode.shortFacts.map((fact, index) => <span key={fact}>
        {index > 0 && <b aria-hidden="true">·</b>}{fact}
      </span>)}
    </p>
    {mode.disabled
      ? <span className={styles.actionMuted}>{mode.playLabel}</span>
      : <button
        className={styles.action}
        data-testid="mode-play"
        onClick={() => onSelect(mode.id)}
        type="button"
      >
        <span>{mode.playLabel}</span>
        <b aria-hidden="true">→</b>
      </button>}
  </section>
}
