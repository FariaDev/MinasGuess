import { useState } from 'react'
import type { CityTravelIntent, TravelIntentState } from '../persistence/travel-intent'
import styles from './TravelIntentControls.module.css'

const OPTIONS = [
  ['want-to-visit', 'Quero conhecer'],
  ['visited', 'Já conheço'],
  [null, 'Agora não'],
] as const satisfies readonly (readonly [TravelIntentState, string])[]

export function TravelIntentControls({
  cityName,
  compact = false,
  onChange,
}: Readonly<{
  cityName: string
  value: TravelIntentState
  compact?: boolean
  onChange: (intent: CityTravelIntent | null) => void
}>) {
  const [selectedValue, setSelectedValue] = useState<TravelIntentState>()
  const selected = selectedValue !== undefined
  const confirmation = selectedValue === 'want-to-visit'
    ? 'Guardado na Minha rota.'
    : selectedValue === 'visited'
      ? 'Marcada como cidade que você já conhece.'
      : selectedValue === null
        ? 'Esta cidade não entrou nos seus planos.'
        : null

  const choose = (intent: TravelIntentState) => {
    setSelectedValue(intent)
    onChange(intent)
  }

  return <fieldset
    className={styles.controls}
    data-compact={compact ? 'true' : undefined}
    data-testid="travel-intent-controls"
  >
    <legend>Esta cidade entrou nos seus planos?</legend>
    <div className={styles.options}>
      {OPTIONS.map((option) => <button
        aria-label={`${option[1]}: ${cityName}`}
        aria-pressed={selected && selectedValue === option[0]}
        data-intent={option[0] ?? 'none'}
        key={option[0] ?? 'none'}
        onClick={() => choose(option[0])}
        type="button"
      >{option[1]}</button>)}
    </div>
    <p className={styles.confirmation} role="status">{confirmation}</p>
  </fieldset>
}
