import { useEffect, useRef, useState } from 'react'
import type { CollectionNoticeMessage } from './collection-notice-message'
import styles from './CollectionNotice.module.css'

const DISPLAY_MS = 5_000
const EXIT_MS = 240

export function CollectionNotice({ notice, onDone }: Readonly<{
  notice: CollectionNoticeMessage
  onDone: () => void
}>) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [exiting, setExiting] = useState(false)
  const displayTimerRef = useRef<number | null>(null)
  const exitTimerRef = useRef<number | null>(null)
  const displayStartedAtRef = useRef(0)
  const remainingDisplayMsRef = useRef(DISPLAY_MS)
  const paused = hovered || focused

  useEffect(() => {
    if (paused || exiting) return
    displayStartedAtRef.current = Date.now()
    displayTimerRef.current = window.setTimeout(() => {
      displayTimerRef.current = null
      remainingDisplayMsRef.current = 0
      setExiting(true)
    }, remainingDisplayMsRef.current)
    return () => {
      if (displayTimerRef.current !== null) {
        window.clearTimeout(displayTimerRef.current)
        displayTimerRef.current = null
        remainingDisplayMsRef.current = Math.max(
          0,
          remainingDisplayMsRef.current - (Date.now() - displayStartedAtRef.current),
        )
      }
    }
  }, [exiting, notice.id, paused])

  useEffect(() => {
    if (!exiting) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    exitTimerRef.current = window.setTimeout(onDone, reduceMotion ? 0 : EXIT_MS)
    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current)
    }
  }, [exiting, onDone])

  return <aside
    aria-atomic="true"
    aria-live="polite"
    className={styles.notice}
    data-exiting={exiting ? 'true' : undefined}
    data-testid="collection-notice"
    onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
    }}
    onFocus={() => setFocused(true)}
    onMouseEnter={() => setHovered(true)}
    onMouseLeave={() => setHovered(false)}
    role="status"
  >
    <div>
      <strong>{notice.title}</strong>
      <p>{notice.message}</p>
    </div>
    <button aria-label="Fechar aviso" onClick={() => setExiting(true)} type="button">×</button>
  </aside>
}
