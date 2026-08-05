import { useEffect, useId, useRef } from 'react'
import styles from './ResultReveal.module.css'
import type { ResultRevealStep } from './result-reveal'

export function ResultReveal({
  steps,
  stepIndex,
  tone,
  onAdvance,
  onSkip,
}: Readonly<{
  steps: readonly ResultRevealStep[]
  stepIndex: number
  tone: 'victory' | 'defeat' | 'timeout'
  onAdvance: () => void
  onSkip: () => void
}>) {
  const step = steps[stepIndex]
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const advanceRef = useRef<HTMLButtonElement>(null)
  const isLast = stepIndex >= steps.length - 1
  const total = steps.length

  useEffect(() => {
    advanceRef.current?.focus()
  }, [stepIndex])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onSkip()
        return
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
        )
        if (focusable.length === 0) return
        const first = focusable[0]!
        const last = focusable[focusable.length - 1]!
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault()
          first.focus()
        }
        return
      }
      if (event.key === 'Enter' || event.key === ' ') {
        const target = event.target as HTMLElement | null
        if (target?.closest('button, a, textarea, input, select')) return
        event.preventDefault()
        onAdvance()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onAdvance, onSkip])

  if (!step) return null

  return <div
    className={`${styles.overlay} ${styles[tone]}`}
    data-testid="result-reveal"
    data-reveal-step={step.id}
    data-reveal-index={stepIndex}
  >
    <div
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-label={step.title}
      aria-modal="true"
      className={styles.dialog}
      data-testid="result-reveal-dialog"
      role="dialog"
      tabIndex={-1}
    >
      <div className={styles.progress} data-testid="result-reveal-progress">
        <p className={styles.progressLabel}>{stepIndex + 1} · {total}</p>
        <ol className={styles.dots} aria-hidden="true">
          {steps.map((entry, index) => <li
            className={styles.dot}
            data-active={index === stepIndex ? 'true' : 'false'}
            key={entry.id}
          />)}
        </ol>
      </div>

      <article className={styles.card} key={step.id} data-visual={step.visual}>
        <p className={styles.eyebrow}>{step.eyebrow}</p>
        <h2 id={titleId} className={styles.title}>{step.title}</h2>

        {step.visual === 'score' && step.highlight ? <div className={styles.scoreHero} data-testid="result-reveal-score">
          <strong>{step.highlight}</strong>
          {step.highlightNote ? <small>{step.highlightNote}</small> : null}
        </div> : null}

        {step.visual === 'route' && step.routeMarks ? <ol className={styles.route} aria-label="Marcas da rota" data-testid="result-reveal-route">
          {step.routeMarks.map((mark, index) => <li key={index} data-mark={mark} aria-label={
            mark === 'correct' ? `Rodada ${index + 1}: acerto` : mark === 'wrong' ? `Rodada ${index + 1}: erro` : `Rodada ${index + 1}: sem resposta`
          }>
            <span aria-hidden="true">{mark === 'correct' ? '✓' : mark === 'wrong' ? '×' : '—'}</span>
          </li>)}
        </ol> : null}

        {step.visual === 'fetimon' && step.fetimonIcons && step.fetimonIcons.length > 0 ? <div className={styles.fetimonRow} aria-hidden="true">
          {step.fetimonIcons.map((icon) => <img
            key={icon.id}
            alt=""
            className={styles.fetimonIcon}
            src={icon.assetSrc}
          />)}
        </div> : null}

        {step.visual === 'seals' ? <div className={styles.sealRow} aria-hidden="true">
          {Array.from({ length: Math.max(1, Math.min(step.sealCount ?? 1, 3)) }, (_, index) => <span
            className={styles.seal}
            key={index}
          >OK</span>)}
        </div> : null}

        {step.visual === 'passport' ? <div className={styles.passportMark} aria-hidden="true" data-seal-label={step.sealLabel ?? 'MG'}>{step.sealLabel ?? 'MG'}</div> : null}

        <p className={styles.body}>{step.body}</p>
      </article>

      <div className={styles.actions}>
        <button
          ref={advanceRef}
          className={styles.advance}
          data-testid="result-reveal-advance"
          onClick={onAdvance}
          type="button"
        >
          {isLast ? 'Ver resumo completo' : 'Avançar'}
        </button>
        <button
          className={styles.skip}
          data-testid="result-reveal-skip"
          onClick={onSkip}
          type="button"
        >
          Pular
        </button>
      </div>
    </div>
  </div>
}
