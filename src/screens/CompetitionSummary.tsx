import type { ReactNode } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import {
  competitionAvatarById,
  competitionFormatLabel,
  otherPlayer,
  playerById,
  type CompetitionPlayerId,
  type CompetitionState,
} from '../competition'
import type { GameResult } from '../game-core/types'
import styles from './CompetitionSummary.module.css'

export function CompetitionSummary({
  state,
  onContinue,
  onHome,
  onPlayAgain,
}: Readonly<{
  state: CompetitionState
  onContinue: () => void
  onHome: () => void
  onPlayAgain: () => void
}>) {
  if (state.phase === 'leg-summary') {
    return <LegSummary state={state} onContinue={onContinue} onHome={onHome} />
  }
  if (state.phase === 'match-summary') {
    return <MatchSummary state={state} onContinue={onContinue} onHome={onHome} />
  }
  return <FinalSummary state={state} onHome={onHome} onPlayAgain={onPlayAgain} />
}

function Shell({
  children,
  onHome,
  eyebrow,
  title,
  wide,
}: Readonly<{
  children: ReactNode
  onHome: () => void
  eyebrow: string
  title: string
  wide?: boolean
}>) {
  return <main className={styles.screen} aria-labelledby="competition-summary-title">
    <header className={styles.header}>
      <button className={styles.brand} onClick={onHome} type="button" aria-label="Sair da disputa">
        <BrandNavbarMark />
      </button>
      <button className={styles.back} onClick={onHome} type="button">Sair</button>
    </header>
    <section className={wide ? `${styles.panel} ${styles.panelWide}` : styles.panel}>
      <span className={styles.eyebrow}>{eyebrow}</span>
      <h1 id="competition-summary-title">{title}</h1>
      {children}
    </section>
  </main>
}

function LegSummary({
  state,
  onContinue,
  onHome,
}: Readonly<{
  state: CompetitionState
  onContinue: () => void
  onHome: () => void
}>) {
  const player = playerById(state, state.currentPlayer)
  const next = playerById(state, otherPlayer(state.currentPlayer))
  const leg = state.legs[state.legs.length - 1]
  const avatar = competitionAvatarById(player.avatarId)

  return <Shell
    onHome={onHome}
    eyebrow={state.setup.format !== 'single' ? `Partida ${state.currentMatch + 1}` : 'Partida'}
    title={`${player.displayName} terminou`}
  >
    <img className={styles.avatar} src={avatar.assetSrc} alt="" width={96} height={96} />
    <div className={styles.stats} aria-label="Resultado da vez">
      <Stat label="Pontos" value={String(leg?.result.score ?? 0)} />
      <Stat label="Acertos" value={`${leg?.result.hits ?? 0}/${state.setup.rules.cityCount}`} />
    </div>
    <p className={styles.note}>Próximo: <strong>{next.displayName}</strong>. Troquem de vez.</p>
    <button className={styles.cta} onClick={onContinue} type="button">
      Passar para {next.displayName}
      <b aria-hidden="true">→</b>
    </button>
  </Shell>
}

function MatchSummary({
  state,
  onContinue,
  onHome,
}: Readonly<{
  state: CompetitionState
  onContinue: () => void
  onHome: () => void
}>) {
  const p1 = playerById(state, 'p1')
  const p2 = playerById(state, 'p2')
  const matchIndex = state.currentMatch
  const p1Leg = state.legs.find((leg) => leg.matchIndex === matchIndex && leg.playerId === 'p1')
  const p2Leg = state.legs.find((leg) => leg.matchIndex === matchIndex && leg.playerId === 'p2')
  const winnerLabel = state.lastMatchWinner === 'draw'
    ? 'Empate nesta partida'
    : state.lastMatchWinner === 'p1'
      ? `${p1.displayName} levou esta`
      : `${p2.displayName} levou esta`

  return <Shell
    onHome={onHome}
    eyebrow={`Partida ${matchIndex + 1} encerrada`}
    title={winnerLabel}
  >
    <div className={styles.compare}>
      <PlayerScore
        name={p1.displayName}
        avatarSrc={competitionAvatarById(p1.avatarId).assetSrc}
        score={p1Leg?.result.score ?? 0}
        hits={p1Leg?.result.hits ?? 0}
        highlight={state.lastMatchWinner === 'p1'}
      />
      <span className={styles.vs} aria-hidden="true">VS</span>
      <PlayerScore
        name={p2.displayName}
        avatarSrc={competitionAvatarById(p2.avatarId).assetSrc}
        score={p2Leg?.result.score ?? 0}
        hits={p2Leg?.result.hits ?? 0}
        highlight={state.lastMatchWinner === 'p2'}
      />
    </div>
    <p className={styles.scoreboard}>
      {competitionFormatLabel(state.setup.format)}: <strong>{state.wins.p1}</strong> a <strong>{state.wins.p2}</strong>
    </p>
    <button className={styles.cta} onClick={onContinue} type="button">
      Próxima partida
      <b aria-hidden="true">→</b>
    </button>
  </Shell>
}

