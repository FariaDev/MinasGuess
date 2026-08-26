import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { GameMode } from '../game-core'
import { BrandNavbarMark } from '../brand/Brand'
import { ModeCompass } from './ModeCompass'
import {
  MODE_SELECTION_CARDS,
  type ModeSelectionChoice,
  type SelectionCardCopy,
} from './mode-copy'
import styles from './ModeSelection.module.css'

const MODE_IDS = MODE_SELECTION_CARDS.map((mode) => mode.id)
const DIRECTION_BY_MODE: Readonly<Record<ModeSelectionChoice, 'north' | 'east' | 'south' | 'west'>> = {
  classic: 'north',
  challenge: 'east',
  competition: 'south',
  custom: 'west',
}
const ANGLE_BY_MODE: Readonly<Record<ModeSelectionChoice, number>> = {
  classic: 0,
  challenge: 90,
  competition: 180,
  custom: 270,
}
const MODE_BY_ARROW: Readonly<Record<string, ModeSelectionChoice>> = {
  ArrowUp: 'classic',
  ArrowRight: 'challenge',
  ArrowDown: 'competition',
  ArrowLeft: 'custom',
}

export function ModeSelection({ onSelect, onBack }: Readonly<{
  onSelect: (choice: ModeSelectionChoice) => void
  onBack: () => void
}>) {
  const [selectedId, setSelectedId] = useState<ModeSelectionChoice>('classic')
  const [focusId, setFocusId] = useState<ModeSelectionChoice>('classic')
  const selected = MODE_SELECTION_CARDS.find((mode) => mode.id === selectedId) ?? MODE_SELECTION_CARDS[0]!
  const modeRefs = useRef<Partial<Record<ModeSelectionChoice, HTMLButtonElement | null>>>({})
  const needleRef = useRef<SVGGElement>(null)
  const currentAngleRef = useRef(0)
  const needleAnimationRef = useRef<Animation | null>(null)

  const pointNeedle = (angle: number) => {
    const needle = needleRef.current
    if (!needle) return
    currentAngleRef.current = angle
    needle.style.transform = `rotate(${angle}deg)`
  }

  const pointNeedleTo = (id: ModeSelectionChoice) => {
    const needle = needleRef.current
    if (!needle) return
    const renderedTransform = getComputedStyle(needle).transform
    const matrix = renderedTransform.match(/^matrix\(([^)]+)\)$/)
    if (matrix) {
      const [a, b] = matrix[1]!.split(',').map(Number)
      if (Number.isFinite(a) && Number.isFinite(b)) currentAngleRef.current = Math.atan2(b!, a!) * 180 / Math.PI
    }
    needleAnimationRef.current?.cancel()
    const start = currentAngleRef.current
    const target = ANGLE_BY_MODE[id]
    const normalizedStart = ((start % 360) + 360) % 360
    const directDelta = ((target - normalizedStart + 540) % 360) - 180
    const finish = start + directDelta
    needle.dataset.moving = 'true'
    const reduceMotion = typeof window.matchMedia === 'function'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion || typeof needle.animate !== 'function') {
      delete needle.dataset.moving
      pointNeedle(target)
      return
    }
    // Keep the underlying transform on the same continuous angle used by the
    // animation. Replacing -90deg with its equivalent 270deg at the end would
    // make CSS interpolate an unwanted extra 360deg turn.
    pointNeedle(finish)
    const animation = needle.animate(
      [{ transform: `rotate(${start}deg)` }, { transform: `rotate(${finish}deg)` }],
      { duration: 240, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' },
    )
    needleAnimationRef.current = animation
    void animation.finished.then(() => {
      if (needleAnimationRef.current !== animation) return
      delete needle.dataset.moving
      needleAnimationRef.current = null
    }).catch(() => undefined)
  }

  const inspectMode = (id: ModeSelectionChoice, withMotion: boolean) => {
    setFocusId(id)
    setSelectedId(id)
    if (withMotion) {
      pointNeedleTo(id)
      return
    }
    needleAnimationRef.current?.cancel()
    needleAnimationRef.current = null
    const needle = needleRef.current
    if (needle) delete needle.dataset.moving
    pointNeedle(ANGLE_BY_MODE[id])
  }

  useEffect(() => () => needleAnimationRef.current?.cancel(), [])

  const onModeListKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const nextId = MODE_BY_ARROW[event.key]
      ?? (event.key === 'Home' ? MODE_IDS[0] : event.key === 'End' ? MODE_IDS[MODE_IDS.length - 1] : undefined)
    if (!nextId) return
    event.preventDefault()
    setFocusId(nextId)
    modeRefs.current[nextId]?.focus()
  }

  return <main className={styles.screen} aria-labelledby="mode-title">
    <header className={styles.header}>
      <button className={styles.brand} onClick={onBack} aria-label="Voltar para a Home"><BrandNavbarMark /></button>
      <button className={styles.back} onClick={onBack}>← Voltar</button>
    </header>

    <section className={styles.stage}>
      <ModeDetails mode={selected} onSelect={onSelect} />

      <div className={styles.dialPanel} aria-label="Seletor de modos por bússola">
        <div className={styles.dial}>
          <div className={styles.compassDock}>
            <ModeCompass className={styles.compass} ref={needleRef} />
          </div>

          <div className={styles.modeIndex} onKeyDown={onModeListKeyDown} role="group" aria-label="Modos de jogo">
            {MODE_SELECTION_CARDS.map((mode) => (
              <button
                aria-controls="mode-details"
                aria-label={`${mode.label}: ${mode.cardTitle}`}
                aria-pressed={mode.id === selectedId}
                className={styles.modeNode}
                data-active={mode.id === selectedId}
                data-direction={DIRECTION_BY_MODE[mode.id]}
                data-mode={mode.id}
                id={`mode-choice-${mode.id}`}
                key={mode.id}
                onClick={(event) => inspectMode(mode.id, event.detail > 0)}
                ref={(node) => { modeRefs.current[mode.id] = node }}
                tabIndex={mode.id === focusId ? 0 : -1}
                type="button"
              >
                <span>{mode.label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  </main>
}

function ModeDetails({ mode, onSelect }: Readonly<{
  mode: SelectionCardCopy
  onSelect: (choice: ModeSelectionChoice) => void
}>) {
  return <section
    aria-labelledby="mode-title"
    aria-live="polite"
    className={styles.details}
    data-mode={mode.id}
    id="mode-details"
  >
    <span className={styles.eyebrow}>Escolha o modo</span>
    <h1 className={styles.title} id="mode-title">{mode.label}</h1>
    <strong className={styles.lead}>{mode.cardTitle}</strong>
    <p className={styles.description}>{mode.cardSummary}</p>
    <ul className={styles.facts} aria-label="Características do modo">
      {mode.shortFacts.map((fact) => <li key={fact}>{fact}</li>)}
    </ul>
    {mode.disabled
      ? <span className={styles.actionMuted}>{mode.playLabel}</span>
      : <button
        className={styles.action}
        data-testid="mode-play"
        onClick={() => onSelect(mode.id)}
        type="button"
      >{mode.playLabel}<b aria-hidden="true">→</b></button>}
  </section>
}

export type { ModeSelectionChoice, GameMode }
