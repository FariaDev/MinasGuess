import { useCallback, useEffect, useRef, useState } from 'react'
import type { ClueMedia } from '../../content/asset-loader'
import { ResponsiveImage } from '../ResponsiveImage'
import homeStyles from '../Home.module.css'
import { PrototypeSwitcher } from './PrototypeSwitcher'
import styles from './HomeMotionPrototype.module.css'

// PROTOTYPE: three motion directions for the existing Home photo card,
// switchable through ?variant=. Keep the chosen answer; discard the rest.
export type HomeMotionVariant = 'stack' | 'reveal' | 'guided'

export const HOME_MOTION_VARIANTS = [
  { key: 'stack', label: 'Pilha de fotografias' },
  { key: 'reveal', label: 'Revelação granular' },
  { key: 'guided', label: 'Prévia guiada' },
] as const satisfies ReadonlyArray<Readonly<{ key: HomeMotionVariant; label: string }>>

type ClueIndex = 0 | 1
type DemoPhase = 'waiting' | 'cue' | 'settled'

type ViewerProps = Readonly<{
  clues: readonly [ClueMedia, ClueMedia]
}>

export function HomeMotionPrototype({ featureMedia, secondaryMedia }: Readonly<{
  featureMedia: ClueMedia
  secondaryMedia: ClueMedia
}>) {
  const [variant, setVariant] = useState<HomeMotionVariant>(readVariant)
  const clues = [featureMedia, secondaryMedia] as const

  const chooseVariant = useCallback((nextVariant: HomeMotionVariant) => {
    const url = new URL(window.location.href)
    url.searchParams.set('variant', nextVariant)
    window.history.replaceState(window.history.state, '', url)
    setVariant(nextVariant)
  }, [])

  return <>
    <MotionViewer clues={clues} key={variant} variant={variant} />
    {import.meta.env.DEV ? <PrototypeSwitcher
      current={variant}
      onChange={chooseVariant}
      variants={HOME_MOTION_VARIANTS}
    /> : null}
  </>
}

function MotionViewer({ clues, variant }: ViewerProps & Readonly<{ variant: HomeMotionVariant }>) {
  if (variant === 'reveal') return <RevealViewer clues={clues} />
  if (variant === 'guided') return <GuidedViewer clues={clues} />
  return <StackViewer clues={clues} />
}

function StackViewer({ clues }: ViewerProps) {
  const { clueIndex, chooseClue } = useOneShotDemo()

  return <div
    aria-label="Duas fotografias usadas como pistas no jogo"
    className={`${homeStyles.clueViewer} ${styles.stackViewer}`}
    data-testid="atlas-clue-viewer"
  >
    <div className={styles.stackCards}>
      {clues.map((clue, index) => {
        const typedIndex = index as ClueIndex
        const isActive = clueIndex === typedIndex
        return <figure aria-hidden={isActive ? undefined : true} data-active={isActive} key={clue.assetId}>
          <ResponsiveImage
            alt={isActive ? clue.alt : ''}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            loading="eager"
            media={clue}
            objectPosition={objectPosition(typedIndex)}
            sizes="(max-width: 48rem) 100vw, 54vw"
          />
          <ClueCaption clueIndex={typedIndex} />
        </figure>
      })}
    </div>
    <ClueSwitcher clueIndex={clueIndex} onChoose={chooseClue} />
  </div>
}

function RevealViewer({ clues }: ViewerProps) {
  const { clueIndex, chooseClue } = useOneShotDemo()

  return <div
    aria-label="Duas fotografias usadas como pistas no jogo"
    className={`${homeStyles.clueViewer} ${styles.revealViewer}`}
    data-testid="atlas-clue-viewer"
  >
    <figure>
      <div className={styles.revealStage} data-clue={clueIndex}>
        {clues.map((clue, index) => <div
          aria-hidden={clueIndex === index ? undefined : true}
          className={index === 0 ? styles.revealPrimary : styles.revealSecondary}
          key={clue.assetId}
        >
          <ResponsiveImage
            alt={clueIndex === index ? clue.alt : ''}
            fetchPriority={index === 0 ? 'high' : 'auto'}
            loading="eager"
            media={clue}
            objectPosition={objectPosition(index as ClueIndex)}
            sizes="(max-width: 48rem) 100vw, 54vw"
          />
        </div>)}
      </div>
      <ClueCaption clueIndex={clueIndex} />
    </figure>
    <ClueSwitcher clueIndex={clueIndex} onChoose={chooseClue} />
  </div>
}

