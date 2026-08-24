import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import type { ClueMedia } from '../content/asset-loader'
import { ResponsiveImage } from './ResponsiveImage'
import styles from './HomePhotoStack.module.css'

const CYCLE_MS = 520
const AUTO_ADVANCE_MS = 4_000
const INTERACTION_CUE_MS = 2_700
const PHOTO_STACK_LEARNED_KEY = 'minasguess:home-photo-stack-learned'

const placements = [
  { x: '0rem', y: '0rem', rotation: '0.2deg', scale: '1' },
  { x: '-0.72rem', y: '0.58rem', rotation: '-2.1deg', scale: '0.982' },
  { x: '0.68rem', y: '1rem', rotation: '1.7deg', scale: '0.965' },
  { x: '-0.18rem', y: '1.34rem', rotation: '-0.8deg', scale: '0.95' },
] as const

type CyclingState = Readonly<{ from: number; to: number }> | null

type CardStyle = CSSProperties & Readonly<{
  '--stack-x': string
  '--stack-y': string
  '--stack-rotation': string
  '--stack-scale': string
  '--stack-z': string
  '--stack-delay': string
}>

export function HomePhotoStack({ clues }: Readonly<{ clues: readonly ClueMedia[] }>) {
  const [activeIndex, setActiveIndex] = useState(0)
  const [cycling, setCycling] = useState<CyclingState>(null)
  const [hasLearnedInteraction, setHasLearnedInteraction] = useState(readLearnedInteraction)
  const [hasPlayedInteractionCue, setHasPlayedInteractionCue] = useState(false)
  const [interactionPaused, setInteractionPaused] = useState(false)
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState !== 'hidden')
  const [reduceMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const cycleTimer = useRef<number | undefined>(undefined)
  const autoTimer = useRef<number | undefined>(undefined)

  const clearCycleTimer = useCallback(() => {
    if (cycleTimer.current !== undefined) window.clearTimeout(cycleTimer.current)
    cycleTimer.current = undefined
  }, [])

  const clearAutoTimer = useCallback(() => {
    if (autoTimer.current !== undefined) window.clearTimeout(autoTimer.current)
    autoTimer.current = undefined
  }, [])

  useEffect(() => () => {
    clearCycleTimer()
    clearAutoTimer()
  }, [clearAutoTimer, clearCycleTimer])

  useEffect(() => {
    const handleVisibilityChange = () => setPageVisible(document.visibilityState !== 'hidden')
    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [])

  useEffect(() => {
    if (reduceMotion || hasLearnedInteraction || hasPlayedInteractionCue) return
    const cueTimer = window.setTimeout(() => setHasPlayedInteractionCue(true), INTERACTION_CUE_MS)
    return () => window.clearTimeout(cueTimer)
  }, [hasLearnedInteraction, hasPlayedInteractionCue, reduceMotion])

  const advance = useCallback(() => {
    if (clues.length < 2) return
    const nextIndex = (activeIndex + 1) % clues.length
    clearCycleTimer()

    if (reduceMotion) {
      setActiveIndex(nextIndex)
      setCycling(null)
      return
    }

    setCycling({ from: activeIndex, to: nextIndex })
    setActiveIndex(nextIndex)
    cycleTimer.current = window.setTimeout(() => {
      setCycling(null)
      cycleTimer.current = undefined
    }, CYCLE_MS)
  }, [activeIndex, clearCycleTimer, clues.length, reduceMotion])

  const advanceManually = useCallback(() => {
    setHasLearnedInteraction(true)
    rememberLearnedInteraction()
    advance()
  }, [advance])

  useEffect(() => {
    clearAutoTimer()
    if (clues.length < 2 || reduceMotion || interactionPaused || !pageVisible) return

    autoTimer.current = window.setTimeout(() => {
      autoTimer.current = undefined
      advance()
    }, AUTO_ADVANCE_MS)

    return clearAutoTimer
  }, [advance, clearAutoTimer, clues.length, interactionPaused, pageVisible, reduceMotion])

  if (clues.length === 0) return null

  const safeActiveIndex = activeIndex % clues.length
  const nextIndex = (safeActiveIndex + 1) % clues.length
  const showInteractionCue = !reduceMotion && !hasLearnedInteraction && !hasPlayedInteractionCue

  return <div
    aria-label="Pilha de fotografias usadas como pistas no jogo"
    className={styles.viewer}
    data-auto-rotation={reduceMotion ? 'disabled' : interactionPaused || !pageVisible ? 'paused' : 'running'}
    data-auto-rotation-delay={AUTO_ADVANCE_MS}
    data-testid="atlas-clue-viewer"
    onBlurCapture={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setInteractionPaused(false)
    }}
    onFocusCapture={() => setInteractionPaused(true)}
    onMouseEnter={() => setInteractionPaused(true)}
    onMouseLeave={() => setInteractionPaused(false)}
  >
    <div className={styles.stackCards} data-cycling={cycling !== null}>
      {clues.map((clue, index) => {
        const isActive = safeActiveIndex === index
        const isDeparting = cycling?.from === index
        const shouldRenderPhoto = isActive || isDeparting
        return <figure
          aria-hidden={isActive ? undefined : true}
          className={styles.card}
          data-active={isActive}
          data-departing={isDeparting}
          key={clue.assetId}
          style={cardStyle(index, safeActiveIndex, clues.length)}
        >
          <button
            aria-label={`Mostrar próxima pista ${nextIndex + 1} de ${clues.length}`}
            className={styles.photoButton}
            disabled={!isActive || clues.length < 2}
            onClick={advanceManually}
            tabIndex={isActive ? 0 : -1}
            type="button"
          >
            {shouldRenderPhoto ? <ResponsiveImage
              alt={isActive ? clue.alt : ''}
              fetchPriority={index === 0 ? 'high' : 'auto'}
              loading={isActive ? 'eager' : 'lazy'}
              media={clue}
              objectPosition={index === 0 ? '56% 44%' : '50% 50%'}
              sizes="(max-width: 48rem) 100vw, 54vw"
            /> : <span aria-hidden="true" className={styles.photoPlaceholder} />}
            {isActive && showInteractionCue ? <span
              aria-hidden="true"
              className={styles.photoInteractionCue}
              data-testid="home-photo-interaction-cue"
            >
              <span className={styles.photoInteractionMark} />
              Clique ou toque na foto
            </span> : null}
          </button>
          <figcaption aria-live={isActive ? 'polite' : undefined}>
            <span>Pista {index + 1} de {clues.length}</span>
            <span>Próxima foto <span aria-hidden="true">→</span></span>
          </figcaption>
        </figure>
      })}
    </div>
  </div>
}

function readLearnedInteraction() {
  try {
    return window.localStorage.getItem(PHOTO_STACK_LEARNED_KEY) === 'true'
  } catch {
    return false
  }
}

function rememberLearnedInteraction() {
  try {
    window.localStorage.setItem(PHOTO_STACK_LEARNED_KEY, 'true')
  } catch {
    // The cue still stays dismissed for this visit when storage is unavailable.
  }
}

function cardStyle(index: number, activeIndex: number, total: number): CardStyle {
  const depth = (index - activeIndex + total) % total
  const placement = placements[Math.min(depth, placements.length - 1)]!
  return {
    '--stack-x': placement.x,
    '--stack-y': placement.y,
    '--stack-rotation': placement.rotation,
    '--stack-scale': placement.scale,
    '--stack-z': String(total - depth),
    '--stack-delay': `${depth * 70}ms`,
  }
}
