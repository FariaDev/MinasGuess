/**
 * Carimbo — official result board (promoted from the carimbo prototype variant).
 *
 * Shared CarimboLayout keeps the DEV prototype (?screen=result&prototype=board&variant=carimbo)
 * pixel-identical: the same board renders with a testid prefix so both surfaces stay green.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type Ref } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import { Mascot } from '../brand/Mascot'
import { requireAttributionBundle, testAttributionBundle } from '../content/attribution-loader'
import { cityNotebookEntry } from '../content/city-notebook'
import type { AttributionBundle, ContentManifest } from '../content/schema'
import { ActionButton } from '../design-system/Primitives'
import { thematicRouteForCityPool } from '../game-core'
import { CityNotebook } from './CityNotebook'
import { ResponsiveImage } from './ResponsiveImage'
import { renderResultShareCardFile } from './result-share-card'
import { buildResultSharePayload, deliverResultShare } from './result-share'
import { buildOfficialModel, type DiscoveryTicket, type PrototypeModel, type ResultPrototypeVariant } from './result-prototype/result-prototype-model'
import type { ResultMatchAchievement, ResultMatchFetimon, ResultMatchSecret } from './Result'
import type { ResultState } from './types'
import type { RankingProjection } from '../persistence/ranking'
import type { CityTravelIntent, TravelIntentProgress } from '../persistence/travel-intent'
import type { TravelStampSummary } from '../persistence/travel-stamp'
import styles from './ResultCarimbo.module.css'

const BURST_COUNT: Readonly<Record<ResultPrototypeVariant, number>> = {
  folha: 24,
  carimbo: 14,
  rota: 0,
}

const SCORE_COUNTUP_DELAY_MS = 560
const SCORE_STEP_GAP_MS = 150
const SCORE_FIRST_CHANGE_MS = SCORE_COUNTUP_DELAY_MS + SCORE_STEP_GAP_MS
type ShareState = 'idle' | 'pending' | 'shared' | 'copied' | 'manual'

type CarimboLayoutProps = Readonly<{
  model: PrototypeModel
  /** id for the board heading (a11y anchor for focus after the journey). */
  titleId: string
  headingRef?: Ref<HTMLHeadingElement>
  /** testid prefix — "result" in production, "result-prototype" in the DEV prototype. */
  testPrefix: string
  previewMode: boolean
  currentAttemptId?: string | null
  travelIntent?: TravelIntentProgress
  onTravelIntentChange?: (cityId: string, intent: CityTravelIntent | null) => void
  shareLabel: string
  onReplay: () => void
  onCollection: () => void
  onHome: () => void
  onOpenCity?: (cityId: string, trigger: HTMLButtonElement) => void
}>

