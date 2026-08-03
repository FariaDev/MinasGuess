import { BrandNavbarMark } from '../brand/Brand'
import type { ClueMedia } from '../content/asset-loader'
import type { GameMode } from '../game-core'
import { ResponsiveImage } from './ResponsiveImage'
import styles from './Instructions.module.css'

export function Instructions({ mode, featureMedia, onHome, onChooseMode, onStart }: Readonly<{
  mode: GameMode
  featureMedia: ClueMedia
  onHome: () => void
  onChooseMode: () => void
  onStart: () => void
}>) {
  const challenge = mode === 'challenge'
  const label = challenge ? 'Desafio' : 'Clássico'
  const stats = challenge
    ? [{ value: '15s', label: 'por rodada' }, { value: '90s', label: 'no total' }, { value: '0', label: 'dicas' }]
    : [{ value: '30s', label: 'por rodada' }, { value: '2', label: 'fotografias' }, { value: '2', label: 'dicas · −25 cada' }]

  return <main className={styles.screen} data-mode={mode} aria-labelledby="instructions-title">
    <header className={styles.navbar}>
      <div className={styles.navIdentity}>
        <button className={styles.brand} onClick={onHome} aria-label="Voltar para a Home"><BrandNavbarMark /></button>
      </div>
    </header>

    <section className={styles.layout}>
      <div className={styles.copy}>
        <span className={styles.eyebrow}>{label} · 6 cidades</span>
        <h1 id="instructions-title">{challenge ? 'Confie no primeiro olhar.' : 'Olhe com calma.'}</h1>
        <p>{challenge
          ? 'Uma fotografia, nenhum auxílio e dois relógios correndo. Responda rápido para aumentar o bônus.'
          : 'Sem limite de tempo total. Compare duas fotografias da mesma cidade e use dicas somente quando precisar. Nas fotos, um mascote FETIN pode estar escondido — toque se achar.'}</p>

        <div className={styles.stats} aria-label={`Resumo do modo ${label}`}>
          {stats.map((stat) => <div key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span></div>)}
        </div>

        <ol className={styles.flow} aria-label="Como funciona cada rodada">
          <li><b>01</b><span><strong>Observe</strong>{challenge ? 'uma única pista' : 'até duas pistas'}</span></li>
          <li><b>02</b><span><strong>Escolha</strong>entre quatro cidades</span></li>
          <li><b>03</b><span><strong>Descubra</strong>a resposta e a curiosidade</span></li>
        </ol>
      </div>

      <aside className={styles.preview} aria-label={`Prévia de uma rodada do modo ${label}`}>
        <div className={styles.photo}>
          <ResponsiveImage media={featureMedia} objectPosition="56% 44%" sizes="(max-width: 45rem) 92vw, 42vw" loading="eager" fetchPriority="high" />
          <div className={styles.hud}><span>Rodada 01/06</span><strong>{challenge ? '00:15' : '00:30'}</strong></div>
          <span className={styles.clueCount}>{challenge ? 'Pista única' : 'Pista 1 de 2'}</span>
        </div>
        <div className={styles.question}>
          <span>Exemplo de rodada</span>
          <h2>Onde é esse lugar?</h2>
          <div className={styles.options} aria-hidden="true"><i>Cidade A</i><i>Cidade B</i><i>Cidade C</i><i>Cidade D</i></div>
        </div>
      </aside>

      <div className={styles.actions}>
        <button className={styles.changeMode} onClick={onChooseMode}>Escolher outro modo</button>
        <button className={styles.start} aria-label={`Começar ${label}`} onClick={onStart}>Começar {label}<span aria-hidden="true">→</span></button>
      </div>
    </section>
  </main>
}
