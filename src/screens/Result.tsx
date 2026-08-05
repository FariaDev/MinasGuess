import { useCallback, useEffect, useMemo, useState } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import { Mascot } from '../brand/Mascot'
import { fetimonById, isFetimonId } from '../collectibles/catalog'
import type { ContentManifest } from '../content/schema'
import { ActionButton, FeedbackPanel, ResultStat, TravelStamp } from '../design-system/Primitives'
import type { RankingProjection } from '../persistence/ranking'
import type { TravelStampSummary } from '../persistence/travel-stamp'
import styles from './Result.module.css'
import { cityLearnMoreUrl } from '../util/external-links'
import { passportSealLabel } from './passport-seal'
import { selectResultMascot } from './result-mascot'
import { buildResultRevealSteps } from './result-reveal'
import { ResultReveal } from './ResultReveal'
import { buildResultSharePayload, deliverResultShare } from './result-share'
import { selectResultTitle } from './result-title'
import { isVictoryResult } from './result-victory'
import type { ResultState } from './types'

type ResultPhase = 'waiting' | 'reveal' | 'board'

// [left%, delay s, duration s] — denser burst, slower fall for a fuller victory beat.
const CONFETTI_PARTICLES = [
  [3, 0, 3.1], [6, 0.22, 3.55], [9, 0.08, 3.25], [12, 0.48, 3.8],
  [15, 0.14, 3.4], [18, 0.36, 3.7], [21, 0.04, 3.15], [24, 0.58, 3.95],
  [27, 0.18, 3.35], [30, 0.42, 3.65], [33, 0.1, 3.2], [36, 0.52, 3.85],
  [39, 0.26, 3.45], [42, 0.06, 3.3], [45, 0.64, 4.05], [48, 0.2, 3.5],
  [51, 0.38, 3.75], [54, 0.12, 3.28], [57, 0.46, 3.9], [60, 0.02, 3.18],
  [63, 0.54, 3.82], [66, 0.28, 3.48], [69, 0.16, 3.38], [72, 0.6, 4],
  [75, 0.24, 3.42], [78, 0.4, 3.72], [81, 0.08, 3.22], [84, 0.5, 3.88],
  [87, 0.32, 3.58], [90, 0.14, 3.32], [93, 0.56, 3.98], [96, 0.3, 3.52],
  [5, 0.72, 3.6], [17, 0.68, 3.78], [34, 0.76, 4.1], [49, 0.7, 3.68],
  [66, 0.78, 3.92], [82, 0.66, 3.54], [98, 0.74, 3.86],
] as const

export type ResultMatchFetimon = Readonly<{
  id: string
  name: string
  isNew: boolean
  freeHint: boolean
}>

export type ResultMatchAchievement = Readonly<{
  id: string
  title: string
}>

export type ResultMatchSecret = Readonly<{
  id: string
  title: string
}>

