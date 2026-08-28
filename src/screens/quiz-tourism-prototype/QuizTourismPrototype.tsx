import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { BrandNavbarMark } from '../../brand/Brand'
import type { ContentCity } from '../../content/schema'
import styles from './QuizTourismPrototype.module.css'

export type QuizTourismPrototypeVariant = 'entre-paradas'

export type QuizTourismPrototypeRoute = Readonly<{
  variant: QuizTourismPrototypeVariant
}>

export const QUIZ_TOURISM_TRANSITION_MS = 1_400
export const QUIZ_TOURISM_REDUCED_TRANSITION_MS = 240

/** DEV-only answer-to-next-clue transition. */
export function QuizTourismPrototype({
  city,
  currentStop,
  totalStops,
  savedToNotebook,
  onComplete,
}: Readonly<{
  city: ContentCity
  currentStop: number
  totalStops: number
  savedToNotebook: boolean
  onComplete: () => void
}>) {
  const [stage, setStage] = useState<'traveling' | 'leaving'>('traveling')
  const [reducedMotion] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const onCompleteRef = useRef(onComplete)
  const routeFrom = currentStop <= 1 ? 0 : ((currentStop - 2) / Math.max(1, totalStops - 1)) * 100
  const routeTo = ((currentStop - 1) / Math.max(1, totalStops - 1)) * 100
  const markerFrom = currentStop <= 1 ? -4 : routeFrom
  const routeStyle = {
    '--route-from': `${routeFrom}%`,
    '--route-marker-from': `${markerFrom}%`,
    '--route-to': `${routeTo}%`,
  } as CSSProperties

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    const previousOverflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => { document.documentElement.style.overflow = previousOverflow }
  }, [])

  useEffect(() => {
    const duration = reducedMotion ? QUIZ_TOURISM_REDUCED_TRANSITION_MS : QUIZ_TOURISM_TRANSITION_MS
    const leaveTimer = window.setTimeout(() => setStage('leaving'), Math.max(80, duration - 190))
    const completeTimer = window.setTimeout(() => onCompleteRef.current(), duration)
    return () => {
      window.clearTimeout(leaveTimer)
      window.clearTimeout(completeTimer)
    }
  }, [reducedMotion])

  return <section
    aria-atomic="true"
    aria-live="polite"
    className={styles.transition}
    data-prototype-variant="entre-paradas"
    data-reduced-motion={reducedMotion ? 'true' : 'false'}
    data-stage={stage}
    data-testid="quiz-tourism-transition"
    role="status"
  >
    <div className={styles.map} aria-hidden="true" />
    <header className={styles.header}>
      <BrandNavbarMark />
      <div>
        <span>Rota pelo Sul de Minas</span>
        <strong>{String(currentStop).padStart(2, '0')} / {String(totalStops).padStart(2, '0')}</strong>
      </div>
    </header>

    <div className={styles.arrival}>
      <p className={styles.eyebrow}>{savedToNotebook ? 'Cidade reconhecida' : 'Cidade revelada'}</p>
      <h2>
        <span>{city.name}</span>
        <small>{savedToNotebook ? 'entrou no seu Caderno.' : 'marcou esta parada.'}</small>
      </h2>
      <p className={styles.reason}>{city.reasonToVisit}</p>

      <div className={styles.route} style={routeStyle}>
        <div className={styles.routeRail} aria-hidden="true">
          <span className={styles.routeProgress} />
          <span className={styles.routeMarker}>→</span>
        </div>
        <ol aria-label={`Caminho da viagem: parada ${currentStop} de ${totalStops}`} data-testid="tourism-transition-stops">
          {Array.from({ length: totalStops }, (_, index) => {
            const number = index + 1
            const stopState = number < currentStop ? 'done' : number === currentStop ? 'current' : 'next'
            return <li
              aria-label={`Parada ${number}: ${stopState === 'current' ? 'cidade atual' : stopState === 'done' ? 'percorrida' : 'a percorrer'}`}
              data-stop-state={stopState}
              key={number}
            ><span aria-hidden="true">{String(number).padStart(2, '0')}</span></li>
          })}
        </ol>
      </div>

      <p className={styles.nextStop}>Seguindo para a próxima parada…</p>
    </div>
  </section>
}
