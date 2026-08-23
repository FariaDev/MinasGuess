/**
 * PROTOTYPE — three result-board directions on the existing Result route.
 * Switch with ?screen=result&prototype=board&variant=folha|carimbo|rota.
 */
import { useEffect, useMemo, useState, type ComponentProps, type CSSProperties } from 'react'
import type { ResultPrototypeRoute } from '../../app/App'
import { BrandNavbarMark } from '../../brand/Brand'
import { Mascot } from '../../brand/Mascot'
import { ActionButton } from '../../design-system/Primitives'
import { cityLearnMoreUrl } from '../../util/external-links'
import { PrototypeCompare } from '../dev-prototype/PrototypeCompare'
import { Result } from '../Result'
import { ResponsiveImage } from '../ResponsiveImage'
import { renderResultShareCardFile } from '../result-share-card'
import { buildResultSharePayload, deliverResultShare } from '../result-share'
import {
  RESULT_STATE_LABELS,
  RESULT_STATES,
  RESULT_VARIANT_LABELS,
  RESULT_VARIANTS,
  buildModel,
  cueAssetForTone,
  formatMatchDuration,
  formatSeconds,
  resultPrototypeHref,
  stateForPreview,
  type DiscoveryTicket,
  type PrototypeModel,
  type ResultPrototypeVariant,
  type RouteStop,
} from './result-prototype-model'
import styles from './ResultPrototype.module.css'

type PrototypeProps = ComponentProps<typeof Result> & Readonly<{
  prototype: ResultPrototypeRoute
}>

const BURST_COUNT: Readonly<Record<ResultPrototypeVariant, number>> = {
  folha: 24,
  carimbo: 14,
  rota: 0,
}

export function ResultPrototype({
  prototype,
  content,
  state,
  ranking,
  travelStamp,
  matchFetimons = [],
  newlyUnlockedAchievements = [],
  newlyUnlockedSecrets = [],
  onReplay,
  onCollection,
  onHome,
}: PrototypeProps) {
  const previewState = useMemo(() => stateForPreview(state, prototype.state), [prototype.state, state])
  const model = useMemo(
    () => buildModel({
      content,
      result: previewState.result,
      travelStamp,
      ranking,
      matchFetimons,
      newlyUnlockedAchievements,
      newlyUnlockedSecrets,
      previewState: prototype.state,
    }),
    [content, previewState.result, travelStamp, ranking, matchFetimons, newlyUnlockedAchievements, newlyUnlockedSecrets, prototype.state],
  )
  const [selectedRound, setSelectedRound] = useState(0)
  const [shareState, setShareState] = useState<'idle' | 'pending' | 'shared' | 'copied' | 'manual'>('idle')
  const sharePayload = useMemo(() => buildResultSharePayload(
    model.result,
    new URL(import.meta.env.BASE_URL, window.location.origin).toString(),
  ), [model.result])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      const target = event.target
      if (target instanceof HTMLElement
        && (target.matches('input, textarea, select, [contenteditable="true"]') || target.closest('[contenteditable="true"]'))) return
      event.preventDefault()
      const index = RESULT_VARIANTS.indexOf(prototype.variant)
      const next = RESULT_VARIANTS[(index + (event.key === 'ArrowRight' ? 1 : -1) + RESULT_VARIANTS.length) % RESULT_VARIANTS.length]!
      window.location.assign(resultPrototypeHref(next, prototype.state))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [prototype])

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

  const shared: SharedVariantProps = {
    model,
    selectedRound,
    setSelectedRound,
    shareState,
    manualShareText: sharePayload.clipboardText,
    shareResult,
    onReplay,
    onCollection,
    onHome,
  }

  return <section
    className={styles.prototype}
    aria-labelledby="result-prototype-title"
    data-prototype-state={prototype.state}
    data-prototype-variant={prototype.variant}
    data-result-tone={model.tone}
    data-testid="result-prototype"
  >
    {model.victory && prototype.variant === 'folha' ? <Celebration variant="folha" /> : null}
    <nav className={styles.topbar} aria-label="Navegação do protótipo de resultado">
      <button className={styles.brand} onClick={onHome} aria-label="Ir para Home do MinasGuess"><BrandNavbarMark /></button>
      <span>Resultado · {model.modeLabel}</span>
    </nav>
    <div className={styles.tools} data-testid="result-prototype-switcher">
      <PrototypeCompare
        family="Resultado"
        variants={RESULT_VARIANTS.map((id) => ({
          id,
          label: RESULT_VARIANT_LABELS[id],
          href: resultPrototypeHref(id, prototype.state),
        }))}
        currentId={prototype.variant}
        states={RESULT_STATES.map((id) => ({
          id,
          label: RESULT_STATE_LABELS[id],
          href: resultPrototypeHref(prototype.variant, id),
        }))}
        currentState={prototype.state}
      />
      <button
        className={styles.fanfare}
        type="button"
        onClick={() => playFanfare(model.tone)}
      >Tocar fanfarra</button>
    </div>
    {prototype.variant === 'folha' ? <FolhaVariant {...shared} /> : null}
    {prototype.variant === 'carimbo' ? <CarimboVariant {...shared} /> : null}
    {prototype.variant === 'rota' ? <RotaVariant {...shared} /> : null}
  </section>
}

