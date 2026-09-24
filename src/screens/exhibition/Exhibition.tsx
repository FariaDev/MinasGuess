import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { BrandNavbarMark } from '../../brand/Brand'
import { loadContentManifest } from '../../content/content-manifest'
import { loadAttributionBundle } from '../../content/attribution-loader'
import { currentClueMedia, type ClueMedia } from '../../content/asset-loader'
import type { AttributionBundle, ContentCity, ContentManifest } from '../../content/schema'
import { AnswerOption, ClueFrame, ProgressTimer } from '../../design-system/Primitives'
import curiositySpeech from '../../design-system/CuriositySpeech.module.css'
import clueScene from '../ClueScene.module.css'
import { passportSealLabel } from '../passport-seal'
import quiz from '../Quiz.module.css'
import collection from '../Collection.module.css'
import result from '../ResultCarimbo.module.css'
import styles from './Exhibition.module.css'
import { ExhibitionQr } from './ExhibitionQr'

const scenes = [
  { kind: 'intro', cityId: 'aiuruoca', image: 0, seconds: 8, label: 'Toda cidade deixa pistas', round: 0 },
  { kind: 'question', cityId: 'capitolio', image: 0, seconds: 12, label: 'Primeiro palpite', round: 1 },
  { kind: 'reveal', cityId: 'capitolio', image: 0, seconds: 9, label: 'Primeira descoberta', round: 1 },
  { kind: 'question', cityId: 'varginha', image: 1, seconds: 12, label: 'Mais uma pista', round: 2 },
  { kind: 'reveal', cityId: 'varginha', image: 1, seconds: 9, label: 'Outra descoberta', round: 2 },
  { kind: 'result', cityId: 'pocos-de-caldas', image: 0, seconds: 12, label: 'Resultado da viagem', round: 0 },
  { kind: 'collection', cityId: 'pocos-de-caldas', image: 0, seconds: 10, label: 'Seu álbum de Minas', round: 0 },
  { kind: 'invite', cityId: 'aiuruoca', image: 0, seconds: 12, label: 'Sua vez de jogar', round: 0 },
] as const
const stampIds = ['capitolio', 'varginha', 'pocos-de-caldas', 'aiuruoca', 'caxambu', 'goncalves']
const photographChoices = stampIds.map(cityId => ({ cityId, image: cityId === 'varginha' ? 1 : 0 }))

export default function Exhibition() {
  const [data, setData] = useState<{ content: ContentManifest; credits: AttributionBundle } | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    Promise.all([loadContentManifest(), loadAttributionBundle()]).then(([content, credits]) => {
      if (active) setData({ content, credits })
    }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [])
  if (!data) return <main className={styles.loading}>
    <div role="status">
      <h1>{failed ? 'Não foi possível preparar a exposição.' : 'Preparando as paisagens…'}</h1>
      {failed && <button onClick={() => window.location.reload()}>Tentar novamente</button>}
    </div>
    <ExhibitionQr />
  </main>
  return <ExhibitionLoop {...data} />
}