function FinalSummary({
  state,
  onHome,
  onPlayAgain,
}: Readonly<{
  state: CompetitionState
  onHome: () => void
  onPlayAgain: () => void
}>) {
  const p1 = playerById(state, 'p1')
  const p2 = playerById(state, 'p2')
  const p1Stats = aggregatePlayer(state, 'p1')
  const p2Stats = aggregatePlayer(state, 'p2')
  const matchCount = Math.max(
    ...state.legs.map((leg) => leg.matchIndex),
    -1,
  ) + 1
  const title = state.champion === 'draw'
    ? 'Empate no placar!'
    : state.champion === 'p1'
      ? `${p1.displayName} venceu!`
      : `${p2.displayName} venceu!`
  const champion = state.champion === 'p1' ? p1 : state.champion === 'p2' ? p2 : null
  const rulesLabel = state.setup.rulesMode === 'challenge' ? 'Desafio' : 'Clássico'
  const series = state.setup.format !== 'single'
  const drawNote = state.champion === 'draw' && series
    ? 'A série fechou no limite de partidas sem um vencedor. Jogar de novo recomeça do zero.'
    : state.champion === 'draw'
      ? 'Placar empatado nesta disputa.'
      : null

  return <Shell
    onHome={onHome}
    eyebrow={series ? 'Torneio encerrado' : 'Disputa encerrada'}
    title={title}
    wide
  >
    {champion ? (
      <img
        className={styles.avatarLarge}
        src={competitionAvatarById(champion.avatarId).assetSrc}
        alt=""
        width={140}
        height={140}
      />
    ) : (
      <div className={styles.drawAvatars} aria-hidden="true">
        <img src={competitionAvatarById(p1.avatarId).assetSrc} alt="" width={88} height={88} />
        <img src={competitionAvatarById(p2.avatarId).assetSrc} alt="" width={88} height={88} />
      </div>
    )}

    <p className={styles.metaLine}>{competitionFormatLabel(state.setup.format)} · {rulesLabel} · {state.setup.rules.cityCount} rodadas</p>
    {drawNote ? <p className={styles.drawNote}>{drawNote}</p> : null}

    <div className={styles.duel} aria-label="Comparação dos jogadores">
      <PlayerDuelCard
        name={p1.displayName}
        avatarSrc={competitionAvatarById(p1.avatarId).assetSrc}
        stats={p1Stats}
        wins={state.wins.p1}
        showWins={series || matchCount > 1}
        highlight={state.champion === 'p1'}
        edge="left"
      />
      <span className={styles.vs} aria-hidden="true">VS</span>
      <PlayerDuelCard
        name={p2.displayName}
        avatarSrc={competitionAvatarById(p2.avatarId).assetSrc}
        stats={p2Stats}
        wins={state.wins.p2}
        showWins={series || matchCount > 1}
        highlight={state.champion === 'p2'}
        edge="right"
      />
    </div>

    <section className={styles.matchLog} aria-label="Resultado por partida">
      <h2 className={styles.matchLogTitle}>Por partida</h2>
      {Array.from({ length: matchCount }, (_, matchIndex) => {
        const left = state.legs.find((leg) => leg.matchIndex === matchIndex && leg.playerId === 'p1')
        const right = state.legs.find((leg) => leg.matchIndex === matchIndex && leg.playerId === 'p2')
        const winner = matchWinnerId(left?.result, right?.result)
        return <div className={styles.matchRow} key={`match-${matchIndex}`}>
          <span className={styles.matchIndex}>
            {series ? `P${matchIndex + 1}` : 'Final'}
          </span>
          <MatchSide
            name={p1.displayName}
            result={left?.result}
            cityCount={state.setup.rules.cityCount}
            won={winner === 'p1'}
          />
          <span className={styles.matchVs} aria-hidden="true">vs</span>
          <MatchSide
            name={p2.displayName}
            result={right?.result}
            cityCount={state.setup.rules.cityCount}
            won={winner === 'p2'}
          />
        </div>
      })}
    </section>

    <div className={styles.actions}>
      <button className={styles.cta} onClick={onPlayAgain} type="button">
        Jogar de novo
        <b aria-hidden="true">→</b>
      </button>
      <button className={styles.secondary} onClick={onHome} type="button">
        Voltar à Home
      </button>
    </div>
  </Shell>
}