export function Result({
  content,
  state,
  currentAttemptId,
  ranking,
  travelStamp,
  matchFetimons = [],
  newlyUnlockedAchievements = [],
  newlyUnlockedSecrets = [],
  achievementsPending = false,
  secretsPending = false,
  previewMode = false,
  onReplay,
  onCollection,
  onHome,
}: Readonly<{
  content: ContentManifest
  state: ResultState
  currentAttemptId: string | null
  ranking: RankingProjection | null
  travelStamp: TravelStampSummary | null
  matchFetimons?: readonly ResultMatchFetimon[]
  newlyUnlockedAchievements?: readonly ResultMatchAchievement[]
  newlyUnlockedSecrets?: readonly ResultMatchSecret[]
  achievementsPending?: boolean
  secretsPending?: boolean
  previewMode?: boolean
  onReplay: () => void
  onCollection: () => void
  onHome: () => void
}>) {
  const result = state.result
  const isChallenge = result.mode === 'challenge'
  const isTimeout = result.status === 'timeout'
  const isVictory = isVictoryResult(result)
  const performanceTitle = selectResultTitle(result)
  const resultMascot = selectResultMascot(result)
  const isPerfect = performanceTitle.perfect
  const modeLabel = isChallenge ? 'Desafio' : 'Clássico'
  const currentCity = content.cities.find((city) => city.id === result.cityOrder[0]) ?? content.cities[0]!
  const currentCityName = currentCity.name
  /** Same initials as Collection passport seals; MG when there is no city carimbo / preview. */
  const stampSealLabel = travelStamp
    ? (travelStamp.newCityIds[0]
      ? passportSealLabel(travelStamp.newCityIds[0], travelStamp.city)
      : 'MG')
    : previewMode
      ? 'MG'
      : passportSealLabel(currentCity.id, currentCityName)
  const stampSummary = travelStamp
    ? {
      title: travelStamp.title,
      city: travelStamp.city,
      progress: travelStamp.progress,
      sealLabel: stampSealLabel,
    }
    : {
      title: 'Passaporte MG',
      city: previewMode ? 'Minas Gerais' : currentCityName,
      progress: previewMode ? 'Prévia — progresso não é salvo nesta tela.' : 'Registrando progresso local…',
      sealLabel: stampSealLabel,
    }
  const displayEntries = ranking?.displayEntries ?? []
  const [selectedRound, setSelectedRound] = useState(0)
  const [historyExpanded, setHistoryExpanded] = useState(false)
  const [rankingExpanded, setRankingExpanded] = useState(false)
  const [shareState, setShareState] = useState<'idle' | 'pending' | 'shared' | 'copied' | 'manual'>('idle')
  /** Once true, the player left the reveal (skip, last advance, or failsafe). */
  const [boardUnlocked, setBoardUnlocked] = useState(false)
  const [forceBoard, setForceBoard] = useState(false)
  const [revealIndex, setRevealIndex] = useState(0)
  const reduceMotion = useMemo(() => (
    typeof window !== 'undefined'
      && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  ), [])
  const finishReady = !achievementsPending && !secretsPending
  const selectedCityId = result.cityOrder[selectedRound] ?? result.cityOrder[0]!
  const selectedCity = content.cities.find((city) => city.id === selectedCityId)
  const selectedOutcome = result.history[selectedRound]
  const selectedState = selectedOutcome === true ? 'correct' : selectedOutcome === false ? 'wrong' : 'timeout'
  const selectedLabel = selectedOutcome === true ? 'Acerto' : selectedOutcome === false ? 'Erro' : 'Sem resposta'
  const sharePayload = buildResultSharePayload(
    result,
    new URL(import.meta.env.BASE_URL, window.location.origin).toString(),
  )
  const matchDiscoveries = summariseMatchDiscoveries({
    mode: result.mode,
    matchFetimons,
    newlyUnlockedAchievements,
    newlyUnlockedSecrets,
    achievementsPending,
    secretsPending,
  })
  const fetimonIcons = uniqueFetimonIcons(matchFetimons)
  const revealSteps = useMemo(() => {
    if (previewMode || !finishReady) return []
    return buildResultRevealSteps({
      result,
      travelStamp,
      matchFetimons,
      newlyUnlockedAchievements,
      newlyUnlockedSecrets,
      reduceMotion,
      resolveFetimonIcon: (id) => {
        if (!isFetimonId(id)) return null
        const fetimon = fetimonById(id)
        return { name: fetimon.name, assetSrc: fetimon.assetSrc }
      },
    })
  }, [
    finishReady,
    matchFetimons,
    newlyUnlockedAchievements,
    newlyUnlockedSecrets,
    previewMode,
    reduceMotion,
    result,
    travelStamp,
  ])
  // Derive phase — no setState in render/effect for the happy path.
  const phase: ResultPhase = previewMode || boardUnlocked || forceBoard
    ? 'board'
    : !finishReady
      ? 'waiting'
      : revealSteps.length === 0
        ? 'board'
        : 'reveal'
  const showReveal = phase === 'reveal'
  const showBoardChrome = phase === 'board'
  const tone = isTimeout ? 'timeout' as const : isVictory ? 'victory' as const : 'defeat' as const
  const safeRevealIndex = Math.min(revealIndex, Math.max(revealSteps.length - 1, 0))

  const openBoard = useCallback(() => {
    setBoardUnlocked(true)
  }, [])

  const advanceReveal = useCallback(() => {
    setRevealIndex((current) => {
      if (current >= revealSteps.length - 1) {
        setBoardUnlocked(true)
        return current
      }
      return current + 1
    })
  }, [revealSteps.length])

  // Land at the top of the board when leaving the reveal.
  useEffect(() => {
    if (!boardUnlocked && !forceBoard) return
    window.scrollTo?.(0, 0)
  }, [boardUnlocked, forceBoard])

  // Failsafe: never leave the player stuck waiting if finish stalls.
  useEffect(() => {
    if (previewMode || boardUnlocked || finishReady) return
    const timerId = window.setTimeout(() => setForceBoard(true), 450)
    return () => window.clearTimeout(timerId)
  }, [boardUnlocked, finishReady, previewMode])

  // Lock page scroll while the reveal owns the viewport (board is unmounted).
  useEffect(() => {
    if (!showReveal) return
    const previousOverflow = document.body.style.overflow
    const previousHtmlOverflow = document.documentElement.style.overflow
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    window.scrollTo?.(0, 0)
    return () => {
      document.body.style.overflow = previousOverflow
      document.documentElement.style.overflow = previousHtmlOverflow
    }
  }, [showReveal])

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

  useEffect(() => {
    if (shareState !== 'shared' && shareState !== 'copied') return
    const timerId = window.setTimeout(() => setShareState('idle'), 3_000)
    return () => window.clearTimeout(timerId)
  }, [shareState])

  // During reveal the board is not mounted — full-screen paper scrim only.
  if (showReveal) {
    return <section
      className={`${styles.screen} ${styles.revealHost} ${isTimeout ? styles.timeout : isVictory ? styles.victory : styles.defeat}`}
      aria-label="Celebração do resultado"
      data-testid="result-screen"
      data-result-status={result.status}
      data-result-mode={result.mode}
      data-result-tone={tone}
      data-result-perfect={isPerfect ? 'true' : 'false'}
      data-result-phase={phase}
    >
      <ResultReveal
        steps={revealSteps}
        stepIndex={safeRevealIndex}
        tone={tone}
        onAdvance={advanceReveal}
        onSkip={openBoard}
      />
    </section>
  }

  return <section
    className={`${styles.screen} ${isTimeout ? styles.timeout : isVictory ? styles.victory : styles.defeat}`}
    aria-labelledby="result-title"
    data-testid="result-screen"
    data-result-status={result.status}
    data-result-mode={result.mode}
    data-result-tone={tone}
    data-result-perfect={isPerfect ? 'true' : 'false'}
    data-result-phase={phase}
  >
    {isVictory && showBoardChrome ? <div className={styles.confetti} data-testid="result-confetti" aria-hidden="true">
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

    <header
      className={styles.recordHeader}
      data-testid="result-summary"
      aria-label={isTimeout
        ? 'Partida encerrada por tempo esgotado'
        : `${result.hits} de ${result.cityOrder.length} cidades reconhecidas`}
    >
      <div className={styles.recordHeading}>
        <p
          className={`${styles.performanceTitle}${isPerfect ? ` ${styles.performancePerfect}` : ''}`}
          data-testid="result-performance-title"
        >{performanceTitle.label}</p>
        <div className={styles.verdictRow}>
          <h1 id="result-title">{isTimeout ? 'Partida encerrada.' : isPerfect ? 'Rota perfeita.' : 'Partida concluída.'}</h1>
          <div
            className={styles.mascotResult}
            data-testid="result-mascot"
            data-pose={resultMascot}
          >
            <Mascot pose={resultMascot} loading="eager" />
          </div>
        </div>
        <p className={styles.intro} data-testid="result-intro">{isTimeout ? (isChallenge ? `O tempo total terminou antes de completar as ${result.cityOrder.length} cidades. A pontuação parcial foi salva sem bônus de velocidade.` : 'O tempo da rodada terminou. As respostas anteriores continuam no histórico.') : isPerfect ? `${result.hits} de ${result.cityOrder.length}. O Passaporte MG ganhou uma rota limpa neste navegador.` : isChallenge ? `Você terminou com ${formatSeconds((result.remainingMs ?? 0) / 1_000)} restantes; o bônus já está incluído na pontuação.` : `Você reconheceu ${result.hits} de ${result.cityOrder.length} cidades. O resultado foi salvo neste navegador.`}</p>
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
        {matchDiscoveries.visible ? <div
          className={styles.discoveryList}
          aria-label="Descobertas desta partida"
          data-testid="result-discoveries"
        >
          {matchDiscoveries.fetimon.visible ? <article className={styles.discoveryRow} data-testid="result-match-fetimons" data-has-finds={matchDiscoveries.fetimon.hasFinds ? 'true' : 'false'}>
            {fetimonIcons.length > 0
              ? <span className={styles.discoveryFetimonStack} aria-hidden="true">
                {fetimonIcons.map((icon) => <img
                  key={icon.id}
                  alt=""
                  className={styles.discoveryFetimonIcon}
                  src={icon.assetSrc}
                />)}
              </span>
              : <span className={styles.discoveryMark} aria-hidden="true">F</span>}
            <span className={styles.discoveryCopy}>
              <strong>{matchDiscoveries.fetimon.title}</strong>
              <small>{matchDiscoveries.fetimon.detail}</small>
            </span>
            <b>{matchDiscoveries.fetimon.value}<small>{matchDiscoveries.fetimon.valueUnit}</small></b>
          </article> : null}
          {matchDiscoveries.achievements.visible ? <article className={styles.discoveryRow} data-testid="result-match-achievements" data-has-finds={matchDiscoveries.achievements.hasFinds ? 'true' : 'false'}>
            <DiscoverySealStack
              count={matchDiscoveries.achievements.sealCount}
              kind="achievement"
              pending={!matchDiscoveries.achievements.hasFinds && achievementsPending}
            />
            <span className={styles.discoveryCopy}>
              <strong>{matchDiscoveries.achievements.title}</strong>
              <small>{matchDiscoveries.achievements.detail}</small>
            </span>
            <b>{matchDiscoveries.achievements.value}<small>{matchDiscoveries.achievements.valueUnit}</small></b>
          </article> : null}
          {matchDiscoveries.secrets.visible ? <article className={styles.discoveryRow} data-testid="result-match-secrets" data-has-finds={matchDiscoveries.secrets.hasFinds ? 'true' : 'false'}>
            <DiscoverySealStack
              count={matchDiscoveries.secrets.sealCount}
              kind="secret"
              pending={!matchDiscoveries.secrets.hasFinds && secretsPending}
            />
            <span className={styles.discoveryCopy}>
              <strong>{matchDiscoveries.secrets.title}</strong>
              <small>{matchDiscoveries.secrets.detail}</small>
            </span>
            <b>{matchDiscoveries.secrets.value}<small>{matchDiscoveries.secrets.valueUnit}</small></b>
          </article> : null}
        </div> : null}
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
            {selectedCity ? <a
              className={styles.learnMoreLink}
              data-testid="result-learn-more"
              href={cityLearnMoreUrl(selectedCity.name)}
              rel="noreferrer"
              target="_blank"
            >Saiba mais sobre {selectedCity.name}</a> : null}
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
          </ol> : <p className={styles.rankingSaving} role="status">{previewMode ? 'Prévia visual — ranking local não é gravado nesta tela.' : 'Registrando tentativa local…'}</p>}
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

type DiscoveryRowCopy = Readonly<{
  title: string
  detail: string
  value: string
  valueUnit: string
  hasFinds: boolean
  visible: boolean
  sealCount: number
}>

function DiscoverySealStack({
  count,
  kind,
  pending,
}: Readonly<{
  count: number
  kind: 'achievement' | 'secret'
  pending: boolean
}>) {
  // Collection seals: unlocked = OK; locked achievement = MG; locked secret = ??.
  const label = pending
    ? (kind === 'secret' ? '??' : 'MG')
    : 'OK'
  const seals = Math.max(1, Math.min(count, 3))
  return <span
    className={styles.discoverySealStack}
    data-kind={kind}
    data-pending={pending ? 'true' : 'false'}
    aria-hidden="true"
  >
    {Array.from({ length: seals }, (_, index) => <span
      className={styles.discoverySeal}
      key={`${kind}-${index}`}
    >{label}</span>)}
  </span>
}

function summariseMatchDiscoveries(input: Readonly<{
  mode: 'classic' | 'challenge'
  matchFetimons: readonly ResultMatchFetimon[]
  newlyUnlockedAchievements: readonly ResultMatchAchievement[]
  newlyUnlockedSecrets: readonly ResultMatchSecret[]
  achievementsPending: boolean
  secretsPending: boolean
}>): Readonly<{
  fetimon: DiscoveryRowCopy
  achievements: DiscoveryRowCopy
  secrets: DiscoveryRowCopy
  visible: boolean
}> {
  const fetimon = summariseFetimonDiscoveries(input.mode, input.matchFetimons)
  const achievements = summariseAchievementDiscoveries(
    input.newlyUnlockedAchievements,
    input.achievementsPending,
  )
  const secrets = summariseSecretDiscoveries(
    input.newlyUnlockedSecrets,
    input.secretsPending,
  )
  return {
    fetimon,
    achievements,
    secrets,
    visible: fetimon.visible || achievements.visible || secrets.visible,
  }
}

function uniqueFetimonIcons(finds: readonly ResultMatchFetimon[]): readonly {
  id: string
  assetSrc: string
}[] {
  const seen = new Set<string>()
  const icons: { id: string; assetSrc: string }[] = []
  for (const find of finds) {
    if (seen.has(find.id) || !isFetimonId(find.id)) continue
    seen.add(find.id)
    icons.push({ id: find.id, assetSrc: fetimonById(find.id).assetSrc })
  }
  return icons
}

function summariseFetimonDiscoveries(
  mode: 'classic' | 'challenge',
  finds: readonly ResultMatchFetimon[],
): DiscoveryRowCopy {
  // Zeros stay off the Result card — only real encounters surface.
  if (mode === 'challenge' || finds.length === 0) {
    return {
      title: 'FETIN',
      detail: '',
      value: '0',
      valueUnit: '',
      hasFinds: false,
      visible: false,
      sealCount: 0,
    }
  }

  const seen = new Set<string>()
  const labels: string[] = []
  for (const find of finds) {
    if (seen.has(find.id)) continue
    seen.add(find.id)
    labels.push(find.isNew ? `${find.name} (novo)` : find.name)
  }
  const freeHints = finds.filter((find) => find.freeHint).length
  const freeHintNote = freeHints === 0
    ? null
    : freeHints === 1
      ? '1 dica grátis'
      : `${freeHints} dicas grátis`
  const detail = freeHintNote ? `${labels.join(' · ')} · ${freeHintNote}` : labels.join(' · ')

  return {
    title: 'FETIN',
    detail,
    value: String(finds.length),
    valueUnit: finds.length === 1 ? 'encontro' : 'encontros',
    hasFinds: true,
    visible: true,
    sealCount: 0,
  }
}

function summariseAchievementDiscoveries(
  unlocked: readonly ResultMatchAchievement[],
  pending: boolean,
): DiscoveryRowCopy {
  if (unlocked.length > 0) {
    return {
      title: 'Conquistas',
      detail: unlocked.map((item) => item.title).join(' · '),
      value: String(unlocked.length),
      valueUnit: unlocked.length === 1 ? 'nova' : 'novas',
      hasFinds: true,
      visible: true,
      sealCount: unlocked.length,
    }
  }
  if (pending) {
    return {
      title: 'Conquistas',
      detail: 'Registrando progresso local…',
      value: '—',
      valueUnit: '',
      hasFinds: false,
      visible: true,
      sealCount: 1,
    }
  }
  return {
    title: 'Conquistas',
    detail: '',
    value: '0',
    valueUnit: '',
    hasFinds: false,
    visible: false,
    sealCount: 0,
  }
}

function summariseSecretDiscoveries(
  unlocked: readonly ResultMatchSecret[],
  pending: boolean,
): DiscoveryRowCopy {
  if (unlocked.length > 0) {
    return {
      title: 'Segredos',
      detail: unlocked.map((item) => item.title).join(' · '),
      value: String(unlocked.length),
      valueUnit: unlocked.length === 1 ? 'novo' : 'novos',
      hasFinds: true,
      visible: true,
      sealCount: unlocked.length,
    }
  }
  if (pending) {
    return {
      title: 'Segredos',
      detail: 'Registrando progresso local…',
      value: '—',
      valueUnit: '',
      hasFinds: false,
      visible: true,
      sealCount: 1,
    }
  }
  return {
    title: 'Segredos',
    detail: '',
    value: '0',
    valueUnit: '',
    hasFinds: false,
    visible: false,
    sealCount: 0,
  }
}
