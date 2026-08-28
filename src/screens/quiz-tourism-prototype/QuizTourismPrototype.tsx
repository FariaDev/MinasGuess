import { useEffect, useState } from 'react'
import type { ContentCity } from '../../content/schema'
import styles from './QuizTourismPrototype.module.css'

export type QuizTourismPrototypeVariant = 'parada-na-rota'

export type QuizTourismPrototypeRoute = Readonly<{
  variant: QuizTourismPrototypeVariant
}>

/**
 * Throwaway DEV preview: tourism becomes continuity between rounds instead of
 * another information card inside the answer panel.
 */
export function QuizTourismPrototype({
  city,
  currentStop,
  totalStops,
}: Readonly<{
  city: ContentCity
  currentStop: number
  totalStops: number
}>) {
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const url = new URL(window.location.href)
    if (url.searchParams.get('variant') === 'parada-na-rota') return
    url.searchParams.set('variant', 'parada-na-rota')
    window.history.replaceState(window.history.state, '', `${url.search}${url.hash}`)
  }, [])

  return <aside
    aria-labelledby="quiz-tourism-prototype-title"
    className={styles.routeStop}
    data-prototype-variant="parada-na-rota"
    data-route-saved={saved ? 'true' : 'false'}
    data-testid="quiz-tourism-prototype"
  >
    <div className={styles.routeLead}>
      <span className={styles.eyebrow}>Parada {currentStop} entrou no caminho</span>
      <h2 id="quiz-tourism-prototype-title">{city.reasonToVisit}</h2>
    </div>

    <div className={styles.routeProgress}>
      <ol aria-label={`Rota da viagem: parada ${currentStop} de ${totalStops}`} data-testid="tourism-route-stops">
        {Array.from({ length: totalStops }, (_, index) => {
          const number = index + 1
          const stopState = number < currentStop ? 'done' : number === currentStop ? 'current' : 'next'
          return <li data-stop-state={stopState} key={number}>
            <span aria-hidden="true">{String(number).padStart(2, '0')}</span>
            <span className={styles.visuallyHidden}>{stopState === 'current' ? 'Parada atual' : stopState === 'done' ? 'Parada percorrida' : 'Próxima parada'}</span>
          </li>
        })}
      </ol>
      <span>Seu caminho pelo Sul de Minas</span>
    </div>

    <div className={styles.routeAction}>
      <button
        aria-label={`${saved ? 'Remover' : 'Guardar'} ${city.name} ${saved ? 'da' : 'na'} rota`}
        aria-pressed={saved}
        onClick={() => setSaved((value) => !value)}
        type="button"
      >
        <span aria-hidden="true">{saved ? '✓' : '+'}</span>
        {saved ? 'Guardada na rota' : 'Guardar na rota'}
      </button>
      <small>Experiências e planejamento ficam no Caderno ao fim da viagem.</small>
    </div>
  </aside>
}
