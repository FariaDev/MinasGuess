import { useEffect } from 'react'
import styles from './PrototypeSwitcher.module.css'

export type PrototypeChoice<T extends string> = Readonly<{
  id: T
  label: string
}>

export function PrototypeSwitcher<T extends string>({
  choices,
  current,
  label,
  onChange,
}: Readonly<{
  choices: readonly PrototypeChoice<T>[]
  current: T
  label: string
  onChange: (choice: T) => void
}>) {
  const currentIndex = Math.max(0, choices.findIndex((choice) => choice.id === current))
  const cycle = (direction: -1 | 1) => {
    const nextIndex = (currentIndex + direction + choices.length) % choices.length
    const next = choices[nextIndex]
    if (next) onChange(next.id)
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      if (isEditableTarget(event.target)) return
      event.preventDefault()
      cycle(event.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const selected = choices[currentIndex]
  return <aside className={styles.switcher} data-testid="prototype-switcher" aria-label={label}>
    <button aria-label="Ver protótipo anterior" onClick={() => cycle(-1)} type="button">←</button>
    <span>
      <small>Protótipo {currentIndex + 1} de {choices.length}</small>
      <strong>{selected?.label ?? current}</strong>
    </span>
    <button aria-label="Ver próximo protótipo" onClick={() => cycle(1)} type="button">→</button>
  </aside>
}

function isEditableTarget(target: EventTarget | null): boolean {
  return target instanceof HTMLElement
    && (target.matches('input, textarea, select, [contenteditable="true"]') || target.isContentEditable)
}
