import { BrandButton } from '../brand/Brand'
import {
  competitionAvatarById,
  playerById,
  seriesLength,
  type CompetitionState,
} from '../competition'
import styles from './CompetitionHandoff.module.css'

export function CompetitionHandoff({
  state,
  preparedError,
  onStartTurn,
  onAbort,
}: Readonly<{
  state: CompetitionState
  preparedError?: string
  onStartTurn: () => void
  onAbort: () => void
}>) {
  const player = playerById(state, state.currentPlayer)
  const avatar = competitionAvatarById(player.avatarId)
  const series = seriesLength(state.setup.format)
  const matchLabel = series === 1
    ? 'Partida única'
    : `Partida ${state.currentMatch + 1} de ${series}`
  const scoreLine = series === 1
    ? null
    : `Placar: ${state.wins.p1} × ${state.wins.p2}`

  return <main className={styles.screen} aria-labelledby="handoff-title">
    <header className={styles.header}>
      <BrandButton className={styles.brand} label="Sair da disputa" onClick={onAbort} />
      <button className={styles.back} onClick={onAbort} type="button">Sair</button>
    </header>

    <section className={styles.panel}>
      <span className={styles.eyebrow}>{matchLabel}</span>
      {scoreLine ? <p className={styles.score}>{scoreLine}</p> : null}
      <img className={styles.avatar} src={avatar.assetSrc} alt="" width={160} height={160} />
      <p className={styles.pass}>Troquem de vez</p>
      <h1 id="handoff-title">Vez de {player.displayName}</h1>
      <p className={styles.tip}>
        {state.setup.rulesMode === 'challenge' ? 'Modo Desafio' : 'Modo Clássico'}
        {' · '}
        Rota nova só para você. Melhor o outro não olhar.
      </p>
      {preparedError ? <p className={styles.tip} role="alert">{preparedError} Volte e prepare a disputa novamente.</p> : null}
      <button className={styles.cta} onClick={onStartTurn} type="button">
        {preparedError ? 'Tentar novamente' : 'Começar minha vez'}
        <b aria-hidden="true">→</b>
      </button>
    </section>
  </main>
}