function ExhibitionLoop({ content, credits }: { content: ContentManifest; credits: AttributionBundle }) {
  const [position, setPosition] = useState({ index: 0, elapsed: 0 })
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [visible, setVisible] = useState(() => !document.hidden)
  const [focused, setFocused] = useState(false)
  const [loaded, setLoaded] = useState<ReadonlySet<string>>(() => new Set())
  const [broken, setBroken] = useState<ReadonlySet<string>>(() => new Set())
  const [fullscreen, setFullscreen] = useState(false)
  const [fullscreenError, setFullscreenError] = useState('')
  const scene = scenes[position.index]!
  const city = content.cities.find(item => item.id === scene.cityId)!
  const media = currentClueMedia(content, city.id, scene.image)
  const credit = credits.attributions.find(item => item.id === media.assetId)!
  const isQuestion = scene.kind === 'question'
  const isReveal = scene.kind === 'reveal'
  const isQuiz = isQuestion || isReveal
  const isResult = scene.kind === 'result'
  const hasPhoto = scene.kind !== 'collection' && !isResult
  const ready = hasPhoto
    ? loaded.has(media.assetId) || broken.has(media.assetId)
    : photographChoices.every(item => {
      const id = currentClueMedia(content, item.cityId, item.image).assetId
      return loaded.has(id) || broken.has(id)
    })
  const running = !paused && visible && !focused && ready
  const remainingMs = Math.max(0, scene.seconds * 1000 - position.elapsed)

  useEffect(() => {
    const visibility = () => setVisible(!document.hidden)
    const fullscreenChange = () => setFullscreen(Boolean(document.fullscreenElement))
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    const motionChange = () => { if (reduceMotion.matches) setPaused(true) }
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('fullscreenchange', fullscreenChange)
    reduceMotion.addEventListener('change', motionChange)
    const originalTitle = document.title
    document.title = 'MinasGuess · Exposição'
    return () => {
      document.title = originalTitle
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('fullscreenchange', fullscreenChange)
      reduceMotion.removeEventListener('change', motionChange)
    }
  }, [])

  useEffect(() => {
    if (!running) return
    let last = performance.now()
    const timer = window.setInterval(() => {
      const now = performance.now()
      const delta = now - last
      last = now
      setPosition(current => {
        const elapsed = current.elapsed + delta
        return elapsed >= scenes[current.index]!.seconds * 1000
          ? { index: (current.index + 1) % scenes.length, elapsed: 0 }
          : { ...current, elapsed }
      })
    }, 100)
    return () => window.clearInterval(timer)
  }, [running, position.index])

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return
      if (event.target instanceof HTMLElement && event.target.closest('button, a, input, select, textarea, [contenteditable]')) return
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault()
        const direction = event.key === 'ArrowRight' ? 1 : -1
        setPosition(current => ({ index: (current.index + direction + scenes.length) % scenes.length, elapsed: 0 }))
      }
      if (event.code === 'Space') { event.preventDefault(); setPaused(value => !value) }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  const go = (index: number) => setPosition({ index: (index + scenes.length) % scenes.length, elapsed: 0 })
  const toggleFullscreen = async () => {
    setFullscreenError('')
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
      else setFullscreenError('Use a opção Tela cheia do navegador.')
    } catch { setFullscreenError('Use a opção Tela cheia do navegador.') }
  }
  const markImage = (id: string, failed = false) => {
    const setter = failed ? setBroken : setLoaded
    setter(current => current.has(id) ? current : new Set([...current, id]))
  }
  const photo = <ExhibitionStill
    media={media}
    alt={isQuestion ? 'Fotografia do desafio: observe os detalhes e tente reconhecer a cidade.' : `${credit.landmark}, ${city.name}`}
    caption={isQuiz
      ? <span className={quiz.photoCaption}>
        <span>Foto real · pista única</span>
        <span className={quiz.photoMeta}>
          {isReveal
            ? <a href={credit.sourceUrl} target="_blank" rel="noreferrer">Fonte: {sourceNameFor(credit.sourceUrl)} · {credit.license.name}</a>
            : <span>Fonte: {sourceNameFor(credit.sourceUrl)} · {credit.license.name}</span>}
        </span>
      </span>
      : <span className={quiz.photoCaption}>
        <span>{credit.landmark} · {city.name}</span>
        <span className={quiz.photoMeta}>
          <a href={credit.sourceUrl} target="_blank" rel="noreferrer">{credit.author} · {credit.license.name}</a>
        </span>
      </span>}
    broken={broken.has(media.assetId)}
    curiosity={isReveal ? city.curiosity : null}
    onLoad={() => markImage(media.assetId)}
    onError={() => markImage(media.assetId, true)}
  />

  return <main className={`${quiz.screen} ${styles.exhibition}`} data-testid="exhibition" data-scene={scene.kind}>
    <header className={styles.header}>
      <a href="/" aria-label="Ir para o MinasGuess"><BrandNavbarMark /></a>
      <span className={styles.headerNote}>Um jogo. Muitos destinos.</span>
      <a className={styles.site} href="https://minasguess.com.br" target="_blank" rel="noreferrer">minasguess.com.br <span aria-hidden="true">↗</span></a>
    </header>

    <section
      className={`${styles.stage} ${isQuiz ? styles.quizStage : ''} ${isResult ? styles.resultStage : ''} ${scene.kind === 'collection' ? styles.albumStage : ''}`}
      aria-label={scene.label}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      {isQuiz ? <QuizBoard
        city={city}
        photo={photo}
        revealed={isReveal}
        round={scene.round}
        remainingMs={isReveal ? 0 : remainingMs}
      /> : null}
      {isResult ? <ResultBoard /> : null}
      {scene.kind === 'collection' ? <>
        <div className={styles.copy}>
          <h1>Cada acerto vira uma descoberta.</h1>
          <p className={styles.support}>Reconheça lugares, colecione carimbos e encontre o que fazer em cada parada.</p>
          <span className={styles.nextNote}>{content.cities.length} cidades para descobrir.</span>
        </div>
        <ol className={`${collection.stampGrid} ${styles.stamps}`} aria-label="Exemplos de carimbos do jogo">
          {stampIds.map((id, index) => {
            const stamp = content.cities.find(item => item.id === id)!
            const stampMedia = currentClueMedia(content, id, id === 'varginha' ? 1 : 0)
            return <li key={id} className={collection.stampFound} style={{ '--stamp-order': index } as CSSProperties}>
              <button type="button" tabIndex={-1} aria-label={`Carimbo de ${stamp.name}`}>
                <span className={styles.stampPhoto}>
                  <ExhibitionPhoto media={stampMedia} alt="" onLoad={() => markImage(stampMedia.assetId)} onError={() => markImage(stampMedia.assetId, true)} />
                </span>
                <span className={collection.stampIndex}>{String(index + 1).padStart(2, '0')}</span>
                <span className={collection.stampSeal}>{passportSealLabel(id, stamp.name)}</span>
                <strong className={collection.stampName}>{stamp.name}</strong>
                <small className={collection.stampMeta}>Abrir caderno</small>
              </button>
            </li>
          })}
        </ol>
      </> : null}
      {(scene.kind === 'intro' || scene.kind === 'invite') ? <>
        {photo}
        <div className={styles.copy} key={position.index}>
          <h1>{scene.kind === 'invite' ? 'Seu próximo destino começa num palpite.' : 'Toda cidade deixa pistas.'}</h1>
          <p className={styles.support}>{scene.kind === 'invite'
            ? 'Experimente aqui no estande ou abra no seu celular.'
            : 'Na paisagem, na arquitetura, naquele detalhe. Você reconhece?'}</p>
          {scene.kind === 'invite'
            ? <a className={styles.play} href="?screen=modes">Jogar agora <span aria-hidden="true">↗</span></a>
            : <span className={styles.nextNote}>Olhe a foto. Arrisque um palpite.</span>}
        </div>
      </> : null}
    </section>

    <footer className={styles.footer}>
      <ExhibitionQr />
      <div className={styles.progress} role="group" aria-label="Cenas da exposição">
        {scenes.map((item, index) => <button key={index} aria-label={`Cena ${index + 1}: ${item.label}`} aria-current={index === position.index ? 'step' : undefined} onClick={() => go(index)}>
          <span style={{ transform: `scaleX(${index < position.index ? 1 : index > position.index ? 0 : position.elapsed / (scene.seconds * 1000)})` }} />
        </button>)}
      </div>
      <div className={styles.controls} role="group" aria-label="Controles da exposição">
        <button aria-label="Cena anterior" onClick={() => go(position.index - 1)}>←</button>
        <button aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? 'Continuar' : 'Pausar'}</button>
        <button aria-label="Próxima cena" onClick={() => go(position.index + 1)}>→</button>
        <button onClick={() => void toggleFullscreen()}>{fullscreen ? 'Sair da tela cheia' : 'Tela cheia'}</button>
        <a href="?screen=credits" target="_blank" rel="noreferrer">Fontes</a>
      </div>
      {fullscreenError && <p className={styles.fullscreenError} role="status">{fullscreenError}</p>}
    </footer>
    <div hidden aria-hidden="true">{photographChoices.map(item => {
      const next = currentClueMedia(content, item.cityId, item.image)
      return <ExhibitionPhoto key={next.assetId} media={next} alt="" onLoad={() => markImage(next.assetId)} onError={() => markImage(next.assetId, true)} />
    })}</div>
  </main>
}