type SharedVariantProps = Readonly<{
  model: PrototypeModel
  selectedRound: number
  setSelectedRound: (round: number) => void
  shareState: 'idle' | 'pending' | 'shared' | 'copied' | 'manual'
  manualShareText: string
  shareResult: () => Promise<void>
  onReplay: () => void
  onCollection: () => void
  onHome: () => void
}>

function FolhaVariant(props: SharedVariantProps) {
  const selected = props.model.route[props.selectedRound] ?? props.model.route[0]!
  return <div className={`${styles.variant} ${styles.folha}`}>
    <article className={styles.sheet}>
      <header className={styles.sheetHead}>
        <p className={styles.kicker}>{props.model.performanceLabel}</p>
        <div className={styles.scoreRow}>
          <h1 id="result-prototype-title" data-testid="result-prototype-score">{props.model.result.score}</h1>
          <div className={styles.mascot} data-testid="result-prototype-mascot" data-pose={props.model.mascot}>
            <Mascot pose={props.model.mascot} loading="eager" />
          </div>
        </div>
        <p className={styles.scoreNote}>{props.model.scoreNote}</p>
      </header>
      <Actions {...props} />
      <ol className={styles.chips} aria-label="Histórico interativo das rodadas" data-testid="result-prototype-route">
        {props.model.route.map((stop) => (
          <li key={stop.cityId} data-route-state={stop.state}>
            <button
              aria-label={`Rodada ${stop.index + 1}: ${stop.cityName}, ${stop.stateLabel}`}
              aria-pressed={props.selectedRound === stop.index}
              onClick={() => props.setSelectedRound(stop.index)}
              type="button"
            >
              <b>{String(stop.index + 1).padStart(2, '0')}</b>
              <span aria-hidden="true">{stop.outcome === true ? '✓' : stop.outcome === false ? '×' : '—'}</span>
            </button>
          </li>
        ))}
      </ol>
      <RouteDetail stop={selected} />
      <Tickets tickets={props.model.discoveries} />
      <StampRow model={props.model} onCollection={props.onCollection} />
      <RankingBlock model={props.model} />
    </article>
  </div>
}

