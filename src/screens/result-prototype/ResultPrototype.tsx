/**
 * PROTOTYPE — three result-board directions on the existing Result route.
 * Switch with ?screen=result&prototype=board&variant=placar|caderno|passaporte.
 */
import { useEffect, useMemo, useState, type ComponentProps, type CSSProperties } from 'react'
import type { ResultPrototypeRoute } from '../../app/App'
import { BrandNavbarMark } from '../../brand/Brand'
import { Mascot } from '../../brand/Mascot'
import type { ContentManifest } from '../../content/schema'
import { ActionButton, TravelStamp } from '../../design-system/Primitives'
import type { GameResult } from '../../game-core'
import { rulesForMode } from '../../game-core/rules'
import type { RankingProjection } from '../../persistence/ranking'
import type { TravelStampSummary } from '../../persistence/travel-stamp'
import { cityLearnMoreUrl } from '../../util/external-links'
import type { ResultMatchAchievement, ResultMatchFetimon, ResultMatchSecret } from '../Result'
import { Result } from '../Result'
import { passportSealLabel } from '../passport-seal'
import { renderResultShareCardFile } from '../result-share-card'
import { buildResultSharePayload, deliverResultShare } from '../result-share'
import { selectResultMascot } from '../result-mascot'
import { selectResultTitle } from '../result-title'
import { isVictoryResult } from '../result-victory'
import type { ResultState } from '../types'
import styles from './ResultPrototype.module.css'

type PrototypeProps = ComponentProps<typeof Result> & Readonly<{
  prototype: ResultPrototypeRoute
}>

type VariantKey = ResultPrototypeRoute['variant']
type PreviewStateKey = ResultPrototypeRoute['state']

type RouteStop = Readonly<{
  cityId: string
  cityName: string
  index: number
  outcome: true | false | null
  state: 'correct' | 'wrong' | 'timeout'
  stateLabel: 'Acerto' | 'Erro' | 'Sem resposta'
}>

type PrototypeModel = Readonly<{
  result: GameResult
  modeLabel: string
  performanceLabel: string
  perfect: boolean
  victory: boolean
  tone: 'victory' | 'defeat' | 'timeout'
  headline: string
  intro: string
  scoreNote: string
  mascot: ReturnType<typeof selectResultMascot>
  route: readonly RouteStop[]
  stamp: Readonly<{
    title: string
    city: string
    progress: string
    sealLabel: string
  }>
}>

