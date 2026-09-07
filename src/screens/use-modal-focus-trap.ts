import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Keeps keyboard focus inside a custom modal overlay and restores its trigger. */
export function useModalFocusTrap(
  containerRef: RefObject<HTMLElement | null>,
  open: boolean,
  onEscape: () => void,
  initialFocusRef?: RefObject<HTMLElement | null>,
): void {
  const onEscapeRef = useRef(onEscape)
  useEffect(() => {
    onEscapeRef.current = onEscape
  }, [onEscape])
  useEffect(() => {
    if (!open) return
    const container = containerRef.current
    if (!container) return
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const inerted: Array<{ element: HTMLElement; wasInert: boolean }> = []
    let branch: HTMLElement = container
    while (branch.parentElement) {
      const parent = branch.parentElement
      for (const sibling of Array.from(parent.children)) {
        if (sibling === branch || !(sibling instanceof HTMLElement)) continue
        inerted.push({ element: sibling, wasInert: sibling.inert })
        sibling.inert = true
      }
      branch = parent
    }
    const getFocusables = () => {
      return [...container.querySelectorAll<HTMLElement>(FOCUSABLE)]
    }
    const focusInitial = () => {
      const first = initialFocusRef?.current ?? getFocusables()[0]
      ;(first ?? container).focus()
    }
    focusInitial()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onEscapeRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const focusables = getFocusables()
      if (focusables.length === 0) {
        event.preventDefault()
        container.focus()
        return
      }
      const first = focusables[0]!
      const last = focusables[focusables.length - 1]!
      const initial = initialFocusRef?.current
      if (initial && document.activeElement === initial) {
        event.preventDefault()
        ;(event.shiftKey ? last : first).focus()
        return
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      for (const { element, wasInert } of inerted) element.inert = wasInert
      previous?.focus()
    }
  }, [containerRef, initialFocusRef, open])
}
