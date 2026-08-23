import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import type { FetimonPlacement } from '../collectibles/catalog'
import type { FetimonDiscoveryFeedback } from '../collectibles/fetimon-feedback'
import styles from './FetimonFeedback.module.css'

const DISCOVERY_MS = 4_000
const REPEAT_MS = 1_600

export function FetimonFeedback({ feedback, placement, surface, onDone }: Readonly<{
  feedback: FetimonDiscoveryFeedback
  placement: FetimonPlacement
  surface: 'clue' | 'viewer'
  onDone: () => void
}>) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, feedback.discovery === 'new' ? DISCOVERY_MS : REPEAT_MS)
    return () => window.clearTimeout(timer)
  }, [feedback, onDone])

  const secretCopy = feedback.unlockedSecrets.length === 1
    ? `Segredo descoberto · ${feedback.unlockedSecrets[0]!.title}`
    : feedback.unlockedSecrets.length > 1
      ? `${feedback.unlockedSecrets.length} segredos descobertos`
      : null

  return <aside
    aria-atomic="true"
    aria-live="polite"
    className={styles.feedback}
    data-discovery={feedback.discovery}
    data-surface={surface}
    data-testid={feedback.discovery === 'new' ? 'fetimon-discovery-receipt' : 'fetimon-repeat-feedback'}
    role="status"
    style={{
      '--feedback-top': `${placement.topPercent}%`,
      '--feedback-left': `${placement.leftPercent}%`,
      '--feedback-compact-top': `${placement.compactTopPercent}%`,
      '--feedback-compact-left': `${placement.compactLeftPercent}%`,
    } as CSSProperties}
  >
    {feedback.discovery === 'new' ? <>
      <span>Novo na coleção</span>
      <strong>{feedback.fetimonName}</strong>
      <p>Coleção FETIN · {feedback.foundCount}/{feedback.totalCount}</p>
      {secretCopy ? <small>{secretCopy}</small> : null}
    </> : <p><strong>{feedback.fetimonName}</strong> já estava na coleção.</p>}
  </aside>
}