const VARIANTS: readonly VariantKey[] = ['placar', 'caderno', 'passaporte']
const VARIANT_LABELS: Readonly<Record<VariantKey, string>> = {
  placar: 'Placar de estrada',
  caderno: 'Caderno de viagem',
  passaporte: 'Passaporte final',
}
const STATE_LABELS: Readonly<Record<PreviewStateKey, string>> = {
  perfect: 'Rota perfeita',
  mixed: 'Rota mista',
  timeout: 'Tempo esgotado',
  challenge: 'Desafio',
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
    () => buildModel(content, previewState.result, travelStamp),
    [content, previewState.result, travelStamp],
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
      navigateToVariant(prototype, event.key === 'ArrowRight' ? 1 : -1)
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

  const shared = {
    content,
    model,
    selectedRound,
    setSelectedRound,
    ranking,
    matchFetimons,
    newlyUnlockedAchievements,
    newlyUnlockedSecrets,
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
    {model.victory ? <Celebration variant={prototype.variant} /> : null}
    <PrototypeTopbar modeLabel={model.modeLabel} onHome={onHome} />
    {prototype.variant === 'placar' ? <ScoreboardVariant {...shared} /> : null}
    {prototype.variant === 'caderno' ? <NotebookVariant {...shared} /> : null}
    {prototype.variant === 'passaporte' ? <PassportVariant {...shared} /> : null}
    <PrototypeSwitcher prototype={prototype} />
  </section>
}

type SharedVariantProps = Readonly<{
  content: ContentManifest
  model: PrototypeModel
  selectedRound: number
  setSelectedRound: (round: number) => void
  ranking: RankingProjection | null
  matchFetimons: readonly ResultMatchFetimon[]
  newlyUnlockedAchievements: readonly ResultMatchAchievement[]
  newlyUnlockedSecrets: readonly ResultMatchSecret[]
  shareState: 'idle' | 'pending' | 'shared' | 'copied' | 'manual'
  manualShareText: string
  shareResult: () => Promise<void>
  onReplay: () => void
  onCollection: () => void
  onHome: () => void
}>

function ScoreboardVariant(props: SharedVariantProps) {
  return <div className={`${styles.variant} ${styles.scoreboard}`}>
    <section className={styles.scoreboardHero} aria-label="Placar final">
      <Verdict model={props.model} />
      <Score model={props.model} />
    </section>
    <Actions {...props} />
    <RoutePanel {...props} layout="rail" />
    <div className={styles.supportGrid}>
      <MatchSupport {...props} />
      <RankingDisclosure model={props.model} ranking={props.ranking} />
    </div>
  </div>
}

function NotebookVariant(props: SharedVariantProps) {
  return <div className={`${styles.variant} ${styles.notebookVariant}`}>
    <div className={styles.notebookSpread}>
      <section className={styles.notebookVerdict} aria-label="Fecho da viagem">
        <Verdict model={props.model} />
        <Score model={props.model} compact />
        <Actions {...props} />
      </section>
      <RoutePanel {...props} layout="timeline" />
    </div>
    <div className={styles.notebookFoot}>
      <MatchSupport {...props} />
      <RankingDisclosure model={props.model} ranking={props.ranking} />
    </div>
  </div>
}

function PassportVariant(props: SharedVariantProps) {
  return <div className={`${styles.variant} ${styles.passportVariant}`}>
    <section className={styles.passportMasthead} aria-label="Registro final da viagem">
      <div className={styles.passportCopy}>
        <Verdict model={props.model} />
        <Actions {...props} />
      </div>
      <div className={styles.passportScore}>
        <Score model={props.model} compact />
      </div>
    </section>
    <div className={styles.passportSpread}>
      <RoutePanel {...props} layout="ledger" />
      <MatchSupport {...props} />
    </div>
    <RankingDisclosure model={props.model} ranking={props.ranking} />
  </div>
}

function PrototypeTopbar({ modeLabel, onHome }: Readonly<{ modeLabel: string; onHome: () => void }>) {
  return <nav className={styles.topbar} aria-label="Navegação do protótipo de resultado">
    <button className={styles.brand} onClick={onHome} aria-label="Ir para Home do MinasGuess"><BrandNavbarMark /></button>
    <span>Resultado · {modeLabel}</span>
  </nav>
}

function Verdict({ model }: Readonly<{ model: PrototypeModel }>) {
  return <header className={styles.verdict}>
    <p className={styles.performance}>{model.performanceLabel}</p>
    <div className={styles.verdictTitle}>
      <h1 id="result-prototype-title">{model.headline}</h1>
      <div className={styles.mascot} data-pose={model.mascot} data-testid="result-prototype-mascot">
        <Mascot pose={model.mascot} loading="eager" />
      </div>
    </div>
    <p className={styles.intro}>{model.intro}</p>
  </header>
}

function Score({ model, compact = false }: Readonly<{ model: PrototypeModel; compact?: boolean }>) {
  return <div className={styles.score} data-compact={compact ? 'true' : 'false'} data-testid="result-prototype-score">
    <span>Pontuação final</span>
    <strong>{model.result.score}</strong>
    <small>{model.scoreNote}</small>
  </div>
}

function Actions({ shareState, manualShareText, shareResult, onReplay, onHome }: SharedVariantProps) {
  return <div className={styles.actionArea}>
    <div className={styles.actions} data-testid="result-prototype-actions">
      <ActionButton className={styles.replay} onClick={onReplay}>Jogar novamente</ActionButton>
      <button
        className={styles.share}
        data-testid="result-prototype-share"
        disabled={shareState === 'pending'}
        onClick={() => void shareResult()}
      >{shareState === 'pending' ? 'Compartilhando…' : 'Compartilhar resultado'}</button>
      <button className={styles.homeAction} onClick={onHome}>Voltar ao começo</button>
    </div>
    <ShareFeedback shareState={shareState} manualShareText={manualShareText} />
  </div>
}

function ShareFeedback({
  shareState,
  manualShareText,
}: Readonly<Pick<SharedVariantProps, 'shareState' | 'manualShareText'>>) {
  if (shareState === 'idle' || shareState === 'pending') return null
  return <div className={styles.shareFeedback}>
    <p className={styles.shareStatus} role="status" aria-live="polite">
      {shareState === 'shared'
        ? 'Resultado compartilhado.'
        : shareState === 'copied'
          ? 'Resultado copiado.'
          : 'Não foi possível compartilhar automaticamente. Selecione e copie o texto abaixo.'}
    </p>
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

function RoutePanel({ model, selectedRound, setSelectedRound, layout }: SharedVariantProps & Readonly<{
  layout: 'rail' | 'timeline' | 'ledger'
}>) {
  const selected = model.route[selectedRound] ?? model.route[0]!
  const routeTitle = layout === 'timeline' ? 'Rota da partida' : 'Cidades da partida'
  return <section className={styles.routePanel} data-layout={layout} aria-labelledby={`prototype-route-${layout}`}>
    <header className={styles.sectionHeading}>
      <div><p>Seu percurso</p><h2 id={`prototype-route-${layout}`}>{routeTitle}</h2></div>
      <span>{model.result.hits}/{model.route.length} acertos</span>
    </header>
    <ol className={styles.route} aria-label="Histórico interativo das rodadas" data-testid="result-prototype-route">
      {model.route.map((stop) => <li key={stop.cityId} data-route-state={stop.state}>
        <button
          aria-label={`Rodada ${stop.index + 1}: ${stop.cityName}, ${stop.stateLabel}`}
          aria-pressed={selectedRound === stop.index}
          onClick={() => setSelectedRound(stop.index)}
        >
          <span className={styles.routeNumber}>{String(stop.index + 1).padStart(2, '0')}</span>
          <span className={styles.routeMark} aria-hidden="true">{stop.outcome === true ? '✓' : stop.outcome === false ? '×' : '—'}</span>
          <span className={styles.routeName}>{stop.cityName}</span>
          <small>{stop.stateLabel}</small>
        </button>
        {layout === 'timeline' && selectedRound === stop.index
          ? <RouteDetail stop={stop} inline />
          : null}
      </li>)}
    </ol>
    {layout === 'timeline' ? null : <RouteDetail stop={selected} />}
  </section>
}

function RouteDetail({ stop, inline = false }: Readonly<{ stop: RouteStop; inline?: boolean }>) {
  return <article
    className={inline ? styles.routeInlineDetail : styles.routeDetail}
    data-route-state={stop.state}
    aria-live="polite"
  >
    <p>Rodada {stop.index + 1} · {stop.stateLabel}</p>
    <h3>{stop.cityName}</h3>
    <span>{stop.outcome === true
      ? 'Você reconheceu esta cidade.'
      : stop.outcome === false
        ? 'Esta cidade escapou por pouco.'
        : 'O tempo terminou antes da resposta.'}</span>
    <a href={cityLearnMoreUrl(stop.cityName)} rel="noreferrer" target="_blank">Saiba mais</a>
  </article>
}

function MatchSupport({
  model,
  matchFetimons,
  newlyUnlockedAchievements,
  newlyUnlockedSecrets,
  onCollection,
}: SharedVariantProps) {
  const discoveries = [
    matchFetimons.length > 0 ? `${matchFetimons.length} encontro${matchFetimons.length === 1 ? '' : 's'} FETIN` : null,
    newlyUnlockedAchievements.length > 0 ? `${newlyUnlockedAchievements.length} conquista${newlyUnlockedAchievements.length === 1 ? '' : 's'}` : null,
    newlyUnlockedSecrets.length > 0 ? `${newlyUnlockedSecrets.length} segredo${newlyUnlockedSecrets.length === 1 ? '' : 's'}` : null,
  ].filter((item): item is string => item !== null)
  return <section className={styles.matchSupport} aria-labelledby="prototype-summary-title">
    <header className={styles.sectionHeading}>
      <div><p>Resumo</p><h2 id="prototype-summary-title">A viagem em números</h2></div>
    </header>
    <dl className={styles.metrics}>
      <div><dt>Acertos</dt><dd>{model.result.hits}/{model.route.length}</dd></div>
      <div><dt>Tempo</dt><dd>{formatSeconds(model.result.elapsedMs / 1_000)}</dd></div>
      {model.result.mode === 'challenge' ? <div><dt>Bônus</dt><dd>+{model.result.speedBonus}</dd></div> : null}
    </dl>
    {discoveries.length > 0 ? <p className={styles.discoveries}><strong>Descobertas</strong>{discoveries.join(' · ')}</p> : null}
    <div className={styles.stamp}>
      <TravelStamp summary={model.stamp} />
      <button onClick={onCollection}>Ver coleção</button>
    </div>
  </section>
}

function RankingDisclosure({ model, ranking }: Readonly<{ model: PrototypeModel; ranking: RankingProjection | null }>) {
  return <details className={styles.ranking}>
    <summary><span><b>Ranking local</b><small>Neste navegador · {model.modeLabel}</small></span><strong aria-hidden="true">+</strong></summary>
    <RankingBody model={model} ranking={ranking} />
  </details>
}

function RankingBody({ model, ranking }: Readonly<{ model: PrototypeModel; ranking: RankingProjection | null }>) {
  const rows = ranking?.displayEntries ?? []
  return <div className={styles.rankingBody}>
    {rows.length > 0 ? <ol>
      {rows.map((attempt, index) => <li key={attempt.id}>
        <span>{index + 1}º</span><strong>{attempt.score} pts</strong><small>{attempt.hits}/{attempt.total} acertos</small>
      </li>)}
    </ol> : <div className={styles.previewRank}><span>1º</span><strong>Tentativa atual</strong><b>{model.result.score} pts</b></div>}
    <p>Prévia visual — nenhum dado é gravado nesta rota.</p>
  </div>
}

function Celebration({ variant }: Readonly<{ variant: VariantKey }>) {
  const pieceCount = variant === 'caderno' ? 48 : 16
  return <div
    className={styles.celebration}
    aria-hidden="true"
    data-testid="result-prototype-celebration"
    data-variant={variant}
  >
    {Array.from({ length: pieceCount }, (_, index) => <i
      key={index}
      style={variant === 'caderno' ? {
        '--confetti-left': `${1 + ((index * 53) % 97)}%`,
        '--confetti-drift': `${((index % 7) - 3) * 0.8}rem`,
        '--confetti-delay': `${120 + (index % 12) * 25}ms`,
        '--confetti-duration': `${1_500 + (index % 6) * 80}ms`,
      } as CSSProperties : {
        '--burst-angle': `${index * 22.5}deg`,
        '--burst-distance': `${8 + (index % 4) * 1.6}rem`,
        '--burst-delay': `${(index % 5) * 28}ms`,
        '--burst-duration': '1450ms',
      } as CSSProperties}
    />)}
  </div>
}

function PrototypeSwitcher({ prototype }: Readonly<{ prototype: ResultPrototypeRoute }>) {
  const [collapsed, setCollapsed] = useState(() => typeof window.matchMedia === 'function'
    && window.matchMedia('(max-width: 46rem)').matches)
  const index = VARIANTS.indexOf(prototype.variant)
  const previous = VARIANTS[(index - 1 + VARIANTS.length) % VARIANTS.length]!
  const next = VARIANTS[(index + 1) % VARIANTS.length]!
  return <aside
    className={styles.switcher}
    aria-label="Seletor do protótipo de resultado"
    data-collapsed={collapsed ? 'true' : 'false'}
    data-testid="result-prototype-switcher"
  >
    <button
      className={styles.switcherToggle}
      aria-label={collapsed
        ? `Abrir comparação: ${VARIANT_LABELS[prototype.variant]}, ${STATE_LABELS[prototype.state]}`
        : 'Recolher seletor de comparação'}
      aria-expanded={!collapsed}
      onClick={() => setCollapsed((current) => !current)}
      type="button"
    >
      {collapsed
        ? <><span>Comparar</span><strong>{VARIANT_LABELS[prototype.variant]} · {STATE_LABELS[prototype.state]}</strong></>
        : 'Recolher'}
    </button>
    <a aria-label={`Ver ${VARIANT_LABELS[previous]}`} href={prototypeHref(previous, prototype.state)}>←</a>
    <div>
      <span>RESULTADO · {index + 1}/{VARIANTS.length}</span>
      <strong>{VARIANT_LABELS[prototype.variant]}</strong>
    </div>
    <a aria-label={`Ver ${VARIANT_LABELS[next]}`} href={prototypeHref(next, prototype.state)}>→</a>
    <label>
      <span>Estado</span>
      <select
        aria-label="Estado da prévia do resultado"
        value={prototype.state}
        onChange={(event) => window.location.assign(prototypeHref(prototype.variant, event.currentTarget.value as PreviewStateKey))}
      >
        {(Object.keys(STATE_LABELS) as PreviewStateKey[]).map((state) => <option key={state} value={state}>{STATE_LABELS[state]}</option>)}
      </select>
    </label>
  </aside>
}

function buildModel(content: ContentManifest, result: GameResult, travelStamp: TravelStampSummary | null): PrototypeModel {
  const performance = selectResultTitle(result)
  const victory = isVictoryResult(result)
  const tone = result.status === 'timeout' ? 'timeout' : victory ? 'victory' : 'defeat'
  const route = result.cityOrder.map((cityId, index): RouteStop => {
    const cityName = content.cities.find((city) => city.id === cityId)?.name ?? cityId
    const outcome = result.history[index] ?? null
    return {
      cityId,
      cityName,
      index,
      outcome,
      state: outcome === true ? 'correct' : outcome === false ? 'wrong' : 'timeout',
      stateLabel: outcome === true ? 'Acerto' : outcome === false ? 'Erro' : 'Sem resposta',
    }
  })
  const firstCorrect = route.find((stop) => stop.outcome === true)
  const stamp = travelStamp
    ? {
      title: travelStamp.title,
      city: travelStamp.city,
      progress: travelStamp.progress,
      sealLabel: firstCorrect ? passportSealLabel(firstCorrect.cityId, firstCorrect.cityName) : 'MG',
    }
    : {
      title: firstCorrect ? 'Carimbo desta rota' : 'Passaporte MG',
      city: firstCorrect?.cityName ?? 'Acerte uma cidade para carimbar',
      progress: 'Prévia visual · progresso não salvo',
      sealLabel: firstCorrect ? passportSealLabel(firstCorrect.cityId, firstCorrect.cityName) : 'MG',
    }
  const headline = result.status === 'timeout' ? 'Partida encerrada.' : performance.perfect ? 'Rota perfeita.' : 'Partida concluída.'
  const intro = result.status === 'timeout'
    ? `O relógio terminou depois de ${result.hits} ${result.hits === 1 ? 'acerto' : 'acertos'}. O percurso continua disponível para revisão.`
    : performance.perfect
      ? `${result.hits} de ${route.length}. Uma rota limpa pelo Sul de Minas.`
      : `${result.hits} de ${route.length} cidades reconhecidas. Reveja o caminho antes da próxima partida.`
  return {
    result,
    modeLabel: result.mode === 'challenge' ? 'Desafio' : 'Clássico',
    performanceLabel: performance.label,
    perfect: performance.perfect,
    victory,
    tone,
    headline,
    intro,
    scoreNote: result.speedBonus > 0 ? `+${result.speedBonus} de bônus` : result.status === 'timeout' ? 'sem bônus' : 'pontos',
    mascot: selectResultMascot(result),
    route,
    stamp,
  }
}

function stateForPreview(state: ResultState, preview: PreviewStateKey): ResultState {
  const total = state.result.cityOrder.length
  const pattern = (values: readonly (true | false | null)[]) => Array.from({ length: total }, (_, index) => values[index % values.length]!)
  const result: GameResult = preview === 'mixed'
    ? {
      ...state.result,
      mode: 'classic',
      rules: { ...rulesForMode('classic'), cityCount: total },
      status: 'completed',
      hits: Math.ceil(total / 2),
      history: pattern([true, false]),
      score: Math.ceil(total / 2) * 100,
      elapsedMs: 94_000,
      remainingMs: null,
      speedBonus: 0,
    }
    : preview === 'timeout'
      ? {
        ...state.result,
        mode: 'challenge',
        rules: { ...rulesForMode('challenge'), cityCount: total },
        status: 'timeout',
        hits: Math.min(2, total),
        history: pattern([true, false, null]),
        score: Math.min(2, total) * 100,
        elapsedMs: 90_000,
        remainingMs: 0,
        speedBonus: 0,
        roundsSeen: Math.min(3, total),
      }
      : preview === 'challenge'
        ? {
          ...state.result,
          mode: 'challenge',
          rules: { ...rulesForMode('challenge'), cityCount: total },
          status: 'completed',
          hits: Math.max(0, total - 1),
          history: pattern([true, true, false, true, true, true]),
          score: Math.max(0, total - 1) * 100 + 260,
          elapsedMs: 38_000,
          remainingMs: 52_000,
          speedBonus: 260,
        }
        : {
          ...state.result,
          mode: 'classic',
          rules: { ...rulesForMode('classic'), cityCount: total },
          status: 'completed',
          hits: total,
          history: Array.from({ length: total }, () => true),
          score: total * 100,
          elapsedMs: 64_000,
          remainingMs: null,
          speedBonus: 0,
        }
  return { phase: result.status === 'timeout' ? 'result-timeout' : 'result-completed', result }
}

function prototypeHref(variant: VariantKey, state: PreviewStateKey): string {
  return `?screen=result&prototype=board&variant=${variant}&state=${state}`
}

function navigateToVariant(prototype: ResultPrototypeRoute, direction: -1 | 1): void {
  const index = VARIANTS.indexOf(prototype.variant)
  const variant = VARIANTS[(index + direction + VARIANTS.length) % VARIANTS.length]!
  window.location.assign(prototypeHref(variant, prototype.state))
}

function formatSeconds(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  return `${Math.floor(safeSeconds / 60).toString().padStart(2, '0')}:${(safeSeconds % 60).toString().padStart(2, '0')}`
}
