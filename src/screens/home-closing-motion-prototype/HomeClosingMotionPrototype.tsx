import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'
import { Mascot } from '../../brand/Mascot'
import type { MascotPose } from '../../brand/mascote'
import homeStyles from '../Home.module.css'
import { PrototypeSwitcher } from './PrototypeSwitcher'
import styles from './HomeClosingMotionPrototype.module.css'

// PROTOTYPE: three photographic directions for the existing Home closing,
// switchable through ?variant=. Keep the chosen answer; discard the rest.
export type HomeClosingVariant = 'film' | 'darkroom' | 'projector'

export type HomeClosingStep = Readonly<{
  title: string
  description: string
  mascot: MascotPose
}>

export const HOME_CLOSING_VARIANTS = [
  { key: 'film', label: 'Rolo fotográfico' },
  { key: 'darkroom', label: 'Mesa de revelação' },
  { key: 'projector', label: 'Projetor de pistas' },
] as const satisfies ReadonlyArray<Readonly<{ key: HomeClosingVariant; label: string }>>

export function HomeClosingMotionPrototype({ onChooseMode, steps }: Readonly<{
  onChooseMode: () => void
  steps: readonly HomeClosingStep[]
}>) {
  const [variant, setVariant] = useState<HomeClosingVariant>(() => import.meta.env.DEV ? readVariant() : 'film')

  const chooseVariant = useCallback((nextVariant: HomeClosingVariant) => {
    const url = new URL(window.location.href)
    url.searchParams.set('variant', nextVariant)
    window.history.replaceState(window.history.state, '', url)
    setVariant(nextVariant)
  }, [])

  return <div
    className={styles.prototype}
    data-home-motion-variant={variant}
    data-testid="home-motion-prototype"
  >
    <MotionVariant key={variant} onChooseMode={onChooseMode} steps={steps} variant={variant} />
    {import.meta.env.DEV ? <PrototypeSwitcher
      current={variant}
      onChange={chooseVariant}
      variants={HOME_CLOSING_VARIANTS}
    /> : null}
  </div>
}

function MotionVariant({ onChooseMode, steps, variant }: Readonly<{
  onChooseMode: () => void
  steps: readonly HomeClosingStep[]
  variant: HomeClosingVariant
}>) {
  if (variant === 'darkroom') return <DarkroomVariant onChooseMode={onChooseMode} steps={steps} />
  if (variant === 'projector') return <ProjectorVariant onChooseMode={onChooseMode} steps={steps} />
  return <FilmVariant onChooseMode={onChooseMode} steps={steps} />
}

function FilmVariant({ onChooseMode, steps }: VariantProps) {
  const { revealed, targetRef } = useOneShotReveal<HTMLElement>()

  return <section
    aria-labelledby="atlas-mechanics-title"
    className={`${styles.motionSection} ${styles.film}`}
    data-revealed={revealed}
    id="atlas-mechanics"
    ref={targetRef}
  >
    <MotionHeading eyebrow="FILM · Quatro quadros" />
    <div className={styles.filmShell}>
      <ol
        aria-label="Etapas da mecânica do jogo"
        className={styles.filmStrip}
        data-testid="home-mechanics-rail"
      >
        {steps.map((step, index) => <li
          className={styles.filmFrame}
          key={step.title}
          style={stepStyle(index)}
        >
          <span className={styles.frameNumber}>Quadro {String(index + 1).padStart(2, '0')}</span>
          <Mascot className={styles.filmMascot} pose={step.mascot} />
          <div className={styles.frameCopy}>
            <h3>{step.title}</h3>
            <p>{step.description}</p>
          </div>
        </li>)}
      </ol>
    </div>
    <section
      aria-labelledby="atlas-final-title"
      className={styles.filmFinal}
      data-revealed={revealed}
      data-testid="home-final-cta"
    >
      <span className={styles.finalFrameNumber}>Quadro final · a escolha é sua</span>
      <div className={styles.filmFinalCopy}>
        <h2 id="atlas-final-title">Pronto para jogar?</h2>
        <p>Escolha o modo e comece a adivinhar cidades do Sul de Minas.</p>
        <PlayButton onChooseMode={onChooseMode} />
      </div>
      <Mascot className={styles.filmFinalMascot} pose="onda" />
    </section>
  </section>
}

function DarkroomVariant({ onChooseMode, steps }: VariantProps) {
  const { revealed, targetRef } = useOneShotReveal<HTMLElement>()

  return <section
    aria-labelledby="atlas-mechanics-title"
    className={`${styles.motionSection} ${styles.darkroom}`}
    data-revealed={revealed}
    id="atlas-mechanics"
    ref={targetRef}
  >
    <MotionHeading eyebrow="DARKROOM · Mesa de revelação" />
    <ol
      aria-label="Etapas da mecânica do jogo"
      className={styles.printTable}
      data-testid="home-mechanics-rail"
    >
      {steps.map((step, index) => <li
        className={styles.print}
        key={step.title}
        style={printStyle(index)}
      >
        <span className={styles.printIndex}>{String(index + 1).padStart(2, '0')}</span>
        <Mascot className={styles.printMascot} pose={step.mascot} />
        <div className={styles.printCopy}>
          <h3>{step.title}</h3>
          <p>{step.description}</p>
        </div>
        <span aria-hidden="true" className={styles.printMark}>MG</span>
      </li>)}
    </ol>
    <section
      aria-labelledby="atlas-final-title"
      className={styles.darkroomFinal}
      data-revealed={revealed}
      data-testid="home-final-cta"
    >
      <Mascot className={styles.darkroomFinalMascot} pose="onda" />
      <div className={styles.darkroomFinalCopy}>
        <span>Imagem pronta · próximo destino</span>
        <h2 id="atlas-final-title">Pronto para jogar?</h2>
        <p>Escolha o modo e comece a adivinhar cidades do Sul de Minas.</p>
        <PlayButton onChooseMode={onChooseMode} />
      </div>
    </section>
  </section>
}