function QuizBoard({ city, photo, revealed, round, remainingMs }: {
  city: ContentCity
  photo: ReactNode
  revealed: boolean
  round: number
  remainingMs: number
}) {
  return <div className={`${quiz.screen} ${styles.quizBoard}`}>
    <header className={quiz.header}>
      <div className={quiz.routeIntro}>
        <div>
          <p className={quiz.kicker}>Modo Clássico</p>
          <p className={quiz.routeLabel}><span>Parada {round} de 6</span></p>
        </div>
      </div>
      <ProgressTimer label="Parada" round={round} total={6} time={formatCountdown(remainingMs)} />
    </header>
    <div className={quiz.board} data-testid="quiz-board">
      {photo}
      <section className={`${quiz.decisionCard} ${styles.decision}`} aria-label="Decisão da parada">
        <div className={quiz.questionBlock} data-revealed={revealed ? 'true' : undefined} data-kind={revealed ? 'correct' : undefined}>
          <div className={quiz.questionMeta}>
            <p className={quiz.questionLabel}>{revealed ? 'Acertou' : 'Escolha uma cidade'}</p>
            <strong className={quiz.scoreBadge}>100 pontos</strong>
          </div>
          <h1 className={quiz.question}>{revealed ? city.name : city.question}</h1>
          {revealed ? <p className={quiz.feedbackBody}>Você reconheceu {city.name}.</p> : null}
        </div>
        <div className={quiz.options} aria-label="Alternativas do desafio">
          {city.options.map((option, index) => {
            const optionIndex = index + 1
            const state = revealed && optionIndex === city.correctOptionIndex ? 'correct' : 'idle'
            return <AnswerOption key={option} index={optionIndex} state={state} disabled={revealed}>{option}</AnswerOption>
          })}
        </div>
      </section>
    </div>
  </div>
}

