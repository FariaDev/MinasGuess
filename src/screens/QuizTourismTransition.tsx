import { useRef, type CSSProperties } from 'react'
import { BrandButton } from '../brand/Brand'
import type { ContentCity } from '../content/schema'
import type { CityTravelIntent, TravelIntent } from '../persistence/travel-intent'
import { cityPlanningUrl } from '../util/external-links'
import { TravelIntentControls } from './TravelIntentControls'
import { useModalFocusTrap } from './use-modal-focus-trap'
import styles from './QuizTourismTransition.module.css'

export type QuizTourismPrototypeVariant = 'entre-paradas'

export type QuizTourismPrototypeRoute = Readonly<{
  variant: QuizTourismPrototypeVariant
}>

/** Official answer-to-next-clue tourism transition. */
export function QuizTourismTransition({
  city,
  currentStop,
  totalStops,
  savedToNotebook,
  travelIntent = {},
  finalStop = false,
  onTravelIntentChange,
  onHome,
  onComplete,
}: Readonly<{
  city: ContentCity
  currentStop: number
  totalStops: number
  savedToNotebook: boolean
  travelIntent?: Readonly<Record<string, TravelIntent>>
  finalStop?: boolean
  onTravelIntentChange?: (cityId: string, intent: CityTravelIntent | null) => void
  onHome: () => void
  onComplete: () => void
}>) {
  const completedRef = useRef(false)
  const dialogRef = useRef<HTMLElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)
  const routeFrom = currentStop <= 1 ? 0 : ((currentStop - 2) / Math.max(1, totalStops - 1)) * 100
  const routeTo = ((currentStop - 1) / Math.max(1, totalStops - 1)) * 100
  const routeStyle = {
    '--route-from': `${routeFrom}%`,
    '--route-to': `${routeTo}%`,
  } as CSSProperties

  const completeNow = () => {
    if (completedRef.current) return
    completedRef.current = true
    onComplete()
    window.requestAnimationFrame(() => document.getElementById('quiz-title')?.focus())
  }

  // Home is an explicit action; Escape must not abandon the current match.
  useModalFocusTrap(dialogRef, true, () => undefined, titleRef)

  return <section
    aria-modal="true"
    aria-labelledby="quiz-tourism-transition-title"
    className={styles.transition}
    data-testid="quiz-tourism-transition"
    ref={dialogRef}
    role="dialog"
    tabIndex={-1}
  >
    <div className={styles.map} aria-hidden="true" />
    <header className={styles.header}>
      <BrandButton className={styles.brand} onClick={onHome} />
      <div>
        <span>Rota pelo Sul de Minas</span>
        <strong>{String(currentStop).padStart(2, '0')} / {String(totalStops).padStart(2, '0')}</strong>
      </div>
    </header>

    <div className={styles.arrival}>
      <p className={styles.eyebrow}>{savedToNotebook ? 'Cidade reconhecida' : 'Cidade revelada'}</p>
      <h2 id="quiz-tourism-transition-title" ref={titleRef} tabIndex={-1}>
        <span>{city.name}</span>
        <small>{savedToNotebook ? 'entrou no seu Caderno.' : 'marcou esta parada.'}</small>
      </h2>
      <p className={styles.reason}>{city.reasonToVisit}</p>

      <div className={styles.planning}>
        {onTravelIntentChange ? <TravelIntentControls
          cityName={city.name}
          compact
          value={travelIntent[city.id] ?? null}
          onChange={(intent) => onTravelIntentChange(city.id, intent)}
        /> : null}
        <a href={cityPlanningUrl(city.id)} rel="noreferrer" target="_blank">
          Planejar visita <span aria-hidden="true">↗</span>
        </a>
      </div>

      <div className={styles.route} style={routeStyle}>
        <div className={styles.routeRail} aria-hidden="true">
          <span className={styles.routeProgress} />
          <span className={styles.routeMarker} data-testid="tourism-transition-marker">→</span>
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

      <div className={styles.transitionFooter}>
        <p className={styles.nextStop}>Leia no seu tempo.</p>
        <button data-testid="tourism-transition-continue" onClick={completeNow} type="button">
          {finalStop ? 'Ver resultado' : 'Seguir para a próxima parada'} <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  </section>
}

/** Backwards-compatible DEV preview export while the former review URL is retired. */
export const QuizTourismPrototype = QuizTourismTransition