function GuidedViewer({ clues }: ViewerProps) {
  const { clueIndex, demoPhase, chooseClue } = useOneShotDemo()

  return <div
    aria-label="Duas fotografias usadas como pistas no jogo"
    className={`${homeStyles.clueViewer} ${styles.guidedViewer}`}
    data-testid="atlas-clue-viewer"
  >
    <figure>
      <div className={styles.guidedWindow}>
        <div className={styles.guidedTrack} data-clue={clueIndex}>
          {clues.map((clue, index) => <div aria-hidden={clueIndex === index ? undefined : true} key={clue.assetId}>
            <ResponsiveImage
              alt={clueIndex === index ? clue.alt : ''}
              fetchPriority={index === 0 ? 'high' : 'auto'}
              loading="eager"
              media={clue}
              objectPosition={objectPosition(index as ClueIndex)}
              sizes="(max-width: 48rem) 100vw, 54vw"
            />
          </div>)}
        </div>
      </div>
      <ClueCaption clueIndex={clueIndex} />
    </figure>
    <ClueSwitcher clueIndex={clueIndex} cueSecondClue={demoPhase === 'cue'} onChoose={chooseClue} />
  </div>
}

function ClueCaption({ clueIndex }: Readonly<{ clueIndex: ClueIndex }>) {
  return <figcaption><span>Pista {clueIndex + 1} de 2</span><span>Cidade não revelada</span></figcaption>
}

function ClueSwitcher({ clueIndex, cueSecondClue = false, onChoose }: Readonly<{
  clueIndex: ClueIndex
  cueSecondClue?: boolean
  onChoose: (index: ClueIndex) => void
}>) {
  return <div className={`${homeStyles.clueSwitcher} ${styles.prototypeClueSwitcher}`} aria-label="Alternar fotografia da pista">
    {[0, 1].map((index) => <button
      aria-label={`Mostrar pista ${index + 1}`}
      aria-pressed={clueIndex === index}
      data-cued={cueSecondClue && index === 1}
      key={index}
      onClick={() => onChoose(index as ClueIndex)}
      type="button"
    >{index + 1}</button>)}
  </div>
}

function useOneShotDemo() {
  const [reduceMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const [clueIndex, setClueIndex] = useState<ClueIndex>(0)
  const [demoPhase, setDemoPhase] = useState<DemoPhase>(() => reduceMotion ? 'settled' : 'waiting')
  const timers = useRef<number[]>([])

  const clearTimers = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer))
    timers.current = []
  }, [])

  const stopDemo = useCallback(() => {
    clearTimers()
    setDemoPhase('settled')
  }, [clearTimers])

  useEffect(() => {
    if (reduceMotion) return

    timers.current = [
      window.setTimeout(() => setDemoPhase('cue'), 1_400),
      window.setTimeout(() => {
        setClueIndex(1)
        setDemoPhase('settled')
        timers.current = []
      }, 2_200),
    ]

    return clearTimers
  }, [clearTimers, reduceMotion])

  const chooseClue = useCallback((nextClue: ClueIndex) => {
    stopDemo()
    setClueIndex(nextClue)
  }, [stopDemo])

  return { clueIndex, demoPhase, chooseClue } as const
}

function objectPosition(index: ClueIndex) {
  return index === 0 ? '56% 44%' : '50% 50%'
}

function readVariant(): HomeMotionVariant {
  const candidate = new URLSearchParams(window.location.search).get('variant')
  return HOME_MOTION_VARIANTS.some(({ key }) => key === candidate)
    ? candidate as HomeMotionVariant
    : 'stack'
}