const RESULT_SCORE = 420
const SEAL_BURST_COUNT = 14
const SCORE_COUNTUP_DELAY_MS = 560
const SCORE_STEP_GAP_MS = 150
const SCORE_FIRST_CHANGE_MS = SCORE_COUNTUP_DELAY_MS + SCORE_STEP_GAP_MS
const SCORE_STEPS = [0, 0.18, 0.42, 0.78, 1] as const
const SEAL_TONES = [result.tone0, result.tone1, result.tone2, result.tone3] as const

function ResultBoard() {
  const shown = useSealCountUp(RESULT_SCORE)
  return <article className={`${result.variant} ${result.carimbo} ${styles.resultBoard}`} data-tone="victory" aria-label="Prévia do resultado oficial">
    <section className={result.stage}>
      <h1 className={result.runTitle}>Uma rota cheia de descobertas</h1>
      <div className={result.sealStage}>
        <div className={result.sealColumn}>
          <SealBurst />
          <div className={result.seal} role="img" aria-label={`Pontuação: ${RESULT_SCORE} pontos`}>
            <span>MINAS GERAIS</span>
            <strong key={shown} aria-hidden="true" data-testid="exhibition-score">{shown}</strong>
            <em>MG</em>
          </div>
        </div>
      </div>
      <p className={result.scoreNote}>4 de 6 cidades · sua viagem por Minas</p>
    </section>
  </article>
}

