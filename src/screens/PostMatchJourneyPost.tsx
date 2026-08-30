import type { CSSProperties, MutableRefObject } from 'react'
import type { JourneyOutcome, JourneyPost, JourneyRoundPhoto } from './post-match-journey-data'
import {
  BinocularsIcon,
  ClipIcon,
  CompassIcon,
  EyeIcon,
  LocationFlagIcon,
  MapIcon,
  MountainSunIcon,
  OutcomeIcon,
  StarburstIcon,
  TrophyIcon,
} from './PostMatchJourneyDecorations'
import { ResponsiveImage } from './ResponsiveImage'
import styles from './PostMatchJourney.module.css'

const PHOTO_POSITIONS = {
  3: [
    { x: '1%', y: '18%', angle: -6 },
    { x: '34%', y: '6%', angle: 4 },
    { x: '67%', y: '18%', angle: -3 },
  ],
  6: [
    { x: '2%', y: '0%', angle: -6 },
    { x: '31%', y: '-4%', angle: 4 },
    { x: '60%', y: '4%', angle: -3 },
    { x: '10%', y: '53%', angle: 5 },
    { x: '42%', y: '57%', angle: -5 },
    { x: '70%', y: '51%', angle: 6 },
  ],
  9: [
    { x: '1%', y: '0%', angle: -5 },
    { x: '34%', y: '-2%', angle: 3 },
    { x: '67%', y: '1%', angle: -2 },
    { x: '2%', y: '31%', angle: 3 },
    { x: '35%', y: '29%', angle: -4 },
    { x: '68%', y: '32%', angle: 4 },
    { x: '1%', y: '63%', angle: -3 },
    { x: '34%', y: '61%', angle: 2 },
    { x: '67%', y: '64%', angle: -4 },
  ],
} as const

const JOURNEY_MASCOTS = {
  score: {
    webp: '/result-journey/characters/mascot-compass-kneeling.webp',
    png: '/result-journey/characters/mascot-compass-kneeling.png',
  },
  hits: {
    webp: '/result-journey/characters/mascot-thumbs-up.webp',
    png: '/result-journey/characters/mascot-thumbs-up.png',
  },
  ranking: {
    webp: '/result-journey/characters/mascot-compass-standing.webp',
    png: '/result-journey/characters/mascot-compass-standing.png',
  },
  summary: {
    webp: '/result-journey/characters/mascot-jumping.webp',
    png: '/result-journey/characters/mascot-jumping.png',
  },
} as const