export function CarimboLayout({
  model,
  titleId,
  headingRef,
  testPrefix,
  previewMode,
  currentAttemptId = null,
  travelIntent,
  onTravelIntentChange,
  shareLabel,
  onReplay,
  onCollection,
  onHome,
  onOpenCity,
}: CarimboLayoutProps) {
  const completed = model.result.status === 'completed'
  const score = model.result.score
  const { shown, stamped } = useCountUp(score, completed)
  const [shareState, setShareState] = useState<ShareState>('idle')
  const sharePayload = useMemo(() => buildResultSharePayload(
    model.result,
    new URL(import.meta.env.BASE_URL, window.location.origin).toString(),
  ), [model.result])

  useEffect(() => {
    if (shareState !== 'shared' && shareState !== 'copied') return
    const timerId = window.setTimeout(() => setShareState('idle'), 3_000)
    return () => window.clearTimeout(timerId)
  }, [shareState])

  const shareResult = async () => {
    setShareState('pending')
    const cardFile = await renderResultShareCardFile(model.result)
    const outcome = await deliverResultShare(sharePayload, {
      share: typeof navigator.share === 'function' ? (data) => navigator.share(data) : undefined,
      canShare: typeof navigator.canShare === 'function' ? (data) => navigator.canShare(data) : undefined,
      copy: typeof navigator.clipboard?.writeText === 'function'
        ? (text) => navigator.clipboard.writeText(text)
        : undefined,
    }, cardFile)
    setShareState(outcome === 'cancelled' ? 'idle' : outcome)
  }

  return <div className={`${styles.variant} ${styles.carimbo}`} data-tone={model.tone}>
    <article className={styles.stage} data-tone={model.tone} data-testid={`${testPrefix}-stage`}>
      <h1 id={titleId} ref={headingRef} tabIndex={headingRef ? -1 : undefined} className={styles.runTitle}>
        {model.performanceLabel}
      </h1>
      <div className={styles.sealStage}>
        <div className={styles.sealColumn} data-testid={`${testPrefix}-seal-column`}>
          {completed ? <Celebration variant="carimbo" embedded testPrefix={testPrefix} /> : null}
          <div
            className={styles.seal}
            data-testid={`${testPrefix}-seal`}
            role="img"
            aria-label={`Pontuação: ${score} pontos`}
          >
            <span>MINAS GERAIS</span>
            <strong
              key={shown}
              aria-hidden="true"
              data-testid={`${testPrefix}-score`}
              data-score={score}
            >{shown}</strong>
            <em>MG</em>
          </div>
        </div>
        <div className={styles.stageMascot} data-testid={`${testPrefix}-mascot`} data-pose={model.mascot}>
          <Mascot pose={model.mascot} loading="eager" />
        </div>
      </div>
      {stamped || !completed
        ? <p className={styles.srOnly} role="status">{`Pontuação: ${score} pontos`}</p>
        : null}
      <p className={styles.scoreNote}>
        {model.result.hits} de {model.result.cityOrder.length} cidades
        {' · '}
        {formatMatchDuration(model.result.elapsedMs / 1_000)}
        {model.result.speedBonus > 0 ? ` · +${model.result.speedBonus} de bônus` : ''}
      </p>
      <FindStrip tickets={model.discoveries} revealed={stamped || !completed} testPrefix={testPrefix} />
      <div className={styles.actionArea}>
      <div className={styles.actions} data-close="true" data-testid={`${testPrefix}-actions`}>
        <ActionButton className={styles.replay} onClick={onReplay}>Refazer rota</ActionButton>
        <div className={styles.closeLinks}>
          <button
            className={styles.share}
            data-testid={`${testPrefix}-share`}
            disabled={shareState === 'pending'}
            onClick={() => void shareResult()}
            type="button"
          >{shareState === 'pending' ? 'Compartilhando…' : shareLabel}</button>
          <button className={styles.collectionAction} onClick={onCollection} type="button">Ver coleção</button>
          <button className={styles.homeAction} onClick={onHome} type="button">Voltar ao começo</button>
        </div>
      </div>
      {shareState === 'idle' || shareState === 'pending' ? null : <p className={styles.shareStatus} role="status" aria-live="polite" data-testid={`${testPrefix}-share-status`}>
        {shareState === 'shared'
          ? 'Resultado compartilhado.'
          : shareState === 'copied'
            ? 'Resultado copiado.'
            : 'Não foi possível compartilhar automaticamente.'}
      </p>}
      {shareState === 'manual' ? <textarea
        aria-label="Texto do resultado para copiar manualmente"
        className={styles.shareManual}
        data-testid={`${testPrefix}-share-manual`}
        onFocus={(event) => event.currentTarget.select()}
        readOnly
        rows={6}
        value={sharePayload.clipboardText}
      /> : null}
      </div>
    </article>
    <div className={styles.boardGrid}>
      <section className={styles.routeBand} aria-labelledby={`${testPrefix}-route-title`}>
        <p id={`${testPrefix}-route-title`} className={styles.bandLabel}>Rota percorrida</p>
        <ol className={styles.houses} aria-label="Paradas da rota" data-testid={`${testPrefix}-route`}>
          {model.route.map((stop) => {
            const houseContent = <>
              {stop.media ? <ResponsiveImage alt="" media={stop.media} sizes="12rem" /> : <span className={styles.thumbFallback}>{stop.sealLabel}</span>}
              <strong>{stop.cityName}</strong>
            </>
            const canOpenNotebook = stop.outcome === true ? onOpenCity : undefined
            return <li key={stop.cityId} data-route-state={stop.state}>
              <span className={styles.houseIndex} aria-hidden="true">{String(stop.index + 1).padStart(2, '0')}</span>
              {canOpenNotebook ? <button
                aria-haspopup="dialog"
                aria-label={`Abrir caderno de ${stop.cityName}. Parada ${stop.index + 1}: ${stop.stateLabel}`}
                className={`${styles.house} ${styles.houseButton}`}
                data-testid={`${testPrefix}-route-notebook-${stop.cityId}`}
                onClick={(event) => canOpenNotebook(stop.cityId, event.currentTarget)}
                type="button"
              >{houseContent}</button> : <div
                aria-label={`Parada ${stop.index + 1}: ${stop.cityName}, ${stop.stateLabel}`}
                className={styles.house}
              >{houseContent}</div>}
            </li>
          })}
        </ol>
      </section>
      <RankingBoard currentAttemptId={currentAttemptId} model={model} previewMode={previewMode} testPrefix={testPrefix} />
    </div>
    {!previewMode && onTravelIntentChange ? <TravelPlans
      model={model}
      testPrefix={testPrefix}
      travelIntent={travelIntent}
      onTravelIntentChange={onTravelIntentChange}
    /> : null}
  </div>
}