function CarimboVariant(props: SharedVariantProps) {
  const celebrate = props.model.victory
  const score = props.model.result.score
  const { shown, stamped } = useCountUp(score, celebrate)
  return <div className={`${styles.variant} ${styles.carimbo}`}>
    <article className={styles.stage} data-tone={props.model.tone} data-testid="result-prototype-stage">
      <h1 id="result-prototype-title" className={styles.runTitle}>{props.model.performanceLabel}</h1>
      <div className={styles.sealStage}>
        <div className={styles.sealColumn} data-testid="result-prototype-seal-column">
          {celebrate ? <Celebration variant="carimbo" embedded /> : null}
          <div
            className={styles.seal}
            data-testid="result-prototype-seal"
            aria-label={`Pontuação: ${score} pontos`}
          >
            <span>MINAS GERAIS</span>
            <strong
              key={shown}
              aria-hidden="true"
              data-testid="result-prototype-score"
              data-score={score}
            >{shown}</strong>
            <em>MG</em>
          </div>
        </div>
        <div className={styles.stageMascot} data-testid="result-prototype-mascot" data-pose={props.model.mascot}>
          <Mascot pose={props.model.mascot} loading="eager" />
        </div>
      </div>
      {stamped || !celebrate
        ? <p className={styles.srOnly} role="status">{`Pontuação: ${score} pontos`}</p>
        : null}
      <p className={styles.scoreNote}>
        {props.model.result.hits} de {props.model.result.cityOrder.length} cidades
        {' · '}
        {formatMatchDuration(props.model.result.elapsedMs / 1_000)}
        {props.model.result.speedBonus > 0 ? ` · +${props.model.result.speedBonus} de bônus` : ''}
      </p>
      <FindStrip tickets={props.model.discoveries} revealed={stamped || !celebrate} />
    </article>
    <section className={styles.routeBand} aria-labelledby="carimbo-route-title">
      <p id="carimbo-route-title" className={styles.bandLabel}>Rota desta partida</p>
      <ol className={styles.houses} aria-label="Histórico das rodadas" data-testid="result-prototype-route">
        {props.model.route.map((stop) => (
          <li key={stop.cityId} data-route-state={stop.state} style={{ '--deal': stop.index } as CSSProperties}>
            <span className={styles.houseIndex} aria-hidden="true">{String(stop.index + 1).padStart(2, '0')}</span>
            <div
              className={styles.house}
              aria-label={`Rodada ${stop.index + 1}: ${stop.cityName}, ${stop.stateLabel}`}
            >
              {stop.media ? <ResponsiveImage alt="" media={stop.media} sizes="12rem" /> : <span className={styles.thumbFallback}>{stop.sealLabel}</span>}
              <b aria-hidden="true">{stop.outcome === true ? '✓' : stop.outcome === false ? '×' : '—'}</b>
              <strong>{stop.cityName}</strong>
            </div>
          </li>
        ))}
      </ol>
    </section>
    <Actions {...props} close />
    <RankingBoard model={props.model} />
  </div>
}

function RotaVariant(props: SharedVariantProps) {
  const selected = props.model.route[props.selectedRound] ?? props.model.route[0]!
  return <div className={`${styles.variant} ${styles.rota}`}>
    <header className={styles.rotaHead}>
      <p className={styles.kicker}>{props.model.performanceLabel}</p>
      <div className={styles.rotaBar}>
        <h1 id="result-prototype-title" className={styles.badge} data-testid="result-prototype-score">{props.model.result.score}</h1>
        <p className={styles.scoreNote}>{props.model.scoreNote}</p>
        <div className={styles.mascot} data-testid="result-prototype-mascot" data-pose={props.model.mascot}>
          <Mascot pose={props.model.mascot} loading="eager" />
        </div>
      </div>
    </header>
    <div className={styles.railWrap} data-tone={props.model.tone}>
      <ol className={styles.rail} aria-label="Histórico interativo das rodadas" data-testid="result-prototype-route">
        {props.model.route.map((stop) => (
          <li
            key={stop.cityId}
            data-route-state={stop.state}
            data-selected={props.selectedRound === stop.index ? 'true' : 'false'}
            style={{ '--deal': stop.index } as CSSProperties}
          >
            <button
              aria-label={`Rodada ${stop.index + 1}: ${stop.cityName}, ${stop.stateLabel}`}
              aria-pressed={props.selectedRound === stop.index}
              onClick={() => props.setSelectedRound(stop.index)}
              type="button"
            >
              {stop.media ? <ResponsiveImage alt="" media={stop.media} sizes="(max-width: 42rem) 70vw, 18rem" /> : null}
              <span className={styles.railSeal} aria-hidden="true">{stop.outcome === true ? '✓' : stop.outcome === false ? '×' : '—'}</span>
              <StopMarks marks={stop.marks} />
              <strong>{stop.cityName}</strong>
            </button>
          </li>
        ))}
      </ol>
    </div>
    <Caption stop={selected} />
    <Actions {...props} close />
    <RankingBlock model={props.model} />
  </div>
}

