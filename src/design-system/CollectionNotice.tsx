import { useEffect, useRef, useState } from 'react'
import type { CollectionNoticeMessage } from './collection-notice-message'
import styles from './CollectionNotice.module.css'

const DISPLAY_MS = 2_800
const EXIT_MS = 200

export function CollectionNotice({ notice, onDone }: Readonly<{
  notice: CollectionNoticeMessage
  onDone: () => void
}>) {
  const [exiting, setExiting] = useState(false)
  const exitTimerRef = useRef<number | null>(null)
  const doneRef = useRef(false)

  useEffect(() => {
    if (exiting) return
    const timerId = window.setTimeout(() => setExiting(true), DISPLAY_MS)
    return () => window.clearTimeout(timerId)
  }, [exiting, notice.id])

  useEffect(() => {
    if (!exiting || doneRef.current) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    exitTimerRef.current = window.setTimeout(() => {
      if (doneRef.current) return
      doneRef.current = true
      onDone()
    }, reduceMotion ? 0 : EXIT_MS)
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
    role="status"
  >
    <div>
      <strong>{notice.title}</strong>
      <p>{notice.message}</p>
    </div>
    <button
      aria-label="Fechar aviso"
      data-testid="collection-notice-close"
      onClick={() => setExiting(true)}
      type="button"
    >×</button>
  </aside>
}