/** Official board — same props surface as the legacy Result, renders the carimbo board. */
export function ResultCarimbo({
  content,
  state,
  ranking,
  travelStamp,
  travelIntent,
  matchFetimons = [],
  newlyUnlockedAchievements = [],
  newlyUnlockedSecrets = [],
  previewMode = false,
  currentAttemptId = null,
  attributionBundle: attributionBundleProp = testAttributionBundle,
  headingRef,
  onReplay,
  onCollection,
  onHome,
  onTravelIntentChange,
}: Readonly<{
  content: ContentManifest
  state: ResultState
  ranking: RankingProjection | null
  travelStamp: TravelStampSummary | null
  travelIntent?: TravelIntentProgress
  matchFetimons?: readonly ResultMatchFetimon[]
  newlyUnlockedAchievements?: readonly ResultMatchAchievement[]
  newlyUnlockedSecrets?: readonly ResultMatchSecret[]
  previewMode?: boolean
  currentAttemptId?: string | null
  attributionBundle?: AttributionBundle | null
  headingRef?: Ref<HTMLHeadingElement>
  onReplay: () => void
  onCollection: () => void
  onHome: () => void
  onTravelIntentChange?: (cityId: string, intent: CityTravelIntent | null) => void
}>) {
  const attributionBundle = requireAttributionBundle(attributionBundleProp)
  const model = useMemo(
    () => buildOfficialModel({
      content,
      result: state.result,
      travelStamp,
      ranking,
      matchFetimons,
      newlyUnlockedAchievements,
      newlyUnlockedSecrets,
    }),
    [content, state.result, travelStamp, ranking, matchFetimons, newlyUnlockedAchievements, newlyUnlockedSecrets],
  )
  const isChallenge = state.result.mode === 'challenge'
  const thematicRoute = thematicRouteForCityPool(state.result.cityPool)
  const modeLabel = thematicRoute?.label ?? (isChallenge ? 'Desafio' : 'Clássico')
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null)
  const notebookTriggerRef = useRef<HTMLButtonElement>(null)
  const selectedEntry = useMemo(
    () => selectedCityId ? cityNotebookEntry(content, attributionBundle, selectedCityId) : null,
    [attributionBundle, content, selectedCityId],
  )
  const selectedStop = useMemo(
    () => selectedCityId ? model.route.find((stop) => stop.cityId === selectedCityId) ?? null : null,
    [model.route, selectedCityId],
  )

  const openCityNotebook = (cityId: string, trigger: HTMLButtonElement) => {
    notebookTriggerRef.current = trigger
    setSelectedCityId(cityId)
  }

  const closeCityNotebook = () => {
    setSelectedCityId(null)
    window.requestAnimationFrame(() => notebookTriggerRef.current?.focus())
  }

  return <section
    className={styles.screen}
    aria-labelledby="result-title"
    data-testid="result-screen"
    data-result-status={state.result.status}
    data-result-mode={state.result.mode}
    data-result-tone={model.tone}
    data-result-perfect={model.perfect ? 'true' : 'false'}
    data-result-phase="board"
  >
    <nav className={styles.topbar} aria-label="Navegação do resultado">
      <button className={styles.brand} onClick={onHome} aria-label="Ir para Home do MinasGuess"><BrandNavbarMark /></button>
      <span>Rota · {modeLabel}</span>
    </nav>
    <CarimboLayout
      model={model}
      titleId="result-title"
      headingRef={headingRef}
      testPrefix="result"
      previewMode={previewMode}
      currentAttemptId={currentAttemptId}
      travelIntent={travelIntent}
      onTravelIntentChange={onTravelIntentChange}
      shareLabel="Compartilhar resultado"
      onReplay={onReplay}
      onCollection={onCollection}
      onHome={onHome}
      onOpenCity={openCityNotebook}
    />
    {selectedEntry ? <CityNotebook
      entry={selectedEntry}
      intent={selectedCityId ? travelIntent?.intents[selectedCityId] ?? null : null}
      onClose={closeCityNotebook}
      onIntentChange={onTravelIntentChange && selectedCityId
        ? (intent) => onTravelIntentChange(selectedCityId, intent)
        : undefined}
      stampUnlocked={selectedStop?.outcome === true}
    /> : null}
  </section>
}

