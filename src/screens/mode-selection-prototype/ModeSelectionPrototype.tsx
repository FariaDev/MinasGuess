import {
  useEffect,
  useState,
  type KeyboardEventHandler,
  type ReactNode,
} from 'react'
import { BrandNavbarMark } from '../../brand/Brand'
import {
  MODE_SELECTION_CARDS,
  type ModeSelectionChoice,
  type SelectionCardCopy,
} from '../mode-copy'
import styles from './ModeSelectionPrototype.module.css'

// PROTOTYPE: three disposable, typography-led directions for ModeSelection.
// The production build keeps rendering the stable ModeSelection implementation.

const VARIANTS = [
  { id: 'stage', kicker: 'STAGE', label: 'Palco editorial' },
  { id: 'band', kicker: 'BAND', label: 'Faixa de seleção' },
  { id: 'focus', kicker: 'FOCUS', label: 'Modo em foco' },
] as const

type ModeSelectionVariant = (typeof VARIANTS)[number]['id']

type PrototypeProps = Readonly<{
  selected: SelectionCardCopy
  selectedId: ModeSelectionChoice
  onInspect: (choice: ModeSelectionChoice) => void
  onSelect: (choice: ModeSelectionChoice) => void
  onBack: () => void
  onTabListKeyDown: KeyboardEventHandler<HTMLDivElement>
  registerTab: (id: ModeSelectionChoice, node: HTMLButtonElement | null) => void
}>

export function ModeSelectionPrototype(props: PrototypeProps) {
  const [variant, setVariant] = useState<ModeSelectionVariant>(readVariant)

  useEffect(() => {
    const syncVariant = () => setVariant(readVariant())
    window.addEventListener('popstate', syncVariant)
    return () => window.removeEventListener('popstate', syncVariant)
  }, [])

  const chooseVariant = (nextVariant: ModeSelectionVariant) => {
    const url = new URL(window.location.href)
    url.searchParams.set('screen', 'modes')
    url.searchParams.set('variant', nextVariant)
    window.history.replaceState(window.history.state, '', url)
    setVariant(nextVariant)
  }

  return <>
    {variant === 'stage' && <StageVariant {...props} />}
    {variant === 'band' && <BandVariant {...props} />}
    {variant === 'focus' && <FocusVariant {...props} />}
    <PrototypeSwitcher current={variant} onChange={chooseVariant} />
  </>
}

function StageVariant(props: PrototypeProps) {
  const { selected } = props
  return <PrototypeScreen variant="stage" onBack={props.onBack}>
    <div className={styles.stageCanvas}>
      <div className={styles.stageLead}>
        <p className={styles.overline}>Modos de jogo</p>
        <h1 id="mode-title">Escolha o modo</h1>
      </div>

      <ModeTabs {...props} className={styles.stageTabs!} />

      <ModePanel mode={selected} className={styles.stagePanel!} onSelect={props.onSelect}>
        <div className={styles.stageStatement}>
          <span>{selected.label}</span>
          <h2>{selected.cardTitle}</h2>
        </div>
        <div className={styles.stageDetails}>
          <p>{selected.cardSummary}</p>
          <Facts mode={selected} />
          <ModeAction mode={selected} onSelect={props.onSelect} />
        </div>
      </ModePanel>
    </div>
  </PrototypeScreen>
}

function BandVariant(props: PrototypeProps) {
  const { selected } = props
  return <PrototypeScreen variant="band" onBack={props.onBack}>
    <div className={styles.bandCanvas}>
      <div className={styles.bandLead}>
        <p className={styles.overline}>Quatro jeitos de jogar</p>
        <h1 id="mode-title">Escolha o modo</h1>
        <p>Primeiro escolha o ritmo. Depois, entre na partida.</p>
      </div>

      <ModeTabs {...props} className={styles.bandTabs!} showDescriptors />

      <ModePanel mode={selected} className={styles.bandPanel!} onSelect={props.onSelect}>
        <div className={styles.bandIdentity}>
          <span>{selected.eyebrow}</span>
          <h2>{selected.cardTitle}</h2>
        </div>
        <p className={styles.bandSummary}>{selected.cardSummary}</p>
        <Facts mode={selected} />
        <ModeAction mode={selected} onSelect={props.onSelect} />
      </ModePanel>
    </div>
  </PrototypeScreen>
}

function FocusVariant(props: PrototypeProps) {
  const { selected } = props
  return <PrototypeScreen variant="focus" onBack={props.onBack}>
    <div className={styles.focusCanvas}>
      <div className={styles.focusLead}>
        <p className={styles.overline}>Modos de jogo</p>
        <h1 id="mode-title">Escolha o modo</h1>
      </div>

      <ModePanel mode={selected} className={styles.focusPanel!} onSelect={props.onSelect}>
        <div className={styles.focusNumber} aria-hidden="true">
          {String(MODE_SELECTION_CARDS.findIndex((mode) => mode.id === selected.id) + 1).padStart(2, '0')}
        </div>
        <div className={styles.focusStatement}>
          <span>{selected.label}</span>
          <h2>{selected.cardTitle}</h2>
        </div>
        <div className={styles.focusSummary}>
          <span>Como funciona</span>
          <p>{selected.cardSummary}</p>
        </div>
        <div className={styles.focusFacts}>
          <span>Regras rápidas</span>
          <Facts mode={selected} />
        </div>
        <ModeAction mode={selected} onSelect={props.onSelect} />
      </ModePanel>

      <ModeTabs {...props} className={styles.focusTabs!} numbered />
    </div>
  </PrototypeScreen>
}

