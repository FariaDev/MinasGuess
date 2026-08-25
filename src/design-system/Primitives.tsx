import type { ButtonHTMLAttributes, ReactNode } from 'react'
import styles from './Primitives.module.css'

type FeedbackKind = 'correct' | 'wrong' | 'timeout' | 'note'

type TravelStampSummaryView = Readonly<{
  title: string
  city: string
  progress: string
  /** Passport seal letters — same rule as Collection (`passportSealLabel`). Defaults to MG. */
  sealLabel?: string
}>

export function ActionButton({ children, className = '', tone = 'gold', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'gold' | 'paper' | 'quiet' }) {
  return <button className={`${styles.actionButton} ${styles[`tone${tone}`]} ${className}`} {...props}>{children}</button>
}

export function AnswerOption({ index, children, state = 'idle', disabled = false, onClick, 'aria-keyshortcuts': ariaKeyShortcuts }: Readonly<{ index: number; children: ReactNode; state?: 'idle' | 'correct' | 'wrong'; disabled?: boolean; onClick?: () => void; 'aria-keyshortcuts'?: string }>) {
  const marker = state === 'correct' ? '✓' : state === 'wrong' ? '×' : String(index)
  const label = state === 'correct' ? 'Resposta correta' : state === 'wrong' ? 'Resposta marcada incorreta' : `Alternativa ${index}`
  const stateText = state === 'correct' ? 'Resposta correta' : state === 'wrong' ? 'Seu palpite' : `Alternativa ${index}`
  const stateClass = state === 'correct' ? styles.answercorrect : state === 'wrong' ? styles.answerwrong : ''
  return <button aria-keyshortcuts={ariaKeyShortcuts} className={`${styles.answerOption} ${stateClass}`} aria-label={`${label}: ${children}`} data-answer-state={state} data-testid={`answer-option-${index}`} disabled={disabled} onClick={onClick}>
    <span className={styles.answerCopy}><strong>{children}</strong><small>{stateText}</small></span>
    <span className={styles.answerMarker} aria-hidden="true">{marker}</span>
  </button>
}

export function ProgressTimer({ round, total, time, label, secondaryLabel, secondaryTime }: Readonly<{ round: number; total: number; time: string; label: string; secondaryLabel?: string; secondaryTime?: string }>) {
  const secondary = secondaryLabel && secondaryTime ? `, ${secondaryLabel}: ${secondaryTime}` : ''
  return <section className={styles.progressTimer} role="timer" aria-live="off" aria-atomic="true" aria-label={`${label}: rodada ${round} de ${total}, ${time}${secondary}`} data-testid="progress-timer" data-timer-label={label} data-round={round} data-total={total}>
    <div data-timer-part="round"><span>{label}</span><strong>{time}</strong></div>
    {secondaryLabel && secondaryTime ? <div className={styles.timerSecondary} data-timer-part="total"><span>{secondaryLabel}</span><strong>{secondaryTime}</strong></div> : null}
    <RouteStops current={round} total={total} />
  </section>
}

export function RouteStops({ current, total = 6 }: Readonly<{ current: number; total?: number }>) {
  return <ol className={styles.routeStops} aria-label={`Progresso: rodada ${current} de ${total}`} data-testid="route-stops">
    {Array.from({ length: total }, (_, index) => {
      const stop = index + 1
      const state = stop < current ? 'done' : stop === current ? 'current' : 'upcoming'
      const stateLabel = state === 'done' ? 'Concluída' : state === 'current' ? 'Atual' : 'Próxima'
      return <li className={styles[`route${state[0]!.toUpperCase()}${state.slice(1)}`]} aria-current={state === 'current' ? 'step' : undefined} aria-label={`Parada ${stop}: ${stateLabel}`} data-stop-state={state} data-testid={`route-stop-${stop}`} key={stop}>
        <span aria-hidden="true">{stop}</span>
        <span className={styles.routeState}>{stateLabel}</span>
      </li>
    })}
  </ol>
}

export function ClueFrame({ children, caption, controls, className = '' }: Readonly<{ children: ReactNode; caption: ReactNode; controls?: ReactNode; className?: string }>) {
  return <figure className={`${styles.clueFrame} ${className}`} data-testid="clue-frame">
    <div className={styles.clueMedia}>
      <div className={styles.clueVisual} data-testid="clue-visual">{children}</div>
      {controls ? <div className={styles.clueControls} role="group" aria-label="Navegação das pistas" data-testid="clue-controls">{controls}</div> : null}
    </div>
    <figcaption data-testid="clue-caption">{caption}</figcaption>
  </figure>
}

export function FeedbackPanel({ children, kind = 'correct' }: Readonly<{ children: ReactNode; kind?: FeedbackKind }>) {
  return <aside className={`${styles.feedbackPanel} ${styles[`feedback${kind}`]}`} role="status" aria-live="polite" aria-atomic="true" data-feedback-kind={kind} data-testid={`feedback-panel-${kind}`}>{children}</aside>
}

export function ResultStat({ label, value, note }: Readonly<{ label: string; value: string; note: string }>) {
  return <div className={styles.resultStat}><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
}

export function TravelStamp({ summary }: Readonly<{ summary: TravelStampSummaryView }>) {
  const stampKind = summary.title === 'Passaporte MG' ? 'Carimbo do passaporte' : 'Novo carimbo'
  const sealLabel = summary.sealLabel?.trim() || 'MG'
  return <section className={styles.travelStamp} aria-label={`${summary.title}: ${stampKind}. ${summary.city}. ${summary.progress}`} data-testid="travel-stamp"><span aria-hidden="true" data-seal-label={sealLabel}>{sealLabel}</span><div><p>{summary.title}</p><strong>{summary.city}</strong><small>{summary.progress}</small></div></section>
}