export function JourneyPostContent({ post, missedListRef }: Readonly<{
  post: JourneyPost
  missedListRef?: MutableRefObject<HTMLUListElement | null>
}>) {
  if (post.kind === 'score') return <div className={`${styles.postBody} ${styles.scoreBody}`}>
    <div className={styles.metricStack}>
      <strong className={styles.postScore}>{post.score}</strong>
      <span className={styles.postUnit}>pontos</span>
    </div>
    <JourneyMascot src={JOURNEY_MASCOTS.score} className={styles.scoreMascot} />
    <div className={styles.statusRow}>
      <span className={styles.statusChip} data-status={post.status}>{post.statusLabel}</span>
      {post.speedBonus > 0 ? <span className={styles.bonusChip}>+{post.speedBonus} bônus</span> : null}
    </div>
    <PhotoCollage photos={post.photos} />
  </div>

  if (post.kind === 'hits') return <div className={`${styles.postBody} ${styles.hitsBody}`} data-testid="journey-hits-composition">
    <div className={styles.metricStack}>
      <strong className={`${styles.postScore} ${styles.hitsScore}`}>{post.hits}/{post.total}</strong>
      <span className={styles.postUnit}>cidades reconhecidas</span>
    </div>
    <JourneyMascot src={JOURNEY_MASCOTS.hits} className={styles.hitsMascot} />
    <ol className={styles.hitRoute} data-round-count={post.total} aria-label={`Resultado das ${post.total} paradas`}>
      {post.outcomes.map((outcome, index) => <li key={index} data-outcome={outcome} aria-label={`Parada ${index + 1}: ${outcomeLabel(outcome)}`}>
        <span><OutcomeIcon outcome={outcome} /></span><small>{index + 1}</small>
      </li>)}
    </ol>
    <div className={styles.hitsVisualField}>
      <div className={styles.hitWaves} aria-hidden="true"><span /><span /><span /><span /></div>
      {post.featuredPhoto ? <div className={styles.hitsPhotoZone}>
        <span className={styles.hitsPhotoTape} aria-hidden="true" />
        <FeaturedPhoto photo={post.featuredPhoto} />
      </div> : null}
      <aside className={styles.hitQuote}>
        <StarburstIcon />
        <p>Nem todo caminho é reto, mas cada tentativa te leva mais longe.</p>
      </aside>
      <div className={styles.hitNotebook}>
        <ClipIcon />
        <span>Cada lugar te aproxima do próximo desafio!</span>
      </div>
      <div className={styles.hitCompassCard} aria-hidden="true"><CompassIcon /></div>
      <div className={styles.hitLocation} aria-hidden="true"><LocationFlagIcon /></div>
    </div>
  </div>

  if (post.kind === 'ranking') return <div className={`${styles.postBody} ${styles.rankingBody}`}>
    <div className={styles.rankMain} data-testid="journey-ranking-composition">
      <div className={styles.rankMetric}>
        <strong className={styles.postRank} role="status">{post.position === null ? '—' : `${post.position}º lugar`}</strong>
        <span className={styles.postUnit}>{modeLabel(post.mode)} · {post.score} pontos</span>
      </div>
      <div className={styles.rankPaper}>
        <header className={styles.rankPaperHeading}><strong>Rank da viagem</strong><StarburstIcon /></header>
        {post.rankingRows.length > 0 ? <ol className={styles.rankingRows} aria-label="Registros locais da viagem">
          {post.rankingRows.map((row) => <li key={`${row.position}-${row.score}-${row.isCurrent}`} className={styles.rankingRow} data-current={row.isCurrent ? 'true' : undefined}>
            <span>{row.position}º lugar</span>
            <strong>{row.score} pts</strong>
          </li>)}
        </ol> : <div className={styles.rankSkeleton} aria-label="Ranking local aguardando dados"><span /><span /><span /></div>}
        <span className={styles.rankRule} aria-hidden="true" />
        <p className={styles.postNote}>{post.position === null ? 'O carimbo local está chegando.' : 'Sua tentativa nesta viagem.'}</p>
      </div>
    </div>
    <aside className={styles.rankSideColumn}>
      <div className={styles.roadTips}>
        <strong>Na estrada</strong>
        <span><EyeIcon />Observe os detalhes</span>
        <span><BinocularsIcon />Confie na sua intuição</span>
        <span><MapIcon />Explore novos caminhos</span>
      </div>
      <div className={styles.mountainNote}>
        <ClipIcon />
        <MountainSunIcon />
        <p>A jornada importa tanto quanto o lugar onde você chega.</p>
      </div>
    </aside>
    <JourneyMascot src={JOURNEY_MASCOTS.ranking} className={styles.rankingMascot} />
  </div>

  if (post.kind === 'summary') return <div className={`${styles.postBody} ${styles.summaryBody}`}>
    <p className={styles.performance}>{post.performanceTitle}</p>
    <dl className={styles.summaryList}>
      <SummaryRow label="Modo" value={modeLabel(post.mode)} />
      <SummaryRow label="Tempo" value={formatSeconds(post.elapsedMs / 1_000)} />
      {post.mode === 'challenge' ? <SummaryRow label="Restante" value={formatSeconds((post.remainingMs ?? 0) / 1_000)} /> : null}
      <SummaryRow label="Bônus" value={`+${post.speedBonus}`} />
      <SummaryRow label="Estado" value={post.status === 'timeout' ? 'Tempo esgotado' : 'Concluída'} />
    </dl>
    <div className={styles.summaryBottom} data-testid="journey-summary-composition">
      <aside className={styles.summaryGoodWork}>
        <span className={styles.summaryTape} aria-hidden="true" />
        <StarburstIcon />
        <strong>Bom trabalho!</strong>
        <p>Cada rota te aproxima de descobrir novos caminhos.</p>
        <JourneyMascot src={JOURNEY_MASCOTS.summary} className={styles.summaryMascot} />
      </aside>
      <aside className={styles.summaryPostit}>
        <span className={styles.summaryTape} aria-hidden="true" />
        <TrophyIcon />
        <p>{post.performanceTitle}</p>
        <span>Continue assim e chegue ainda mais longe!</span>
      </aside>
      <aside className={styles.summaryProgress}>
        <span className={styles.summaryTape} aria-hidden="true" />
        <strong>Progresso</strong>
        <span className={styles.progressRing} style={{ '--progress': `${post.total > 0 ? (post.hits / post.total) * 100 : 0}%` } as CSSProperties}><b>{post.hits}/{post.total}</b></span>
        <small>acertos na jornada</small>
      </aside>
    </div>
  </div>

  if (post.perfect) return <div className={styles.postBody}>
    <strong className={styles.routePerfect}>Rota perfeita</strong>
    <p className={styles.postCopy}>Você reconheceu todas as cidades desta viagem.</p>
  </div>

  return <div className={styles.postBody}>
    <ul
      className={styles.missedList}
      ref={missedListRef}
      aria-label="Cidades erradas ou sem resposta"
      onWheel={(event) => event.preventDefault()}
      onTouchMove={(event) => event.preventDefault()}
    >
      {post.missedCities.map((city) => <li key={city.id} data-outcome={city.outcome}>
        <ResponsiveImage media={city.media} sizes="(max-width: 42rem) 15rem, 18rem" />
        <div className={styles.missedCopy}><strong className={styles.missedHeading}>{city.name}</strong><span className={styles.outcomeLabel}>{city.outcome === 'timeout' ? 'Sem resposta' : 'Erro'}</span><small className={styles.curiosityLabel}>Curiosidade</small><p>{city.curiosity}</p></div>
      </li>)}
    </ul>
  </div>
}

