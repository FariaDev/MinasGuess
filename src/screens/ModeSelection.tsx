import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { GameMode } from '../game-core'
import { BrandNavbarMark } from '../brand/Brand'
import {
  MODE_SELECTION_CARDS,
  type ModeSelectionChoice,
  type SelectionCardCopy,
} from './mode-copy'
import { ModeSelectionDialPrototype } from './mode-selection-dial-prototype/ModeSelectionDialPrototype'
import styles from './ModeSelection.module.css'

const MODE_TAB_IDS = MODE_SELECTION_CARDS.map((mode) => mode.id)

export function ModeSelection({ onSelect, onBack }: Readonly<{
  onSelect: (choice: ModeSelectionChoice) => void
  onBack: () => void
}>) {
  const [selectedId, setSelectedId] = useState<ModeSelectionChoice>('classic')
  const selected = MODE_SELECTION_CARDS.find((mode) => mode.id === selectedId) ?? MODE_SELECTION_CARDS[0]!
  const tabRefs = useRef<Partial<Record<ModeSelectionChoice, HTMLButtonElement | null>>>({})
  const pendingFocusRef = useRef<ModeSelectionChoice | null>(null)

  const selectMode = (id: ModeSelectionChoice) => {
    pendingFocusRef.current = id
    setSelectedId(id)
  }

  useLayoutEffect(() => {
    const id = pendingFocusRef.current
    if (!id) return
    pendingFocusRef.current = null
    tabRefs.current[id]?.focus()
  }, [selectedId])

  const onTabListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = MODE_TAB_IDS.indexOf(selectedId)
    const last = MODE_TAB_IDS.length - 1
    const nextId = event.key === 'ArrowRight' || event.key === 'ArrowDown'
      ? MODE_TAB_IDS[(index + 1) % MODE_TAB_IDS.length]
      : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
        ? MODE_TAB_IDS[(index - 1 + MODE_TAB_IDS.length) % MODE_TAB_IDS.length]
        : event.key === 'Home'
          ? MODE_TAB_IDS[0]
          : event.key === 'End'
            ? MODE_TAB_IDS[last]
            : undefined
    if (!nextId) return
    event.preventDefault()
    selectMode(nextId)
  }

  const showDialPrototype = import.meta.env.MODE === 'development'
    && typeof window !== 'undefined'
    && new URLSearchParams(window.location.search).get('variant') === 'dial'

  if (showDialPrototype) {
    return <ModeSelectionDialPrototype
      onBack={onBack}
      onInspect={selectMode}
      onSelect={onSelect}
      registerTab={(id, node) => { tabRefs.current[id] = node }}
      selected={selected}
      selectedId={selectedId}
    />
  }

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

    <section className={styles.stage}>
      <div className={styles.index} onKeyDown={onTabListKeyDown} role="tablist" aria-label="Modos de jogo">
        {MODE_SELECTION_CARDS.map((mode) => (
          <button
            aria-controls="mode-sheet"
            aria-selected={mode.id === selectedId}
            className={styles.tab}
            data-mode={mode.id}
            data-tier={mode.tier}
            id={`mode-tab-${mode.id}`}
            key={mode.id}
            onClick={() => setSelectedId(mode.id)}
            ref={(node) => { tabRefs.current[mode.id] = node }}
            role="tab"
            tabIndex={mode.id === selectedId ? 0 : -1}
            type="button"
          >{mode.label}</button>
        ))}
      </div>

      <ModeSheet mode={selected} onSelect={onSelect} />
    </section>
  </main>
}

function ModeSheet({ mode, onSelect }: Readonly<{
  mode: SelectionCardCopy
  onSelect: (choice: ModeSelectionChoice) => void
}>) {
  return <div
    aria-labelledby={`mode-tab-${mode.id}`}
    className={styles.sheet}
    data-mode={mode.id}
    data-testid="mode-sheet"
    data-tier={mode.tier}
    id="mode-sheet"
    role="tabpanel"
  >
    <span className={styles.eyebrow}>{mode.eyebrow}</span>
    <h2 className={styles.title}>{mode.label}</h2>
    <p className={styles.description}>{mode.cardSummary}</p>
    <p className={styles.facts}>{mode.shortFacts.join(' · ')}</p>
    {mode.disabled
      ? <span className={styles.actionMuted}>{mode.playLabel}</span>
      : <button
        className={styles.action}
        data-testid="mode-play"
        onClick={() => onSelect(mode.id)}
        type="button"
      >{mode.playLabel}<b aria-hidden="true">→</b></button>}
  </div>
}

export type { ModeSelectionChoice, GameMode }