function TravelPlans({ model, travelIntent, onTravelIntentChange, testPrefix }: Readonly<{
  model: PrototypeModel
  travelIntent?: TravelIntentProgress
  onTravelIntentChange: (cityId: string, intent: CityTravelIntent | null) => void
  testPrefix: string
}>) {
  return <section
    aria-labelledby={`${testPrefix}-travel-intent-title`}
    className={styles.travelPlans}
    data-testid={`${testPrefix}-travel-intent`}
  >
    <header className={styles.travelPlansHeader}>
      <p className={styles.bandLabel}>Planejamento da rota</p>
      <h2 id={`${testPrefix}-travel-intent-title`}>Qual parada entrou nos seus planos?</h2>
      <p>Marque as cidades que você quer conhecer depois. Você pode tirar uma delas dos planos quando quiser.</p>
    </header>
    <ul className={styles.travelPlansList}>
      {model.route.map((stop) => {
        const marked = travelIntent?.intents[stop.cityId] === 'want-to-visit'
        return <li key={stop.cityId} className={styles.travelPlanItem}>
          <span>
            <strong>{stop.cityName}</strong>
            <small>Parada {stop.index + 1} · {stop.stateLabel}</small>
          </span>
          <button
            aria-label={`${marked ? 'Tirar' : 'Marcar'} ${stop.cityName} ${marked ? 'dos' : 'nos'} planos`}
            aria-pressed={marked}
            className={styles.travelPlanButton}
            data-testid={`${testPrefix}-travel-intent-${stop.cityId}`}
            onClick={() => onTravelIntentChange(stop.cityId, marked ? null : 'want-to-visit')}
            type="button"
          >{marked ? 'Tirar dos planos' : 'Quero conhecer'}</button>
        </li>
      })}
    </ul>
  </section>
}

function FindStrip({
  tickets,
  revealed,
  testPrefix,
}: Readonly<{ tickets: readonly DiscoveryTicket[]; revealed: boolean; testPrefix: string }>) {
  if (tickets.length === 0) return null
  return <ul
    className={styles.findStrip}
    aria-label="Descobertas desta rota"
    data-revealed={revealed ? 'true' : 'false'}
    data-testid={`${testPrefix}-finds`}
  >
    {tickets.map((ticket, index) => (
      <li
        key={`${ticket.kind}-${ticket.title}`}
        data-kind={ticket.kind}
        style={{ '--deal': index } as CSSProperties}
      >
        {ticket.kind === 'fetimon' && ticket.assetSrc
          ? <figure className={styles.findFigure}>
            <img alt="" src={ticket.assetSrc} />
            <figcaption>
              <strong>{ticket.title}</strong>
              <small>{ticket.detail}</small>
            </figcaption>
          </figure>
          : <p className={styles.inkMark}>
            <b>{ticket.kind === 'secret' ? 'FALA' : 'OK'}</b>
            <strong>{ticket.title}</strong>
          </p>}
      </li>
    ))}
  </ul>
}

function RankingBoard({ currentAttemptId, model, previewMode, testPrefix }: Readonly<{
  currentAttemptId: string | null
  model: PrototypeModel
  previewMode: boolean
  testPrefix: string
}>) {
  const rows = model.ranking?.displayEntries ?? []
  return <section className={styles.rankBoard} aria-labelledby={`${testPrefix}-rank-title`} data-testid={`${testPrefix}-ranking`}>
    <header>
      <p className={styles.bandLabel}>Neste navegador · {model.modeLabel}</p>
      <h2 id={`${testPrefix}-rank-title`}>Ranking local</h2>
    </header>
    {rows.length > 0 ? <ol aria-label="Ranking local e tentativa atual">
      {rows.map((attempt, index) => {
        const isCurrent = attempt.id === currentAttemptId
        const storedIndex = model.ranking?.entries.findIndex((entry) => entry.id === attempt.id) ?? -1
        const position = storedIndex >= 0
          ? storedIndex + 1
          : isCurrent
            ? (model.ranking?.position ?? index + 1)
            : index + 1
        const isOutOfTopFive = position > 5
        return <li key={attempt.id} data-current={isCurrent ? 'true' : undefined}>
          <span className={styles.rankPos}>{position}º</span>
          <span className={styles.rankCopy}>
            <strong>{isCurrent ? 'Tentativa atual' : `Registro local ${position}`}</strong>
            <small>{attempt.hits}/{attempt.total} acertos · {formatSeconds(attempt.elapsed)}{isCurrent && isOutOfTopFive ? ' · fora do Top 5' : ''}</small>
          </span>
          <b>{attempt.score}<small>pts</small></b>
        </li>
      })}
    </ol> : <p role="status">{previewMode ? 'Prévia visual — nenhum dado é gravado nesta rota.' : 'Registrando tentativa local…'}</p>}
  </section>
}