function JourneyMascot({ src, className }: Readonly<{
  src: Readonly<{ webp: string; png: string }>
  className?: string
}>) {
  return <picture aria-hidden="true">
    <source srcSet={src.webp} type="image/webp" />
    <img className={[styles.postMascot, className].filter(Boolean).join(' ')} src={src.png} alt="" draggable={false} data-journey-mascot />
  </picture>
}

function SummaryRow({ label, value }: Readonly<{ label: string; value: string }>) {
  return <div className={styles.summaryRow}><dt>{label}</dt><dd><span className={styles.summaryRibbon}>{value}</span></dd></div>
}

function PhotoCollage({ photos }: Readonly<{ photos: readonly JourneyRoundPhoto[] }>) {
  const positions = photoPositionsFor(photos.length)
  return <div className={styles.photoCollage} data-photo-count={photos.length} aria-label="Fotografias das cidades desta partida">
    {photos.map((photo, index) => {
      const position = positions[index % positions.length]!
      const style = { '--photo-x': position.x, '--photo-y': position.y, '--photo-angle': `${position.angle}deg` } as CSSProperties
      return <figure className={styles.photoPolaroid} key={`${photo.cityId}-${index}`} data-outcome={photo.outcome} style={style}>
        <ResponsiveImage media={photo.media} sizes="(max-width: 42rem) 7rem, 8rem" loading={index < 2 ? 'eager' : 'lazy'} fetchPriority={index === 0 ? 'high' : 'auto'} />
        <figcaption><strong>{photo.cityName}</strong><span>{outcomeLabel(photo.outcome)}</span></figcaption>
      </figure>
    })}
  </div>
}

function photoPositionsFor(count: number) {
  if (count === 3) return PHOTO_POSITIONS[3]
  if (count === 9) return PHOTO_POSITIONS[9]
  return PHOTO_POSITIONS[6]
}

function FeaturedPhoto({ photo }: Readonly<{ photo: JourneyRoundPhoto }>) {
  return <figure className={styles.featuredPhoto} data-outcome={photo.outcome}>
    <ResponsiveImage media={photo.media} sizes="(max-width: 42rem) 13rem, 17rem" loading="eager" fetchPriority="high" />
    <figcaption><strong>{photo.cityName}</strong><span>{outcomeLabel(photo.outcome)}</span></figcaption>
  </figure>
}

function outcomeLabel(outcome: JourneyOutcome): string {
  return outcome === 'correct' ? 'Acerto' : outcome === 'wrong' ? 'Erro' : 'Sem resposta'
}

function modeLabel(mode: 'classic' | 'challenge'): string {
  return mode === 'challenge' ? 'Desafio' : 'Clássico'
}

function formatSeconds(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  return `${Math.floor(safeSeconds / 60).toString().padStart(2, '0')}:${(safeSeconds % 60).toString().padStart(2, '0')}`
}