function ProjectorVariant({ onChooseMode, steps }: VariantProps) {
  return <section
    aria-labelledby="atlas-mechanics-title"
    className={`${styles.motionSection} ${styles.projector}`}
    id="atlas-mechanics"
  >
    <MotionHeading eyebrow="SLIDES · Projetor de pistas" />
    <ol
      aria-label="Etapas da mecânica do jogo"
      className={styles.projectorSequence}
      data-testid="home-mechanics-rail"
    >
      {steps.map((step, index) => <ProjectorStep index={index} key={step.title} step={step} />)}
    </ol>
    <ProjectorFinal onChooseMode={onChooseMode} />
  </section>
}

function ProjectorStep({ index, step }: Readonly<{ index: number; step: HomeClosingStep }>) {
  const { revealed, targetRef } = useOneShotReveal<HTMLLIElement>()

  return <li
    className={styles.projectorStop}
    data-revealed={revealed}
    ref={targetRef}
    style={stepStyle(index)}
  >
    <article className={styles.projectorFrame}>
      <div className={styles.projectorCounter}>
        <span>{String(index + 1).padStart(2, '0')}</span>
        <small>de 04</small>
      </div>
      <div className={styles.projectorCopy}>
        <span>Etapa {index + 1}</span>
        <h3>{step.title}</h3>
        <p>{step.description}</p>
      </div>
      <Mascot className={styles.projectorMascot} pose={step.mascot} />
    </article>
  </li>
}

function ProjectorFinal({ onChooseMode }: Readonly<{ onChooseMode: () => void }>) {
  const { revealed, targetRef } = useOneShotReveal<HTMLElement>()

  return <section
    aria-labelledby="atlas-final-title"
    className={styles.projectorFinal}
    data-revealed={revealed}
    data-testid="home-final-cta"
    ref={targetRef}
  >
    <div className={styles.projectorFinalCounter}>05 <span>fim do rolo</span></div>
    <div className={styles.projectorFinalCopy}>
      <h2 id="atlas-final-title">Pronto para jogar?</h2>
      <p>Escolha o modo e comece a adivinhar cidades do Sul de Minas.</p>
      <PlayButton onChooseMode={onChooseMode} />
    </div>
    <Mascot className={styles.projectorFinalMascot} pose="onda" />
  </section>
}

function MotionHeading({ eyebrow }: Readonly<{ eyebrow: string }>) {
  return <header className={styles.motionHeading}>
    <span>{eyebrow}</span>
    <h2 id="atlas-mechanics-title">Como funciona</h2>
    <p>O mesmo loop a cada cidade: olhar, decidir e descobrir — em qualquer modo.</p>
  </header>
}

function PlayButton({ onChooseMode }: Readonly<{ onChooseMode: () => void }>) {
  return <button className={homeStyles.primaryButton} onClick={onChooseMode} type="button">Jogar agora</button>
}

type VariantProps = Readonly<{
  onChooseMode: () => void
  steps: readonly HomeClosingStep[]
}>

function useOneShotReveal<T extends Element>(): Readonly<{
  revealed: boolean
  targetRef: RefObject<T | null>
}> {
  const [reduceMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const [revealed, setRevealed] = useState(() => (
    reduceMotion || typeof window.IntersectionObserver !== 'function'
  ))
  const targetRef = useRef<T>(null)

  useEffect(() => {
    if (revealed) return

    const target = targetRef.current
    if (!target) return

    const observer = new window.IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      setRevealed(true)
      observer.disconnect()
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.16 })

    observer.observe(target)
    return () => observer.disconnect()
  }, [revealed])

  return { revealed, targetRef }
}

function stepStyle(index: number): CSSProperties {
  return { '--step-index': index } as CSSProperties
}

function printStyle(index: number): CSSProperties {
  const rotations = ['-2.4deg', '1.6deg', '-1.2deg', '2.1deg']
  const xOffsets = ['-1.5rem', '1rem', '-0.6rem', '1.35rem']
  const yOffsets = ['1rem', '-0.5rem', '0.7rem', '-0.25rem']
  return {
    '--step-index': index,
    '--print-rotation': rotations[index] ?? '0deg',
    '--print-x': xOffsets[index] ?? '0',
    '--print-y': yOffsets[index] ?? '0',
  } as CSSProperties
}

function readVariant(): HomeClosingVariant {
  const candidate = new URLSearchParams(window.location.search).get('variant')
  return HOME_CLOSING_VARIANTS.some(({ key }) => key === candidate)
    ? candidate as HomeClosingVariant
    : 'film'
}
