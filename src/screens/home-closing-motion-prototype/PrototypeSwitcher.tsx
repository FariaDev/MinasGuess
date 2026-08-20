import { useCallback, useEffect } from 'react'
import type { HomeClosingVariant } from './HomeClosingMotionPrototype'
import styles from './PrototypeSwitcher.module.css'

type Variant = Readonly<{ key: HomeClosingVariant; label: string }>

export function PrototypeSwitcher({ current, onChange, variants }: Readonly<{
  current: HomeClosingVariant
  onChange: (variant: HomeClosingVariant) => void
  variants: ReadonlyArray<Variant>
}>) {
  const cycle = useCallback((direction: -1 | 1) => {
    const currentIndex = variants.findIndex(({ key }) => key === current)
    const nextIndex = (currentIndex + direction + variants.length) % variants.length
    onChange(variants[nextIndex]!.key)
  }, [current, onChange, variants])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input, textarea, [contenteditable="true"]')) return
      event.preventDefault()
      cycle(event.key === 'ArrowLeft' ? -1 : 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [cycle])

  const active = variants.find(({ key }) => key === current) ?? variants[0]!

  return <aside className={styles.switcher} aria-label="Seletor do protótipo de movimento">
    <button aria-label="Ver variante anterior" onClick={() => cycle(-1)} type="button">←</button>
    <output aria-live="polite"><strong>{active.key}</strong><span>{active.label}</span></output>
    <button aria-label="Ver próxima variante" onClick={() => cycle(1)} type="button">→</button>
  </aside>
}