function Actions({
  shareState,
  manualShareText,
  shareResult,
  onReplay,
  onHome,
  onCollection,
  close = false,
}: SharedVariantProps & Readonly<{ close?: boolean }>) {
  return <div className={styles.actionArea}>
    <div className={styles.actions} data-close={close ? 'true' : undefined} data-testid="result-prototype-actions">
      <ActionButton className={styles.replay} onClick={onReplay}>Jogar novamente</ActionButton>
      {close ? <div className={styles.closeLinks}>
        <button
          className={styles.share}
          data-testid="result-prototype-share"
          disabled={shareState === 'pending'}
          onClick={() => void shareResult()}
          type="button"
        >{shareState === 'pending' ? 'Compartilhando…' : 'Compartilhar'}</button>
        <button className={styles.homeAction} onClick={onHome} type="button">Voltar ao começo</button>
        <button className={styles.homeAction} onClick={onCollection} type="button">Ver coleção</button>
      </div> : <>
        <button
          className={styles.share}
          data-testid="result-prototype-share"
          disabled={shareState === 'pending'}
          onClick={() => void shareResult()}
          type="button"
        >{shareState === 'pending' ? 'Compartilhando…' : 'Compartilhar'}</button>
        <button className={styles.homeAction} onClick={onHome} type="button">Voltar ao começo</button>
      </>}
    </div>
    {shareState === 'idle' || shareState === 'pending' ? null : <p className={styles.shareStatus} role="status" aria-live="polite">
      {shareState === 'shared'
        ? 'Resultado compartilhado.'
        : shareState === 'copied'
          ? 'Resultado copiado.'
          : 'Não foi possível compartilhar automaticamente.'}
    </p>}
    {shareState === 'manual' ? <textarea
      aria-label="Texto do resultado para copiar manualmente"
      className={styles.shareManual}
      onFocus={(event) => event.currentTarget.select()}
      readOnly
      rows={6}
      value={manualShareText}
    /> : null}
  </div>
}

function RouteDetail({ stop }: Readonly<{ stop: RouteStop }>) {
  return <article className={styles.detail} data-route-state={stop.state} aria-live="polite">
    <p>Rodada {stop.index + 1} · {stop.stateLabel}</p>
    <h2>{stop.cityName}</h2>
    <a href={cityLearnMoreUrl(stop.cityName)} rel="noreferrer" target="_blank">Saiba mais</a>
  </article>
}

function Caption({ stop }: Readonly<{ stop: RouteStop }>) {
  return <div className={styles.caption} data-route-state={stop.state} aria-live="polite">
    <div>
      <p>Rodada {stop.index + 1} · {stop.stateLabel}</p>
      <h2>{stop.cityName}</h2>
    </div>
    <a href={cityLearnMoreUrl(stop.cityName)} rel="noreferrer" target="_blank">Saiba mais</a>
  </div>
}

