import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { fetimonById, type FetimonId, type FetimonPlacement } from '../collectibles/catalog'
import styles from './FetimonSpot.module.css'

export function FetimonSpot({ placement, onDiscover, onExitComplete, onAfterKeyboardDiscover }: Readonly<{
  placement: FetimonPlacement
  onDiscover: (id: FetimonId) => void
  onExitComplete: () => void
  onAfterKeyboardDiscover?: () => void
}>) {
  const fetimon = fetimonById(placement.fetimonId)
  const [exiting, setExiting] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current)
  }, [])

  const discover = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    if (exiting) return
    const keyboardActivation = event.detail === 0
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    setExiting(true)
    onDiscover(fetimon.id)
    timerRef.current = window.setTimeout(() => {
      onExitComplete()
      if (keyboardActivation) window.requestAnimationFrame(() => onAfterKeyboardDiscover?.())
    }, reduceMotion ? 0 : 160)
  }

  const stopPointerGesture = (event: PointerEvent<HTMLButtonElement>) => {
    event.stopPropagation()
  }

  return <button
    aria-label={`Fetimon escondido: ${fetimon.name}`}
    className={styles.spot}
    data-exiting={exiting ? 'true' : undefined}
    data-fetimon-id={fetimon.id}
    data-testid={`fetimon-spot-${fetimon.id}`}
    onClick={discover}
    onDoubleClick={(event) => event.stopPropagation()}
    onPointerDown={stopPointerGesture}
    style={{
      '--fetimon-top': `${placement.topPercent}%`,
      '--fetimon-left': `${placement.leftPercent}%`,
      '--fetimon-compact-top': `${placement.compactTopPercent}%`,
      '--fetimon-compact-left': `${placement.compactLeftPercent}%`,
      width: `${placement.widthPercent}%`,
    } as CSSProperties}
    type="button"
  >
    <img
      alt=""
      aria-hidden="true"
      draggable="false"
      src={fetimon.assetSrc}
      style={{ width: `${placement.artScalePercent}%` }}
    />
  </button>
}
