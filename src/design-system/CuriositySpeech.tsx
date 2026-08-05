import type { ReactNode } from 'react'
import { Mascot } from '../brand/Mascot'
import {
  selectCuriosityMascot,
  type CuriositySpeechTone,
} from './curiosity-mascot'
import styles from './CuriositySpeech.module.css'

export function CuriositySpeech({
  children,
  tone = 'note',
  label = 'Curiosidade',
  className = '',
  /** Which side the mascot sits on. `end` = right (peek from right edge). */
  mascotSide = 'end',
}: Readonly<{
  children: ReactNode
  tone?: CuriositySpeechTone
  label?: string
  className?: string
  mascotSide?: 'start' | 'end'
}>) {
  const pose = selectCuriosityMascot(tone)
  const mascot = <Mascot className={styles.mascot} pose={pose} loading="lazy" />
  const bubble = (
    <div className={styles.bubble}>
      <strong className={styles.label}>{label}</strong>
      <p className={styles.body}>{children}</p>
    </div>
  )
  return (
    <div
      className={`${styles.root} ${mascotSide === 'end' ? styles.mascotEnd : styles.mascotStart} ${className}`.trim()}
      data-testid="curiosity-speech"
      data-tone={tone}
      data-mascot-side={mascotSide}
    >
      {mascotSide === 'end' ? <>{bubble}{mascot}</> : <>{mascot}{bubble}</>}
    </div>
  )
}