function FindStrip({
  tickets,
  revealed,
}: Readonly<{ tickets: readonly DiscoveryTicket[]; revealed: boolean }>) {
  if (tickets.length === 0) return null
  return <ul
    className={styles.findStrip}
    aria-label="Descobertas desta partida"
    data-revealed={revealed ? 'true' : 'false'}
    data-testid="result-prototype-finds"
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

function StopMarks({ marks }: Readonly<{ marks: readonly DiscoveryTicket[] }>) {
  if (marks.length === 0) return null
  return <span className={styles.stopMarks}>
    {marks.map((mark) => mark.assetSrc
      ? <img key={mark.title} alt="" src={mark.assetSrc} />
      : <b key={mark.title} aria-hidden="true">{mark.mark}</b>)}
  </span>
}

function Tickets({ tickets, seals = false }: Readonly<{ tickets: readonly DiscoveryTicket[]; seals?: boolean }>) {
  if (tickets.length === 0) return null
  return <ul className={styles.tickets} data-seals={seals ? 'true' : 'false'} aria-label="Descobertas desta partida">
    {tickets.map((ticket) => (
      <li key={`${ticket.kind}-${ticket.title}`}>
        {ticket.assetSrc
          ? <img alt="" src={ticket.assetSrc} />
          : <span aria-hidden="true">{ticket.mark}</span>}
        <div>
          <strong>{ticket.title}</strong>
          <small>{ticket.detail}</small>
        </div>
      </li>
    ))}
  </ul>
}

function StampRow({ model, onCollection }: Readonly<{ model: PrototypeModel; onCollection: () => void }>) {
  return <div className={styles.stampRow}>
    <div className={styles.stampCard}>
      <span aria-hidden="true">{model.stamp.sealLabel}</span>
      <div>
        <p>{model.stamp.title}</p>
        <strong>{model.stamp.city}</strong>
        <small>{model.stamp.progress}</small>
      </div>
    </div>
    <button type="button" onClick={onCollection}>Ver coleção</button>
  </div>
}

function RankingBlock({ model }: Readonly<{ model: PrototypeModel }>) {
  const rows = model.ranking?.displayEntries ?? []
  return <details className={styles.ranking}>
    <summary><span>Ranking local</span><small>Neste navegador · {model.modeLabel}</small></summary>
    {rows.length > 0 ? <ol>
      {rows.map((attempt, index) => (
        <li key={attempt.id}>
          <span>{index + 1}º</span>
          <strong>{attempt.score} pts</strong>
          <small>{attempt.hits}/{attempt.total}</small>
        </li>
      ))}
    </ol> : null}
    <p>Prévia visual — nenhum dado é gravado nesta rota.</p>
  </details>
}

function RankingBoard({ model }: Readonly<{ model: PrototypeModel }>) {
  const rows = model.ranking?.displayEntries ?? []
  return <section className={styles.rankBoard} aria-labelledby="carimbo-rank-title">
    <header>
      <p className={styles.bandLabel}>Neste navegador · {model.modeLabel}</p>
      <h2 id="carimbo-rank-title">Ranking local</h2>
    </header>
    {rows.length > 0 ? <ol>
      {rows.map((attempt, index) => (
        <li key={attempt.id} data-current={index === 0 ? 'true' : undefined}>
          <span className={styles.rankPos}>{index + 1}º</span>
          <span className={styles.rankCopy}>
            <strong>{index === 0 ? 'Tentativa atual' : `Registro ${index + 1}`}</strong>
            <small>{attempt.hits}/{attempt.total} acertos · {formatSeconds(attempt.elapsed)}</small>
          </span>
          <b>{attempt.score}<small>pts</small></b>
        </li>
      ))}
    </ol> : null}
    <p>Prévia visual — nenhum dado é gravado nesta rota.</p>
  </section>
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
  const delay = 380
  const gap = 150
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

function useCountUp(target: number, celebrate: boolean): Readonly<{
  shown: number
  stamped: boolean
}> {
  const reduced = prefersReducedMotion()
  const [shown, setShown] = useState(celebrate && !reduced ? 0 : target)
  const [stamped, setStamped] = useState(!celebrate || reduced)
  useEffect(() => {
    if (!celebrate || prefersReducedMotion()) return
    return animateSteps(target, setShown, () => setStamped(true))
  }, [celebrate, target])
  return { shown, stamped }
}

function Celebration({ variant, embedded = false }: Readonly<{ variant: ResultPrototypeVariant; embedded?: boolean }>) {
  const count = BURST_COUNT[variant]
  if (count === 0) return null
  return <div
    className={styles.celebration}
    aria-hidden="true"
    data-testid="result-prototype-celebration"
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
      '--burst-distance': `${5.4 + (index % 4) * 0.9}rem`,
      '--burst-delay': `${180 + (index % 5) * 24}ms`,
      '--burst-duration': `${1_050 + (index % 4) * 80}ms`,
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

function playFanfare(tone: PrototypeModel['tone']): void {
  if (typeof Audio !== 'function') return
  const audio = new Audio(cueAssetForTone(tone))
  audio.volume = 0.42
  void audio.play().catch(() => undefined)
}

