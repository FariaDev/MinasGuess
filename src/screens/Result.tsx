import { useState } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import type { ContentManifest } from '../content/schema'
import { ActionButton, FeedbackPanel, ResultStat, TravelStamp } from '../design-system/Primitives'
import type { RankingProjection } from '../persistence/ranking'
import type { TravelStampSummary } from '../persistence/travel-stamp'
import styles from './Result.module.css'
import { buildResultSharePayload, deliverResultShare } from './result-share'
import type { ResultState } from './types'

const CONFETTI_PARTICLES = [
  [4, 0, 1.72], [9, 0.18, 1.94], [14, 0.04, 1.81], [19, 0.32, 2.08],
  [24, 0.12, 1.86], [29, 0.4, 2.16], [35, 0.22, 1.78], [41, 0.08, 2.02],
  [47, 0.36, 1.88], [53, 0.16, 2.2], [58, 0.02, 1.74], [63, 0.3, 2.06],
  [68, 0.14, 1.92], [73, 0.42, 2.14], [78, 0.24, 1.82], [83, 0.06, 2],
  [88, 0.34, 1.9], [93, 0.2, 2.18], [97, 0.1, 1.8],
] as const

export function Result({ content, state, currentAttemptId, ranking, travelStamp, onReplay, onCollection, onHome }: Readonly<{
  content: ContentManifest
  state: ResultState
  currentAttemptId: string | null
  ranking: RankingProjection | null
  travelStamp: TravelStampSummary | null
  onReplay: () => void
  onCollection: () => void
  onHome: () => void
}>) {
  const result = state.result
  const isChallenge = result.mode === 'challenge'
  const isTimeout = result.status === 'timeout'
  const isVictory = !isTimeout && result.hits >= Math.ceil(result.cityOrder.length / 2)
  const isDefeat = !isTimeout && !isVictory
  const modeLabel = isChallenge ? 'Desafio' : 'Clássico'
  const currentCityName = content.cities.find((city) => city.id === result.cityOrder[0])?.name ?? content.cities[0]!.name
  const stampSummary = travelStamp ?? { title: 'Passaporte MG', city: currentCityName, progress: 'Registrando progresso local…' }
  const displayEntries = ranking?.displayEntries ?? []
  const [selectedRound, setSelectedRound] = useState(0)
  const [historyExpanded, setHistoryExpanded] = useState(false)
  const [rankingExpanded, setRankingExpanded] = useState(false)
  const [shareState, setShareState] = useState<'idle' | 'pending' | 'shared' | 'copied' | 'manual'>('idle')
  const selectedCityId = result.cityOrder[selectedRound] ?? result.cityOrder[0]!
  const selectedCity = content.cities.find((city) => city.id === selectedCityId)
  const selectedOutcome = result.history[selectedRound]
  const selectedState = selectedOutcome === true ? 'correct' : selectedOutcome === false ? 'wrong' : 'timeout'
  const selectedLabel = selectedOutcome === true ? 'Acerto' : selectedOutcome === false ? 'Erro' : 'Sem resposta'
  const sharePayload = buildResultSharePayload(
    result,
    new URL(import.meta.env.BASE_URL, window.location.origin).toString(),
  )

  const shareResult = async () => {
    setShareState('pending')
    const outcome = await deliverResultShare(sharePayload, {
      share: typeof navigator.share === 'function' ? (data) => navigator.share(data) : undefined,
      canShare: typeof navigator.canShare === 'function' ? (data) => navigator.canShare(data) : undefined,
      copy: typeof navigator.clipboard?.writeText === 'function'
        ? (text) => navigator.clipboard.writeText(text)
        : undefined,
    })
    setShareState(outcome === 'cancelled' ? 'idle' : outcome)
  }

  return <section
    className={`${styles.screen} ${isTimeout ? styles.timeout : isVictory ? styles.victory : styles.defeat}`}
    aria-labelledby="result-title"
    data-testid="result-screen"
    data-result-status={result.status}
    data-result-mode={result.mode}
    data-result-tone={isTimeout ? 'timeout' : isVictory ? 'victory' : 'defeat'}
  >
    {isVictory ? <div className={styles.confetti} data-testid="result-confetti" aria-hidden="true">
      {CONFETTI_PARTICLES.map(([left, delay, duration], index) => <i
        key={`${left}-${delay}`}
        className={styles[`confettiTone${index % 4}`]}
        style={{
          left: `${left}%`,
          animationDelay: `${delay}s`,
          animationDuration: `${duration}s`,
        }}
      />)}
    </div> : null}
    <nav className={styles.topbar} aria-label="Navegação do resultado">
      <div className={styles.topbarIdentity}>
        <button className={styles.brand} onClick={onHome} aria-label="Ir para Home do MinasGuess"><BrandNavbarMark /></button>
      </div>
      <span>Resultado · {modeLabel}</span>
    </nav>

    <header className={styles.recordHeader} data-testid="result-summary">
      <div className={styles.recordHeading}>
        <p className={styles.kicker}>{modeLabel} · resultado final</p>
        <div className={styles.status} data-testid="result-status" aria-label={isTimeout ? 'Partida encerrada por tempo esgotado' : 'Partida concluída'}>
          <span className={styles.statusMark} aria-hidden="true">{isTimeout ? '◷' : isDefeat ? '×' : '✓'}</span>
          <span>{isTimeout ? 'Tempo esgotado' : `${result.hits}/${result.cityOrder.length} cidades reconhecidas`}</span>
        </div>
        <h1 id="result-title">{isTimeout ? 'Partida encerrada.' : 'Partida concluída.'}</h1>
        <p className={styles.intro}>{isTimeout ? (isChallenge ? 'O tempo total terminou antes da sexta resposta. A pontuação parcial foi salva sem bônus de velocidade.' : 'O tempo da rodada terminou. As respostas anteriores continuam no histórico.') : isChallenge ? `Você terminou com ${formatSeconds((result.remainingMs ?? 0) / 1_000)} restantes; o bônus já está incluído na pontuação.` : `Você reconheceu ${result.hits} de ${result.cityOrder.length} cidades. O resultado foi salvo neste navegador.`}</p>
      </div>
      <div className={styles.scoreBlock} data-testid="result-score" aria-label={`Pontuação final: ${result.score} pontos`}>
        <span>Pontuação final</span>
        <strong>{result.score}</strong>
        <small>{result.speedBonus > 0 ? `+${result.speedBonus} de bônus` : isTimeout ? 'sem bônus' : 'pontos'}</small>
      </div>
    </header>

    <div className={styles.actions} data-testid="result-actions">
      <ActionButton className={styles.replayButton} onClick={onReplay}>Jogar novamente</ActionButton>
      <button
        className={styles.shareButton}
        data-testid="result-share"
        disabled={shareState === 'pending'}
        onClick={() => void shareResult()}
      >
        {shareState === 'pending' ? 'Compartilhando…' : 'Compartilhar resultado'}
      </button>
      <button className={styles.textButton} onClick={onHome}>Voltar ao começo</button>
    </div>
    {shareState === 'shared' || shareState === 'copied' || shareState === 'manual' ? <div className={styles.shareFeedback}>
      <p
        aria-atomic="true"
        aria-live="polite"
        data-testid="result-share-status"
        role="status"
      >
        {shareState === 'shared'
          ? 'Resultado compartilhado.'
          : shareState === 'copied'
            ? 'Resultado copiado.'
            : shareState === 'manual'
              ? 'Não foi possível compartilhar ou copiar. Selecione o texto abaixo e copie manualmente.'
              : ''}
      </p>
      {shareState === 'manual' ? <textarea
        aria-label="Texto do resultado para copiar manualmente"
        className={styles.shareManual}
        data-testid="result-share-manual"
        onFocus={(event) => event.currentTarget.select()}
        readOnly
        rows={7}
        value={sharePayload.clipboardText}
      /> : null}
    </div> : null}

    <section className={styles.summaryBand} aria-labelledby="result-metrics-title">
      <div className={styles.metricSection}>
        <p id="result-metrics-title" className={styles.sectionLabel}>Resumo da partida</p>
        <div className={styles.metricGrid} aria-label="Resumo da tentativa atual" data-testid="result-metrics">
          <ResultStat label="Acertos" value={`${result.hits}/${result.cityOrder.length}`} note="cidades reconhecidas" />
          <ResultStat label="Tempo" value={formatSeconds(result.elapsedMs / 1_000)} note={isChallenge ? `restante ${formatSeconds((result.remainingMs ?? 0) / 1_000)}` : 'tempo de partida'} />
          {isChallenge ? <ResultStat label="Bônus" value={`+${result.speedBonus}`} note="por tempo restante" /> : null}
        </div>
      </div>

      <div className={styles.stampWrap} data-testid="result-travel-stamp">
        <TravelStamp summary={stampSummary} />
        <button className={styles.collectionButton} onClick={onCollection}>Ver coleção</button>
      </div>
    </section>

    <div className={styles.columns}>
      <section
        className={`${styles.card} ${styles.historyCard}`}
        aria-labelledby="history-title"
        data-mobile-expanded={historyExpanded}
        data-testid="result-history"
      >
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.sectionLabel}>Seu percurso</p>
            <h2 id="history-title">Cidades da partida</h2>
          </div>
          <span>{result.hits}/{result.cityOrder.length} acertos</span>
          <button
            aria-controls="result-history-content"
            aria-expanded={historyExpanded}
            aria-label={historyExpanded ? 'Recolher cidades da partida' : 'Abrir cidades da partida'}
            className={styles.panelToggle}
            data-testid="result-history-toggle"
            onClick={() => setHistoryExpanded((current) => !current)}
          >
            <span>{result.cityOrder.length} rodadas · {result.hits} acertos</span>
            <b aria-hidden="true">{historyExpanded ? '−' : '+'}</b>
          </button>
        </div>
        <div className={styles.panelContent} id="result-history-content">
          <ol className={styles.historySelector} aria-label="Histórico interativo das rodadas" data-testid="result-route">
          {result.cityOrder.map((cityId, index) => {
            const city = content.cities.find((candidate) => candidate.id === cityId)
            const outcome = result.history[index]
            const routeState = outcome === true ? 'correct' : outcome === false ? 'wrong' : 'timeout'
            const label = outcome === true ? 'Acerto' : outcome === false ? 'Erro' : 'Sem resposta'
            const icon = outcome === true ? '✓' : outcome === false ? '×' : '—'
            return <li key={cityId} data-history-state={routeState} data-route-state={routeState} data-testid={`result-route-stop-${index + 1}`}>
              <button aria-label={`Rodada ${index + 1}: ${city?.name ?? cityId}, ${label}`} aria-pressed={selectedRound === index} onClick={() => setSelectedRound(index)}>
                <span aria-hidden="true">{icon}</span>
                <strong>{String(index + 1).padStart(2, '0')}</strong>
              </button>
            </li>
          })}
          </ol>
          <article className={`${styles.historySpotlight} ${styles[`spotlight${capitalize(selectedState)}`]}`} aria-live="polite" data-testid="result-history-detail">
            <div><span>Rodada {selectedRound + 1}</span><strong>{selectedLabel}</strong></div>
            <h3>{selectedCity?.name ?? selectedCityId}</h3>
            <p>{selectedOutcome === true ? 'Você reconheceu esta cidade.' : selectedOutcome === false ? 'Esta cidade escapou por pouco.' : 'O tempo terminou antes da resposta.'}</p>
          </article>
        </div>
      </section>

      <aside
        className={`${styles.card} ${styles.rankingCard}`}
        aria-labelledby="ranking-title"
        data-mobile-expanded={rankingExpanded}
        data-testid="result-ranking"
      >
        <div className={styles.cardHeader}>
          <div>
            <p className={styles.sectionLabel}>Neste navegador</p>
            <h2 id="ranking-title">Ranking local</h2>
          </div>
          <span>Top 5 · {modeLabel}</span>
          <button
            aria-controls="result-ranking-content"
            aria-expanded={rankingExpanded}
            aria-label={rankingExpanded ? 'Recolher ranking local' : 'Abrir ranking local'}
            className={styles.panelToggle}
            data-testid="result-ranking-toggle"
            onClick={() => setRankingExpanded((current) => !current)}
          >
            <span>Top 5 · {modeLabel}</span>
            <b aria-hidden="true">{rankingExpanded ? '−' : '+'}</b>
          </button>
        </div>
        <div className={styles.panelContent} id="result-ranking-content">
          {ranking ? <ol className={styles.rankingList} aria-label="Ranking local e tentativa atual">
          {displayEntries.map((attempt) => {
            const isCurrent = attempt.id === currentAttemptId
            const isOutOfBand = isCurrent && !ranking.entries.slice(0, 5).some((entry) => entry.id === attempt.id)
            const position = ranking.entries.findIndex((entry) => entry.id === attempt.id) + 1
            return <li key={attempt.id} className={`${styles.rankEntry} ${isCurrent ? styles.rankCurrent : ''}`}>
              <span className={styles.rankPosition}>{isOutOfBand ? '—' : `${position}º`}</span>
              <span className={styles.rankCopy}><strong>{isCurrent ? 'Tentativa atual' : `Registro local ${position}`}</strong><small>{attempt.hits === null ? 'Sem registro' : `${attempt.hits}/${attempt.total} acertos`} · {formatSeconds(attempt.elapsed)}{isOutOfBand ? ' · fora do Top 5' : ''}</small></span>
              <b>{attempt.score ?? '—'}<small>pts</small></b>
            </li>
          })}
          </ol> : <p className={styles.rankingSaving} role="status">Registrando tentativa local…</p>}
          {travelStamp ? <div className={styles.nextStop}><FeedbackPanel kind="note"><strong>Progresso local</strong><p>{travelStamp.newCityIds.length > 0 ? `${travelStamp.newCityIds.length} cidade(s) adicionada(s) ao carimbo.` : 'Nenhuma cidade nova foi adicionada nesta partida.'}</p></FeedbackPanel></div> : null}
        </div>
      </aside>
    </div>
  </section>
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1)
}

function formatSeconds(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  return `${Math.floor(safeSeconds / 60).toString().padStart(2, '0')}:${(safeSeconds % 60).toString().padStart(2, '0')}`
}
