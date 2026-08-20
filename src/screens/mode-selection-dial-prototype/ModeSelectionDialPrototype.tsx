import { useState, type KeyboardEvent } from 'react'
import { BrandNavbarMark } from '../../brand/Brand'
import {
  MODE_SELECTION_CARDS,
  type ModeSelectionChoice,
  type SelectionCardCopy,
} from '../mode-copy'
import styles from './ModeSelectionDialPrototype.module.css'

// PROTOTYPE: one tactile dial direction for ModeSelection.
// Available only at ?screen=modes&variant=dial in the development server.

const PRIMARY_IDS: readonly ModeSelectionChoice[] = ['classic', 'challenge']
const SECONDARY_IDS: readonly ModeSelectionChoice[] = ['competition', 'custom']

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
  const [secondaryOpen, setSecondaryOpen] = useState(false)
  const [lastPrimaryId, setLastPrimaryId] = useState<ModeSelectionChoice>('classic')

  const inspectMode = (id: ModeSelectionChoice) => {
    if (PRIMARY_IDS.includes(id)) {
      setLastPrimaryId(id)
      setSecondaryOpen(false)
    } else {
      setSecondaryOpen(true)
    }
    onInspect(id)
  }

  const openSecondaryModes = () => {
    setSecondaryOpen(true)
    onInspect('competition')
  }

  const returnToPrimaryModes = () => {
    setSecondaryOpen(false)
    onInspect(lastPrimaryId)
  }

  const onTabListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const visibleIds = secondaryOpen
      ? [...PRIMARY_IDS, ...SECONDARY_IDS]
      : PRIMARY_IDS
    const currentIndex = visibleIds.indexOf(selectedId)
    const index = currentIndex < 0 ? 0 : currentIndex
    const last = visibleIds.length - 1
    const nextId = event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? visibleIds[(index + 1) % visibleIds.length]
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? visibleIds[(index - 1 + visibleIds.length) % visibleIds.length]
        : event.key === 'Home'
          ? visibleIds[0]
          : event.key === 'End'
            ? visibleIds[last]
            : undefined
    if (!nextId) return
    event.preventDefault()
    inspectMode(nextId)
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
        <span>Modos de jogo</span>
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
              data-tier={selected.tier}
            >
              <div className={styles.dialFace} aria-hidden="true">
                <div className={styles.pointer} />
                <div className={styles.hub}><span>MG</span></div>
              </div>

              {MODE_SELECTION_CARDS.filter((mode) => PRIMARY_IDS.includes(mode.id)).map((mode) => (
                <ModeTab
                  key={mode.id}
                  mode={mode}
                  onInspect={inspectMode}
                  registerTab={registerTab}
                  selectedId={selectedId}
                  variant="primary"
                />
              ))}
            </div>

            <div
              className={styles.secondaryTray}
              data-testid="secondary-mode-tray"
              hidden={!secondaryOpen}
              id="secondary-mode-tray"
            >
              <span className={styles.secondaryLabel}>Outros modos</span>
              <div className={styles.secondaryChoices}>
                {MODE_SELECTION_CARDS.filter((mode) => SECONDARY_IDS.includes(mode.id)).map((mode) => (
                  <ModeTab
                    key={mode.id}
                    mode={mode}
                    onInspect={inspectMode}
                    registerTab={registerTab}
                    selectedId={selectedId}
                    variant="secondary"
                  />
                ))}
              </div>
            </div>
          </div>

          <button
            aria-controls="secondary-mode-tray"
            aria-expanded={secondaryOpen}
            className={styles.otherModes}
            onClick={secondaryOpen ? returnToPrimaryModes : openSecondaryModes}
            type="button"
          >
            {secondaryOpen ? '← Modos principais' : 'Outros modos ↓'}
          </button>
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
  variant,
}: Readonly<{
  mode: SelectionCardCopy
  onInspect: (choice: ModeSelectionChoice) => void
  registerTab: (id: ModeSelectionChoice, node: HTMLButtonElement | null) => void
  selectedId: ModeSelectionChoice
  variant: 'primary' | 'secondary'
}>) {
  return <button
    aria-controls="mode-sheet"
    aria-selected={mode.id === selectedId}
    className={variant === 'primary' ? styles.primaryTab : styles.secondaryTab}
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
    <span className={styles.modeEyebrow}>{mode.eyebrow}</span>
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
