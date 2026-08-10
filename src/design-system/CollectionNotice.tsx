import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { CollectionNoticeMessage } from './collection-notice-message'
import styles from './CollectionNotice.module.css'

const DISPLAY_MS = 3_200
const EXIT_MS = 220
/** Absolute kill switch if exit animation/timer races leave the toast stuck. */
const FAILSAFE_MS = DISPLAY_MS + EXIT_MS + 1_500

export function CollectionNotice({ notice, onDone }: Readonly<{
  notice: CollectionNoticeMessage
  onDone: () => void
}>) {
  const [exiting, setExiting] = useState(false)
  const doneRef = useRef(false)
  const exitingRef = useRef(false)
  const onDoneRef = useRef(onDone)
  const [dialogHost, setDialogHost] = useState<HTMLElement | null>(() => activeDialog())

  useEffect(() => {
    onDoneRef.current = onDone
  }, [onDone])

  // A modal <dialog> makes the rest of the document inert. Keep the toast in
  // the active dialog while it is open, then move it back to the app layer.
  // This preserves immediate feedback without showing a close button that the
  // browser will refuse to hit-test.
  useEffect(() => {
    const syncHost = () => setDialogHost((current) => {
      const next = activeDialog()
      return current === next ? current : next
    })
    syncHost()
    const observer = new MutationObserver(syncHost)
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ['open'],
      childList: true,
      subtree: true,
    })
    return () => observer.disconnect()
  }, [])

  const finish = useCallback(() => {
    if (doneRef.current) return
    doneRef.current = true
    onDoneRef.current()
  }, [])

  const beginExit = useCallback(() => {
    if (exitingRef.current) {
      // Second close while fading: force dismiss even if a timer raced away.
      finish()
      return
    }
    exitingRef.current = true
    setExiting(true)
  }, [finish])

  // Parent remounts this component with a fresh key per notice.id.
  useEffect(() => {
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const displayMs = reduceMotion ? Math.min(DISPLAY_MS, 1_600) : DISPLAY_MS
    const exitMs = reduceMotion ? 0 : EXIT_MS

    const exitTimer = window.setTimeout(() => {
      exitingRef.current = true
      setExiting(true)
    }, displayMs)
    const doneTimer = window.setTimeout(finish, displayMs + exitMs)
    const failsafeTimer = window.setTimeout(finish, FAILSAFE_MS)

    return () => {
      window.clearTimeout(exitTimer)
      window.clearTimeout(doneTimer)
      window.clearTimeout(failsafeTimer)
    }
  }, [finish])

  useEffect(() => {
    if (!exiting || doneRef.current) return
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const timerId = window.setTimeout(finish, reduceMotion ? 0 : EXIT_MS)
    return () => window.clearTimeout(timerId)
  }, [exiting, finish])

  const noticeElement = <aside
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
      onClick={beginExit}
      type="button"
    >×</button>
  </aside>

  return dialogHost ? createPortal(noticeElement, dialogHost) : noticeElement
}

function activeDialog(): HTMLElement | null {
  if (typeof document === 'undefined') return null
  const dialogs = document.querySelectorAll<HTMLElement>('dialog[open]')
  return dialogs.item(dialogs.length - 1)
}