function Celebration({ variant, embedded = false, testPrefix }: Readonly<{ variant: ResultPrototypeVariant; embedded?: boolean; testPrefix: string }>) {
  const count = BURST_COUNT[variant]
  if (count === 0) return null
  return <div
    className={styles.celebration}
    aria-hidden="true"
    data-testid={`${testPrefix}-celebration`}
    data-variant={variant}
    data-embedded={embedded ? 'true' : undefined}
  >
    {Array.from({ length: count }, (_, index) => <i
      key={index}
      className={styles[`tone${index % 4}`]}
      style={pieceStyle(variant, index)}
    />)}
  </div>
}

function pieceStyle(variant: ResultPrototypeVariant, index: number): CSSProperties {
  const count = BURST_COUNT[variant] || 1
  if (variant === 'carimbo') {
    return {
      '--burst-top': '50%',
      '--burst-left': '50%',
      '--burst-angle': `${index * (360 / count) - 90}deg`,
      '--burst-distance': `${8 + (index % 4) * 1.4}rem`,
      '--burst-delay': `${SCORE_FIRST_CHANGE_MS + (index % 5) * 24}ms`,
      '--burst-duration': `${700 + (index % 4) * 55}ms`,
    } as CSSProperties
  }
  return {
    '--burst-top': '26%',
    '--burst-left': '28%',
    '--burst-angle': `${index * (360 / count)}deg`,
    '--burst-distance': `${7 + (index % 5) * 1.8}rem`,
    '--burst-delay': `${(index % 6) * 22}ms`,
    '--burst-duration': `${1_200 + (index % 4) * 80}ms`,
  } as CSSProperties
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const SCORE_STEPS = [0, 0.18, 0.42, 0.78, 1] as const

function stepValues(target: number): readonly number[] {
  return [...new Set(SCORE_STEPS.map((ratio, index) => {
    if (index === 0) return 0
    if (index === SCORE_STEPS.length - 1) return target
    return Math.round(target * ratio / 10) * 10
  }))]
}

function animateSteps(target: number, setShown: (value: number) => void, onDone: () => void): () => void {
  if (typeof requestAnimationFrame !== 'function') {
    setShown(target)
    onDone()
    return () => undefined
  }
  const values = stepValues(target)
  // Hold the static seal briefly, then start the count-up and burst as one beat.
  const delay = SCORE_COUNTUP_DELAY_MS
  const gap = SCORE_STEP_GAP_MS
  const start = performance.now()
  let frame = 0
  let step = -1
  const tick = (now: number) => {
    const elapsed = now - start - delay
    if (elapsed < 0) {
      frame = requestAnimationFrame(tick)
      return
    }
    const next = Math.min(values.length - 1, Math.floor(elapsed / gap))
    if (next !== step) {
      step = next
      setShown(values[step]!)
    }
    if (step < values.length - 1) {
      frame = requestAnimationFrame(tick)
      return
    }
    onDone()
  }
  frame = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frame)
}

function useCountUp(target: number, animate: boolean): Readonly<{
  shown: number
  stamped: boolean
}> {
  const reduced = prefersReducedMotion()
  const [shown, setShown] = useState(animate && !reduced ? 0 : target)
  const [stamped, setStamped] = useState(!animate || reduced)
  useEffect(() => {
    if (!animate || prefersReducedMotion()) return
    return animateSteps(target, setShown, () => setStamped(true))
  }, [animate, target])
  return { shown, stamped }
}

function formatSeconds(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  return `${Math.floor(safeSeconds / 60).toString().padStart(2, '0')}:${(safeSeconds % 60).toString().padStart(2, '0')}`
}

function formatMatchDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(safeSeconds / 60)
  const rest = safeSeconds % 60
  if (minutes === 0) return `${rest} s`
  return `${minutes} min ${rest.toString().padStart(2, '0')} s`
}
