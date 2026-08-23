import type { ChangeEvent } from 'react'
import styles from './PrototypeCompare.module.css'

export type PrototypeCompareOption = Readonly<{
  id: string
  label: string
  href: string
}>

export function PrototypeCompare({
  family,
  variants,
  currentId,
  states,
  currentState,
}: Readonly<{
  family: string
  variants: readonly PrototypeCompareOption[]
  currentId: string
  states?: readonly PrototypeCompareOption[]
  currentState?: string
}>) {
  const jumpState = (event: ChangeEvent<HTMLSelectElement>) => {
    const next = states?.find((state) => state.id === event.currentTarget.value)
    if (next) window.location.assign(next.href)
  }

  return <nav
    aria-label={`Comparar prévias de ${family}`}
    className={styles.strip}
    data-testid="prototype-compare"
  >
    <p>
      <span>Prévia</span>
      <strong>{family}</strong>
    </p>
    <ul className={styles.variants}>
      {variants.map((variant) => (
        <li key={variant.id}>
          <a
            aria-current={variant.id === currentId ? 'page' : undefined}
            href={variant.href}
          >{variant.label}</a>
        </li>
      ))}
    </ul>
    {states && currentState ? <label>
      <span>Estado</span>
      <select aria-label="Estado da prévia" onChange={jumpState} value={currentState}>
        {states.map((state) => <option key={state.id} value={state.id}>{state.label}</option>)}
      </select>
    </label> : null}
  </nav>
}
