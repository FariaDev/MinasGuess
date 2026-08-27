import type { CityTravelIntent, TravelIntentState } from '../persistence/travel-intent'
import styles from './TravelIntentControls.module.css'

const OPTIONS: readonly { value: TravelIntentState; label: string }[] = [
  { value: 'want-to-visit', label: 'Quero conhecer' },
  { value: 'visited', label: 'Já conheço' },
  { value: null, label: 'Agora não' },
]

export function TravelIntentControls({
  cityName,
  value,
  compact = false,
  onChange,
}: Readonly<{
  cityName: string
  value: TravelIntentState
  compact?: boolean
  onChange: (intent: CityTravelIntent | null) => void
}>) {
  return <fieldset
    className={styles.controls}
    data-compact={compact ? 'true' : undefined}
    data-testid="travel-intent-controls"
  >
    <legend>Esta cidade entrou nos seus planos?</legend>
    <div className={styles.options}>
      {OPTIONS.map((option) => <button
        aria-label={`${option.label}: ${cityName}`}
        aria-pressed={value === option.value}
        data-intent={option.value ?? 'none'}
        key={option.value ?? 'none'}
        onClick={() => onChange(option.value)}
        type="button"
      >{option.label}</button>)}
    </div>
  </fieldset>
}
