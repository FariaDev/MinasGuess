import { useState } from 'react'
import type { ContentCity } from '../../content/schema'
import type { TravelIntentState } from '../../persistence/travel-intent'
import { cityPlanningUrl, PLANNING_ACCESS_WARNING, PLANNING_LINK_LABEL } from '../../util/external-links'
import { PrototypeSwitcher, type PrototypeChoice } from '../prototype/PrototypeSwitcher'
import styles from './QuizTourismPrototype.module.css'

export type QuizTourismPrototypeVariant = 'passaporte' | 'roteiro' | 'postal'

export type QuizTourismPrototypeRoute = Readonly<{
  variant: QuizTourismPrototypeVariant
}>

const VARIANTS: readonly PrototypeChoice<QuizTourismPrototypeVariant>[] = [
  { id: 'passaporte', label: 'Passaporte de parada' },
  { id: 'roteiro', label: 'Linha de roteiro' },
  { id: 'postal', label: 'Cartão-postal' },
]

// Three throwaway tourism-reveal variants, switchable on the existing Quiz route.
export function QuizTourismPrototype({
  city,
  initialVariant,
}: Readonly<{
  city: ContentCity
  initialVariant: QuizTourismPrototypeVariant
}>) {
  const [variant, setVariant] = useState(initialVariant)
  const [intent, setIntent] = useState<TravelIntentState>(null)

  const chooseVariant = (next: QuizTourismPrototypeVariant) => {
    setVariant(next)
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState(window.history.state, '', `${url.search}${url.hash}`)
  }

  return <>
    {variant === 'passaporte' ? <PassaporteVariant city={city} intent={intent} onIntentChange={setIntent} /> : null}
    {variant === 'roteiro' ? <RoteiroVariant city={city} intent={intent} onIntentChange={setIntent} /> : null}
    {variant === 'postal' ? <PostalVariant city={city} intent={intent} onIntentChange={setIntent} /> : null}
    <PrototypeSwitcher
      choices={VARIANTS}
      current={variant}
      label="Alternar protótipos do bloco turístico"
      onChange={chooseVariant}
    />
  </>
}

function PassaporteVariant({ city, intent, onIntentChange }: VariantProps) {
  return <aside className={`${styles.prototype} ${styles.passaporte}`} data-testid="quiz-tourism-prototype" data-prototype-variant="passaporte" aria-labelledby="quiz-tourism-prototype-title">
    <header className={styles.passaporteHeader}>
      <div>
        <span className={styles.eyebrow}>Passaporte de parada</span>
        <h2 id="quiz-tourism-prototype-title">{city.reasonToVisit}</h2>
      </div>
      <span className={styles.passaporteStamp} aria-label={`Tempo ideal: ${idealStayLabel(city.idealStay)}`}>
        <small>Tempo ideal</small>{idealStayLabel(city.idealStay)}
      </span>
    </header>
    <div className={styles.passaporteProfiles} aria-label="Perfil da viagem">
      {city.travelProfiles.map((profile) => <span key={profile}>{profile}</span>)}
    </div>
    <ol className={styles.passaporteExperiences} aria-label={`Experiências em ${city.name}`}>
      {city.experiences.map((experience, index) => <li key={experience}><span>{String(index + 1).padStart(2, '0')}</span><p>{experience}</p></li>)}
    </ol>
    <footer className={styles.passaporteFooter}>
      <IntentChoices city={city} value={intent} onChange={onIntentChange} />
      <PlanningLink city={city} />
    </footer>
  </aside>
}