function PrototypeScreen({
  children,
  onBack,
  variant,
}: Readonly<{
  children: ReactNode
  onBack: () => void
  variant: ModeSelectionVariant
}>) {
  return <main
    aria-labelledby="mode-title"
    className={`${styles.screen} ${styles[`screen${capitalize(variant)}`]}`}
    data-mode-selection-prototype={variant}
    data-testid="mode-selection-prototype"
  >
    <header className={styles.header}>
      <button className={styles.brand} onClick={onBack} aria-label="Voltar para a Home">
        <BrandNavbarMark />
      </button>
      <button className={styles.back} onClick={onBack}>← Voltar</button>
    </header>
    {children}
  </main>
}

function ModeTabs({
  className,
  numbered = false,
  onInspect,
  onTabListKeyDown,
  registerTab,
  selectedId,
  showDescriptors = false,
}: PrototypeProps & Readonly<{
  className: string
  numbered?: boolean
  showDescriptors?: boolean
}>) {
  return <div
    aria-label="Modos de jogo"
    className={className}
    onKeyDown={onTabListKeyDown}
    role="tablist"
  >
    {MODE_SELECTION_CARDS.map((mode, index) => <button
      aria-controls="mode-sheet"
      aria-label={mode.label}
      aria-selected={mode.id === selectedId}
      className={styles.tab}
      data-mode={mode.id}
      data-tier={mode.tier}
      id={`mode-tab-${mode.id}`}
      key={mode.id}
      onClick={() => onInspect(mode.id)}
      ref={(node) => registerTab(mode.id, node)}
      role="tab"
      tabIndex={mode.id === selectedId ? 0 : -1}
      type="button"
    >
      {numbered && <span className={styles.tabNumber}>{String(index + 1).padStart(2, '0')}</span>}
      <strong>{mode.label}</strong>
      {showDescriptors && <small>{mode.cardTitle}</small>}
    </button>)}
  </div>
}

function ModePanel({
  children,
  className,
  mode,
}: Readonly<{
  children: ReactNode
  className: string
  mode: SelectionCardCopy
  onSelect: (choice: ModeSelectionChoice) => void
}>) {
  return <section
    aria-labelledby={`mode-tab-${mode.id}`}
    className={className}
    data-mode={mode.id}
    data-testid="mode-sheet"
    data-tier={mode.tier}
    id="mode-sheet"
    role="tabpanel"
  >{children}</section>
}

function Facts({ mode }: Readonly<{ mode: SelectionCardCopy }>) {
  return <ul className={styles.facts} aria-label="Regras rápidas">
    {mode.shortFacts.map((fact) => <li key={fact}>{fact}</li>)}
  </ul>
}

function ModeAction({
  mode,
  onSelect,
}: Readonly<{
  mode: SelectionCardCopy
  onSelect: (choice: ModeSelectionChoice) => void
}>) {
  return mode.disabled
    ? <span className={styles.actionMuted}>{mode.playLabel}</span>
    : <button
      className={styles.action}
      data-testid="mode-play"
      onClick={() => onSelect(mode.id)}
      type="button"
    >
      <span>{mode.playLabel}</span>
      <b aria-hidden="true">→</b>
    </button>
}

function PrototypeSwitcher({
  current,
  onChange,
}: Readonly<{
  current: ModeSelectionVariant
  onChange: (variant: ModeSelectionVariant) => void
}>) {
  const index = VARIANTS.findIndex((variant) => variant.id === current)
  const active = VARIANTS[index] ?? VARIANTS[0]
  const cycle = (direction: -1 | 1) => {
    const nextIndex = (index + direction + VARIANTS.length) % VARIANTS.length
    onChange(VARIANTS[nextIndex]!.id)
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      const target = event.target
      if (target instanceof Element && target.closest('button, a, input, textarea, select, [contenteditable="true"], [role="tab"], [role="tablist"]')) return
      event.preventDefault()
      cycle(event.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return <aside className={styles.switcher} aria-label="Alternar protótipo">
    <button type="button" onClick={() => cycle(-1)} aria-label="Protótipo anterior">←</button>
    <div aria-live="polite">
      <span>{active.kicker}</span>
      <strong>{active.label}</strong>
    </div>
    <button type="button" onClick={() => cycle(1)} aria-label="Próximo protótipo">→</button>
  </aside>
}

function readVariant(): ModeSelectionVariant {
  const candidate = new URLSearchParams(window.location.search).get('variant')
  return VARIANTS.some((variant) => variant.id === candidate)
    ? candidate as ModeSelectionVariant
    : 'stage'
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1)
}
