import { useEffect, useRef, useState } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import type { FetimonId } from '../collectibles/catalog'
import attributionBundleJson from '../content/generated/attributions.json'
import { attributionBundleSchema, type ContentCity, type ContentManifest } from '../content/schema'
import { currentClueMedia } from '../content/asset-loader'
import { currentCity } from '../game-core'
import { ActionButton, AnswerOption, ClueFrame, FeedbackPanel, ProgressTimer } from '../design-system/Primitives'
import primitiveStyles from '../design-system/Primitives.module.css'
import styles from './Quiz.module.css'
import { ClueScene } from './ClueScene'
import { ImageViewer, type ImageCredit } from './ImageViewer'
import { pickFeedbackCopy } from './quiz-feedback-copy'
import { pickRareLineReveal } from './quiz-rare-line'
import type { RoundState } from './types'

const attributionBundle = attributionBundleSchema.parse(attributionBundleJson)

export function Quiz({ content, state, foundFetimonIds, onDiscoverFetimon, onRareLineHeard, onAnswer, onHint, onNavigateImage, onContinue, onHome }: Readonly<{
  content: ContentManifest
  state: RoundState
  foundFetimonIds: readonly FetimonId[]
  onDiscoverFetimon: (id: FetimonId) => void
  onRareLineHeard?: (cityId: string) => void
  onAnswer: (optionIndex: number) => void
  onHint: () => void
  onNavigateImage: (direction: -1 | 1) => void
  onContinue: () => void
  onHome: () => void
}>) {
  const city = currentCity(state, content)
  const isChallenge = state.mode === 'challenge'
  const answered = state.phase === 'answered-feedback'
  const clueIndex = isChallenge ? 0 : state.imageIndex
  const media = currentClueMedia(content, city.id, clueIndex)
  const attribution = attributionFor(city.imageIds[clueIndex]!)
  const imageCredit: ImageCredit = {
    sourceName: sourceNameFor(attribution.sourceUrl),
    licenseName: attribution.license.name,
    licenseUrl: attribution.license.url,
    sourceUrl: attribution.sourceUrl,
  }
  const continueReady = answered && state.nowMs >= state.continueAvailableAtMs
  const selectedOptionIndex = answered ? state.selectedOptionIndex : null
  const feedbackState = answered ? state : null
  const feedbackKind = feedbackState
    ? feedbackState.outcome === true ? 'correct' : feedbackState.outcome === false ? 'wrong' : 'timeout'
    : null
  const feedbackCopy = feedbackKind
    ? pickFeedbackCopy({
      outcome: feedbackKind,
      cityId: city.id,
      roundIndex: state.roundIndex,
      cityName: city.name,
      points: Math.max(0, 100 - state.roundPenalty),
    })
    : null
  const feedbackTitle = feedbackCopy?.title ?? null
  const feedbackBody = feedbackCopy?.body ?? null
  const rareLine = feedbackKind
    ? pickRareLineReveal({
      cityId: city.id,
      roundIndex: state.roundIndex,
      outcome: feedbackKind,
    })
    : null
  const feedbackIcon = feedbackState
    ? feedbackState.outcome === true ? '✓' : feedbackState.outcome === false ? '×' : '◷'
    : ''
  const visibleHint = state.hintIndex > 0 ? city.hints[state.hintIndex - 1] : null
  const isFinalRound = state.roundIndex === state.cityOrder.length - 1
  const [hintSheetOpen, setHintSheetOpen] = useState(false)
  const [imageViewerOpen, setImageViewerOpen] = useState(false)
  const [decisionHeight, setDecisionHeight] = useState<number | null>(null)
  const [answerSettling, setAnswerSettling] = useState(false)
  const decisionCardRef = useRef<HTMLElement>(null)
  const feedbackRef = useRef<HTMLDivElement>(null)
  const continuationRef = useRef<HTMLDivElement>(null)
  const imageViewerTriggerRef = useRef<HTMLButtonElement>(null)
  const hintCloseRef = useRef<HTMLButtonElement>(null)
  const settleTimerRef = useRef<number | null>(null)

  useEffect(() => () => {
    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current)
  }, [])

  useEffect(() => {
    if (!hintSheetOpen) return
    hintCloseRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setHintSheetOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hintSheetOpen])

  const rareLineReportKeyRef = useRef<string | null>(null)
  useEffect(() => {
    if (!rareLine || !answered || answerSettling) return
    const key = `${city.id}:${state.roundIndex}:${feedbackKind}`
    if (rareLineReportKeyRef.current === key) return
    rareLineReportKeyRef.current = key
    onRareLineHeard?.(city.id)
  }, [answerSettling, answered, city.id, feedbackKind, onRareLineHeard, rareLine, state.roundIndex])

  useEffect(() => {
    if (!answered || answerSettling) return
    const feedback = feedbackRef.current
    const continuation = continuationRef.current
    if (!feedback) return

    const frame = window.requestAnimationFrame(() => {
      const feedbackRect = feedback.getBoundingClientRect()
      const continuationRect = continuation?.getBoundingClientRect()
      const feedbackOutside = feedbackRect.top < 0 || feedbackRect.bottom > window.innerHeight
      const continuationOutside = Boolean(continuationRect && (continuationRect.top < 0 || continuationRect.bottom > window.innerHeight))

      if (feedbackOutside || continuationOutside) {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const target = continuationOutside && continuation ? continuation : feedback
        target.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
      }
    })

    return () => window.cancelAnimationFrame(frame)
  }, [answered, answerSettling])

  const submitAnswer = (optionIndex: number) => {
    const currentHeight = decisionCardRef.current?.getBoundingClientRect().height
    if (currentHeight) setDecisionHeight(currentHeight)
    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current)
    setAnswerSettling(true)
    settleTimerRef.current = window.setTimeout(() => setAnswerSettling(false), 160)
    onAnswer(optionIndex)
  }

  const useHint = () => {
    onHint()
    setHintSheetOpen(true)
  }

  const closeImageViewer = () => {
    setImageViewerOpen(false)
    window.requestAnimationFrame(() => imageViewerTriggerRef.current?.focus())
  }

  return <section
    className={styles.screen}
    aria-labelledby="quiz-title"
    data-testid="quiz-screen"
    data-mode={state.mode}
    data-phase={state.phase}
    data-correct-option={city.correctOptionIndex}
    data-round-remaining-ms={state.roundRemainingMs}
    data-total-remaining-ms={state.totalRemainingMs ?? ''}
  >
    <header className={styles.header} data-testid="quiz-header">
      <div className={styles.routeIntro}>
        <button className={styles.brand} onClick={onHome} aria-label="Ir para Home do MinasGuess"><BrandNavbarMark /></button>
        <div><p className={styles.kicker}>{isChallenge ? 'Modo Desafio' : 'Modo Clássico'}</p>
        <p className={styles.routeLabel}><span data-testid="quiz-round-label">Rodada {state.roundIndex + 1} de {state.cityOrder.length}</span></p></div>
      </div>
      <ProgressTimer
        label="Rodada"
        round={state.roundIndex + 1}
        total={state.cityOrder.length}
        time={formatCountdown(state.roundRemainingMs)}
        secondaryLabel={isChallenge ? 'Tempo total' : undefined}
        secondaryTime={isChallenge ? formatCountdown(state.totalRemainingMs ?? 0) : undefined}
      />
    </header>

    <div className={styles.board} data-testid="quiz-board">
      <ClueFrame
        className={styles.photoFrame}
        caption={<span className={styles.photoCaption}>
          <span>{isChallenge ? 'Foto real · pista única' : `Foto real · pista ${state.imageIndex + 1} de ${city.imageIds.length}`}</span>
          {answered
            ? <a data-testid="quiz-image-credit" href={attribution.sourceUrl} rel="noreferrer" target="_blank">Fonte: {sourceNameFor(attribution.sourceUrl)} · {attribution.license.name}</a>
            : <span data-testid="quiz-image-credit">Fonte: {sourceNameFor(attribution.sourceUrl)} · {attribution.license.name}</span>}
        </span>}
        controls={!isChallenge && city.imageIds.length > 1 ? city.imageIds.map((imageId, index) => <button
          aria-label={`Mostrar pista ${index + 1}`}
          aria-pressed={state.imageIndex === index}
          data-testid={index === 0 ? 'clue-nav-previous' : index === 1 ? 'clue-nav-next' : `clue-nav-${index + 1}`}
          disabled={answered}
          key={imageId}
          onClick={() => { if (index !== state.imageIndex) onNavigateImage(index > state.imageIndex ? 1 : -1) }}
        >{index + 1}</button>) : undefined}
      >
        <ClueScene
          media={media}
          objectPosition={objectPositionFor(city)}
          sizes="(max-width: 62rem) 100vw, 70vw"
          loading="eager"
          fetchPriority="high"
          collectiblesEnabled={!isChallenge}
          foundFetimonIds={foundFetimonIds}
          onDiscoverFetimon={onDiscoverFetimon}
          onAfterKeyboardDiscover={() => imageViewerTriggerRef.current?.focus()}
        />
        <button className={styles.expandImageButton} data-testid="quiz-expand-image" onClick={() => setImageViewerOpen(true)} ref={imageViewerTriggerRef}>Ampliar imagem</button>
        {feedbackState && !answerSettling ? <aside className={styles.photoNote} aria-hidden="true" data-testid="quiz-photo-note">
          <span>Nota sobre a fotografia</span>
          <p data-note={city.curiosity} />
          <small>{city.name} · rodada {state.roundIndex + 1}</small>
        </aside> : null}
      </ClueFrame>

      <section
        className={styles.decisionCard}
        aria-label="Decisão da rodada"
        data-testid="quiz-decision-card"
        data-settling={answered && answerSettling ? 'true' : undefined}
        ref={decisionCardRef}
        style={answered && decisionHeight ? { minHeight: decisionHeight, height: answerSettling ? decisionHeight : undefined } : undefined}
      >
        <div className={styles.decisionTopline} data-testid="quiz-round-meta">
          <span>Rodada {String(state.roundIndex + 1).padStart(2, '0')}</span>
          <strong>{Math.max(0, 100 - state.roundPenalty)} pontos</strong>
        </div>

        <div className={styles.questionBlock}>
          <p className={styles.questionLabel}>Escolha uma cidade</p>
          <h1 className={styles.question} id="quiz-title" data-testid="quiz-question">{city.question}</h1>
        </div>

        {isChallenge ? <p className={styles.modeNote} data-testid="quiz-mode-note"><strong>Sem dicas</strong><span>Uma pista · bônus por tempo restante</span></p> : <div className={styles.hintRow} data-testid="quiz-hint-row">
          <p className={styles.hintSummary}>{visibleHint ? `Dica ${state.hintIndex} usada · −${state.roundPenalty} pontos` : 'Cada dica custa 25 pontos.'}</p>
          <div className={styles.hintActions}>
            {visibleHint ? <button className={`${styles.hintButton} ${styles.viewHintButton}`} onClick={() => setHintSheetOpen(true)}>Dica {state.hintIndex} · −{state.roundPenalty} pontos</button> : null}
            <button className={styles.hintButton} onClick={useHint} disabled={answered || state.hintIndex >= city.hints.length} data-testid="quiz-hint-button">{state.hintIndex >= city.hints.length ? 'Dicas usadas' : visibleHint ? 'Usar próxima dica' : 'Usar dica'}</button>
          </div>
        </div>}

        {hintSheetOpen && visibleHint && !answered ? <aside className={styles.hintSheet} role="dialog" aria-modal="true" aria-labelledby="hint-sheet-title">
          <div className={styles.hintSheetHandle} aria-hidden="true" />
          <span>Dica {state.hintIndex} · −{state.roundPenalty} pontos</span>
          <h2 id="hint-sheet-title">Dica da rodada</h2>
          <p>{visibleHint}</p>
          <div><button ref={hintCloseRef} type="button" onClick={() => setHintSheetOpen(false)}>Fechar dica</button>{state.hintIndex < city.hints.length ? <button type="button" onClick={useHint}>Usar próxima · −25</button> : null}</div>
        </aside> : null}

        <div className={styles.options} aria-label="Alternativas de cidade" data-testid="quiz-options">
          {city.options.map((option, index) => {
            const optionIndex = index + 1
            const optionState = answered && optionIndex === city.correctOptionIndex ? 'correct' : answered && optionIndex === selectedOptionIndex ? 'wrong' : 'idle'
            return <AnswerOption key={option} index={optionIndex} state={optionState} disabled={answered} onClick={() => submitAnswer(optionIndex)}>{option}</AnswerOption>
          })}
        </div>

        {feedbackKind && feedbackTitle && feedbackBody && !answerSettling ? <div className={styles.feedback} data-testid="quiz-feedback" ref={feedbackRef}>
          <FeedbackPanel kind={feedbackKind}>
            <strong data-testid="quiz-feedback-title"><span aria-hidden="true">{feedbackIcon}</span> {feedbackTitle}</strong>
            <p data-testid="quiz-feedback-body">{feedbackBody}</p>
            <p className={primitiveStyles.feedbackCuriosity}><strong>Curiosidade</strong> {city.curiosity}</p>
            {rareLine ? <p className={primitiveStyles.feedbackCuriosity} data-testid="quiz-rare-line"><strong>Fala da estrada</strong> {rareLine}</p> : null}
          </FeedbackPanel>
        </div> : null}

        {answered && !answerSettling ? <div className={styles.continuation} data-testid="quiz-continuation" ref={continuationRef}>
          <ActionButton onClick={onContinue} disabled={!continueReady} data-testid="quiz-continue">
            {continueReady ? (isFinalRound ? 'Ver resultado' : 'Próxima rodada') : 'Próxima parada em instantes'}
          </ActionButton>
          {!continueReady ? <p className={styles.continueStatus} role="status" data-testid="quiz-continue-status">Resposta registrada. A próxima parada será liberada em instantes.</p> : null}
        </div> : !answered ? <p className={styles.neutralStatus} role="status" data-testid="quiz-neutral-status">Escolha uma cidade para responder.</p> : null}
      </section>
    </div>

    {imageViewerOpen ? <ImageViewer
      media={media}
      credit={imageCredit}
      revealSource={answered}
      collectiblesEnabled={!isChallenge}
      foundFetimonIds={foundFetimonIds}
      onDiscoverFetimon={onDiscoverFetimon}
      onClose={closeImageViewer}
    /> : null}
  </section>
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

function attributionFor(id: string) {
  const attribution = attributionBundle.attributions.find((candidate) => candidate.id === id)
  if (!attribution) throw new Error(`Missing image attribution: ${id}`)
  return attribution
}

function objectPositionFor(city: ContentCity): string {
  return city.id === 'maria-da-fe' ? '56% 44%' : '50% 50%'
}