function RoteiroVariant({ city, intent, onIntentChange }: VariantProps) {
  return <aside className={`${styles.prototype} ${styles.roteiro}`} data-testid="quiz-tourism-prototype" data-prototype-variant="roteiro" aria-labelledby="quiz-tourism-prototype-title">
    <header className={styles.roteiroHeader}>
      <span className={styles.eyebrow}>Monte uma pequena rota</span>
      <h2 id="quiz-tourism-prototype-title">{city.reasonToVisit}</h2>
      <div className={styles.roteiroLegend}>
        <strong>{idealStayLabel(city.idealStay)}</strong>
        {city.travelProfiles.map((profile) => <span key={profile}>{profile}</span>)}
      </div>
    </header>
    <ol className={styles.roteiroStops} aria-label={`Roteiro sugerido em ${city.name}`}>
      {city.experiences.map((experience, index) => <li key={experience}>
        <span className={styles.stopMarker}>{index + 1}</span>
        <div><small>Parada {index + 1}</small><p>{experience}</p></div>
      </li>)}
    </ol>
    <div className={styles.roteiroFinish}>
      <span className={styles.finishMarker} aria-hidden="true">◆</span>
      <div><strong>Você seguiria por aqui?</strong><IntentChoices city={city} value={intent} onChange={onIntentChange} /></div>
    </div>
    <PlanningLink city={city} />
  </aside>
}

function PostalVariant({ city, intent, onIntentChange }: VariantProps) {
  return <aside className={`${styles.prototype} ${styles.postal}`} data-testid="quiz-tourism-prototype" data-prototype-variant="postal" aria-labelledby="quiz-tourism-prototype-title">
    <header className={styles.postalFace}>
      <span className={styles.eyebrow}>Um cartão-postal possível</span>
      <h2 id="quiz-tourism-prototype-title">{city.reasonToVisit}</h2>
      <div className={styles.postmark}>
        <span>{idealStayLabel(city.idealStay)}</span>
        <small>Sul de Minas</small>
      </div>
    </header>
    <div className={styles.postalBack}>
      <section>
        <h3>Escreva no verso</h3>
        <ul aria-label={`Experiências em ${city.name}`}>
          {city.experiences.map((experience) => <li key={experience}>{experience}</li>)}
        </ul>
      </section>
      <aside>
        <span className={styles.postalLabel}>Combina com</span>
        <div className={styles.postalProfiles}>{city.travelProfiles.map((profile) => <span key={profile}>{profile}</span>)}</div>
        <IntentChoices city={city} value={intent} onChange={onIntentChange} />
      </aside>
    </div>
    <footer className={styles.postalFooter}><PlanningLink city={city} /></footer>
  </aside>
}

type VariantProps = Readonly<{
  city: ContentCity
  intent: TravelIntentState
  onIntentChange: (intent: TravelIntentState) => void
}>

const INTENT_OPTIONS: readonly { value: TravelIntentState; label: string }[] = [
  { value: 'want-to-visit', label: 'Quero conhecer' },
  { value: 'visited', label: 'Já conheço' },
  { value: null, label: 'Agora não' },
]

function IntentChoices({ city, value, onChange }: Readonly<{
  city: ContentCity
  value: TravelIntentState
  onChange: (intent: TravelIntentState) => void
}>) {
  return <fieldset className={styles.intent} data-testid="tourism-prototype-intent">
    <legend>Esta cidade entrou nos seus planos?</legend>
    <div>{INTENT_OPTIONS.map((option) => <button
      aria-label={`${option.label}: ${city.name}`}
      aria-pressed={value === option.value}
      data-intent={option.value ?? 'none'}
      key={option.value ?? 'none'}
      onClick={() => onChange(option.value)}
      type="button"
    >{option.label}</button>)}</div>
  </fieldset>
}

function PlanningLink({ city }: Readonly<{ city: ContentCity }>) {
  return <div className={styles.planning}>
    <a href={cityPlanningUrl(city.id)} rel="noreferrer" target="_blank">{PLANNING_LINK_LABEL}<span aria-hidden="true">↗</span></a>
    <small>{PLANNING_ACCESS_WARNING}</small>
  </div>
}

function idealStayLabel(value: ContentCity['idealStay']): string {
  if (value === 'bate-volta') return 'Bate-volta'
  if (value === 'um-dia') return 'Um dia'
  return 'Fim de semana'
}