function SealBurst() {
  return <div className={result.celebration} aria-hidden="true" data-variant="carimbo" data-embedded="true">
    {Array.from({ length: SEAL_BURST_COUNT }, (_, index) => <i
      key={index}
      className={SEAL_TONES[index % SEAL_TONES.length]}
      style={{
        '--burst-top': '50%',
        '--burst-left': '50%',
        '--burst-angle': `${index * (360 / SEAL_BURST_COUNT) - 90}deg`,
        '--burst-distance': `${8 + (index % 4) * 1.4}rem`,
        '--burst-delay': `${SCORE_FIRST_CHANGE_MS + (index % 5) * 24}ms`,
        '--burst-duration': `${700 + (index % 4) * 55}ms`,
      } as CSSProperties}
    />)}
  </div>
}

function useSealCountUp(target: number): number {
  const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const [shown, setShown] = useState(reduced ? target : 0)
  useEffect(() => {
    if (reduced || typeof requestAnimationFrame !== 'function') {
      setShown(target)
      return
    }
    const values = [...new Set(SCORE_STEPS.map((ratio, index) => {
      if (index === 0) return 0
      if (index === SCORE_STEPS.length - 1) return target
      return Math.round(target * ratio / 10) * 10
    }))]
    const start = performance.now()
    let frame = 0
    let step = -1
    const tick = (now: number) => {
      const elapsed = now - start - SCORE_COUNTUP_DELAY_MS
      if (elapsed < 0) {
        frame = requestAnimationFrame(tick)
        return
      }
      const next = Math.min(values.length - 1, Math.floor(elapsed / SCORE_STEP_GAP_MS))
      if (next !== step) {
        step = next
        setShown(values[step]!)
      }
      if (step < values.length - 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [reduced, target])
  return shown
}

function ExhibitionStill({ media, alt, caption, broken, curiosity, onLoad, onError }: {
  media: ClueMedia
  alt: string
  caption: ReactNode
  broken: boolean
  curiosity: string | null
  onLoad: () => void
  onError: () => void
}) {
  return <ClueFrame className={quiz.photoFrame} caption={caption}>
    <div className={clueScene.scene} data-testid="clue-scene">
      {broken
        ? <p className={styles.photoFailure}>A paisagem não carregou. O próximo destino vem a seguir.</p>
        : <ExhibitionPhoto media={media} alt={alt} onLoad={onLoad} onError={onError} />}
    </div>
    {curiosity ? <ExhibitionCuriosity curiosity={curiosity} /> : null}
  </ClueFrame>
}

function ExhibitionCuriosity({ curiosity }: { curiosity: string }) {
  return <div className={quiz.photoCuriosity} data-testid="quiz-photo-note">
    <div className={`${curiositySpeech.root} ${curiositySpeech.mascotEnd} ${quiz.photoCuriositySpeech} ${styles.curiosityNoMascot}`}>
      <div className={curiositySpeech.bubble}>
        <strong className={curiositySpeech.label}>Curiosidade</strong>
        <p className={curiositySpeech.body}>
          <span className={quiz.photoCuriosityText}>{curiosity}</span>
        </p>
      </div>
    </div>
  </div>
}

function largestSource(media: ClueMedia, type: ClueMedia['sources'][number]['type']) {
  return [...media.sources.filter(source => source.type === type)].sort((first, second) => second.width - first.width)[0]
}

function ExhibitionPhoto({ media, alt, onLoad, onError }: {
  media: ClueMedia
  alt: string
  onLoad: () => void
  onError: () => void
}) {
  const avif = largestSource(media, 'image/avif')
  const webp = largestSource(media, 'image/webp')
  return <picture>
    {avif ? <source type="image/avif" srcSet={avif.src} /> : null}
    {webp ? <source type="image/webp" srcSet={webp.src} /> : null}
    <img
      alt={alt}
      decoding="async"
      fetchPriority="high"
      height={media.height}
      loading="eager"
      onError={onError}
      onLoad={onLoad}
      src={media.fallback}
      width={media.width}
    />
  </picture>
}

function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1_000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function sourceNameFor(sourceUrl: string): string {
  const hostname = new URL(sourceUrl).hostname.replace(/^www\./, '')
  if (hostname.endsWith('wikimedia.org')) return 'Wikimedia Commons'
  if (hostname.endsWith('flickr.com')) return 'Flickr'
  return hostname
}