function PlayerDuelCard({
  name,
  avatarSrc,
  stats,
  wins,
  showWins,
  highlight,
  edge,
}: Readonly<{
  name: string
  avatarSrc: string
  stats: PlayerAggregate
  wins: number
  showWins: boolean
  highlight?: boolean
  edge: 'left' | 'right'
}>) {
  return <article
    className={styles.duelCard}
    data-highlight={highlight || undefined}
    data-edge={edge}
  >
    <img src={avatarSrc} alt="" width={72} height={72} />
    <strong className={styles.duelName}>{name}</strong>
    {showWins ? (
      <p className={styles.duelWins}>
        <span className={styles.duelWinsValue}>{wins}</span>
        <span>{wins === 1 ? 'vitória' : 'vitórias'}</span>
      </p>
    ) : null}
    <dl className={styles.duelStats}>
      <div>
        <dt>Pontos</dt>
        <dd>{stats.totalScore}</dd>
      </div>
      <div>
        <dt>Acertos</dt>
        <dd>{stats.totalHits}</dd>
      </div>
      <div>
        <dt>Melhor partida</dt>
        <dd>{stats.bestScore}</dd>
      </div>
      <div>
        <dt>Tempo total</dt>
        <dd>{formatElapsed(stats.totalElapsedMs)}</dd>
      </div>
    </dl>
  </article>
}

function MatchSide({
  name,
  result,
  cityCount,
  won,
}: Readonly<{
  name: string
  result: GameResult | undefined
  cityCount: number
  won: boolean
}>) {
  const total = result?.cityOrder.length ?? cityCount
  return <div className={styles.matchSide} data-won={won || undefined}>
    <span className={styles.matchName}>{name}</span>
    <span className={styles.matchScore}>{result?.score ?? '—'}</span>
    <span className={styles.matchHits}>{result ? `${result.hits}/${total}` : '—'}</span>
  </div>
}

function PlayerScore({
  name,
  avatarSrc,
  score,
  hits,
  scoreLabel = 'pts',
  highlight,
}: Readonly<{
  name: string
  avatarSrc: string
  score: number
  hits: number
  scoreLabel?: string
  highlight?: boolean
}>) {
  return <div className={styles.playerScore} data-highlight={highlight || undefined}>
    <img src={avatarSrc} alt="" width={56} height={56} />
    <strong>{name}</strong>
    <span className={styles.big}>{score}</span>
    <span className={styles.muted}>{scoreLabel === 'vitórias' ? scoreLabel : `${hits} acertos · ${scoreLabel}`}</span>
  </div>
}

function Stat({ label, value }: Readonly<{ label: string; value: string }>) {
  return <div className={styles.stat}>
    <span>{label}</span>
    <strong>{value}</strong>
  </div>
}

type PlayerAggregate = Readonly<{
  totalScore: number
  totalHits: number
  bestScore: number
  totalElapsedMs: number
}>

function aggregatePlayer(state: CompetitionState, playerId: CompetitionPlayerId): PlayerAggregate {
  const legs = state.legs.filter((leg) => leg.playerId === playerId)
  if (legs.length === 0) {
    return { totalScore: 0, totalHits: 0, bestScore: 0, totalElapsedMs: 0 }
  }
  return {
    totalScore: legs.reduce((sum, leg) => sum + leg.result.score, 0),
    totalHits: legs.reduce((sum, leg) => sum + leg.result.hits, 0),
    bestScore: Math.max(...legs.map((leg) => leg.result.score)),
    totalElapsedMs: legs.reduce((sum, leg) => sum + leg.result.elapsedMs, 0),
  }
}

function matchWinnerId(
  p1: GameResult | undefined,
  p2: GameResult | undefined,
): CompetitionPlayerId | 'draw' | null {
  if (!p1 || !p2) return null
  if (p1.score !== p2.score) return p1.score > p2.score ? 'p1' : 'p2'
  if (p1.hits !== p2.hits) return p1.hits > p2.hits ? 'p1' : 'p2'
  if (p1.elapsedMs !== p2.elapsedMs) return p1.elapsedMs < p2.elapsedMs ? 'p1' : 'p2'
  return 'draw'
}

function formatElapsed(ms: number): string {
  const totalSec = Math.max(0, Math.round(ms / 1000))
  const min = Math.floor(totalSec / 60)
  const sec = totalSec % 60
  if (min === 0) return `${sec}s`
  return `${min}m ${String(sec).padStart(2, '0')}s`
}


