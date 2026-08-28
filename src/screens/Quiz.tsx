import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { BrandNavbarMark } from '../brand/Brand'
import type { FetimonId } from '../collectibles/catalog'
import type { DiscoverFetimon, FetimonDiscoveryFeedback, UnlockedSecretFeedback } from '../collectibles/fetimon-feedback'
import { resolveFetimonSpawn } from '../collectibles/fetimon-spawn'
import attributionPreviewBundleJson from '../content/generated/attribution-previews.json'
import type { ContentCity, ContentManifest } from '../content/schema'
import type { CityTravelIntent, TravelIntent } from '../persistence/travel-intent'
import { currentClueMedia } from '../content/asset-loader'
import { currentCity, thematicRouteForCityPool } from '../game-core'
import { CuriositySpeech } from '../design-system/CuriositySpeech'
import { ActionButton, AnswerOption, ClueFrame, ProgressTimer } from '../design-system/Primitives'
import styles from './Quiz.module.css'
import { ClueScene } from './ClueScene'
import { ImageViewer, type ImageCredit } from './ImageViewer'
import { cityLearnMoreUrl, cityPlanningUrl, PLANNING_ACCESS_WARNING, PLANNING_LINK_LABEL } from '../util/external-links'
import { pickFeedbackCopy } from './quiz-feedback-copy'
import { pickRareLineReveal } from './quiz-rare-line'
import type { RoundState } from './types'
import { TravelIntentControls } from './TravelIntentControls'
import type { QuizTourismPrototypeRoute } from './quiz-tourism-prototype/QuizTourismPrototype'

type AttributionPreview = Readonly<{
  sourceUrl: string
  licenseName: string
  licenseUrl: string | null
}>

// This JSON is generated and checked by the content pipeline. Quiz only needs
// these three fields; full editorial records stay lazy in Credits/Caderno.
const attributionBundle = attributionPreviewBundleJson as Readonly<Record<string, AttributionPreview>>

const LazyQuizTourismPrototype = import.meta.env.DEV
  ? lazy(async () => ({
    default: (await import('./quiz-tourism-prototype/QuizTourismPrototype')).QuizTourismPrototype,
  }))
  : null

export function Quiz({ content, state, tourismPrototype = null, travelIntent = {}, interactionLocked = false, hintGiftToken = 0, onTravelIntentChange, onDiscoverFetimon, onRareLineHeard, onAnswer, onHint, onNavigateImage, onContinue, onHome }: Readonly<{
  content: ContentManifest
  state: RoundState
  tourismPrototype?: QuizTourismPrototypeRoute | null
  travelIntent?: Readonly<Record<string, TravelIntent>>
  /** True when the Fetimon on the current image was already caught this match (hide until the round advances). */
  interactionLocked?: boolean
  /** Increments when a Fetimon gifts a free hint; opens the hint sheet. */
  hintGiftToken?: number
  onTravelIntentChange?: (cityId: string, intent: CityTravelIntent | null) => void
  onDiscoverFetimon: DiscoverFetimon
  onRareLineHeard?: (cityId: string) => readonly UnlockedSecretFeedback[]
  onAnswer: (optionIndex: number) => void
  onHint: () => void
  onNavigateImage: (direction: -1 | 1) => void
  onContinue: () => void
  onHome: () => void
}>) {
  const city = currentCity(state, content)
  const isChallenge = state.mode === 'challenge'
  const thematicRoute = thematicRouteForCityPool(state.cityPool)
  const maxHints = Math.min(state.rules.maxHints, city.hints.length)
  const maxImages = Math.min(state.rules.maxImages, city.imageIds.length)
  const allowHints = maxHints > 0
  const allowImageNav = maxImages > 1
  const showTotalTimer = state.totalRemainingMs !== null
  const answered = state.phase === 'answered-feedback'
  const freeHintFromFetimon = state.fetimonFreeHintUsed
  const clueIndex = allowImageNav ? Math.min(state.imageIndex, maxImages - 1) : 0
  const media = currentClueMedia(content, city.id, clueIndex)
  const fetimonPlacement = resolveFetimonSpawn({
    enabled: !isChallenge,
    cityId: city.id,
    roundIndex: state.roundIndex,
    imageId: media.assetId,
  })
  const attribution = attributionFor(city.imageIds[clueIndex]!)
  const imageCredit: ImageCredit = {
    sourceName: sourceNameFor(attribution.sourceUrl),
    licenseName: attribution.licenseName,
    licenseUrl: attribution.licenseUrl,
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
  const roundPoints = feedbackKind === 'correct' || feedbackKind === null
    ? Math.max(0, 100 - state.roundPenalty)
    : 0
  const visibleHint = state.hintIndex > 0 ? city.hints[state.hintIndex - 1] : null
  const isFinalRound = state.roundIndex === state.cityOrder.length - 1
  const [hintSheetOpen, setHintSheetOpen] = useState(false)
  const [imageViewerOpen, setImageViewerOpen] = useState(false)
  const [fetimonGiftState, setFetimonGiftState] = useState<Readonly<{
    roundIndex: number
    feedback: FetimonDiscoveryFeedback
  }> | null>(null)
  const [rareLineSecretState, setRareLineSecretState] = useState<Readonly<{
    roundIndex: number
    secrets: readonly UnlockedSecretFeedback[]
  }> | null>(null)
  const fetimonGiftFeedback = fetimonGiftState?.roundIndex === state.roundIndex ? fetimonGiftState.feedback : null
  const rareLineSecrets = rareLineSecretState?.roundIndex === state.roundIndex ? rareLineSecretState.secrets : []
  const [decisionHeight, setDecisionHeight] = useState<number | null>(null)
  const [answerSettling, setAnswerSettling] = useState(false)
  const [tourismTransitionOpen, setTourismTransitionOpen] = useState(false)
  const decisionCardRef = useRef<HTMLElement>(null)
  const feedbackRef = useRef<HTMLDivElement>(null)
  const continuationRef = useRef<HTMLDivElement>(null)
  const imageViewerTriggerRef = useRef<HTMLButtonElement>(null)
  const hintCloseRef = useRef<HTMLButtonElement>(null)
  const hintActionRef = useRef<HTMLButtonElement>(null)
  const hintViewRef = useRef<HTMLButtonElement>(null)
  const hintReturnFocusRef = useRef<HTMLButtonElement | null>(null)
  const settleTimerRef = useRef<number | null>(null)

  const closeHintSheet = () => {
    setHintSheetOpen(false)
    window.requestAnimationFrame(() => hintReturnFocusRef.current?.focus())
  }

  useEffect(() => () => {
    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current)
  }, [])

  useEffect(() => {
    if (!hintSheetOpen) return
    hintCloseRef.current?.focus()
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeHintSheet()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [hintSheetOpen])

  const previousHintGiftTokenRef = useRef(hintGiftToken)
  useEffect(() => {
    // Only open when a new gift arrives (token increases), never on reset/home.
    if (hintGiftToken <= previousHintGiftTokenRef.current) {
      previousHintGiftTokenRef.current = hintGiftToken
      return
    }
    previousHintGiftTokenRef.current = hintGiftToken
    setImageViewerOpen(false)
    setHintSheetOpen(true)
  }, [hintGiftToken])

  const rareLineReportKeyRef = useRef<string | null>(null)
  useEffect(() => {
    if (!rareLine || !answered || answerSettling) return
    const key = `${city.id}:${state.roundIndex}:${feedbackKind}`
    if (rareLineReportKeyRef.current === key) return
    rareLineReportKeyRef.current = key
    setRareLineSecretState({
      roundIndex: state.roundIndex,
      secrets: onRareLineHeard?.(city.id) ?? [],
    })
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
      const continuationOutside = !window.matchMedia?.('(min-width: 62rem)').matches
        && Boolean(continuationRect && (continuationRect.top < 0 || continuationRect.bottom > window.innerHeight))

      if (feedbackOutside || continuationOutside) {
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        const target = continuationOutside && continuation ? continuation : feedback
        target.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' })
      }
    })

    return () => window.cancelAnimationFrame(frame)
  }, [answered, answerSettling])

  const submitAnswer = useCallback((optionIndex: number) => {
    const currentHeight = decisionCardRef.current?.getBoundingClientRect().height
    if (currentHeight) setDecisionHeight(currentHeight)
    if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current)
    setAnswerSettling(true)
    settleTimerRef.current = window.setTimeout(() => setAnswerSettling(false), 160)
    onAnswer(optionIndex)
  }, [onAnswer])

  const triggerHint = useCallback(() => {
    if (!hintSheetOpen) hintReturnFocusRef.current = hintActionRef.current
    onHint()
    setHintSheetOpen(true)
  }, [hintSheetOpen, onHint])

  useEffect(() => {
    if (!tourismPrototype) return
    const url = new URL(window.location.href)
    if (url.searchParams.get('variant') === tourismPrototype.variant) return
    url.searchParams.set('variant', tourismPrototype.variant)
    window.history.replaceState(window.history.state, '', `${url.search}${url.hash}`)
  }, [tourismPrototype])

  const finishTourismTransition = useCallback(() => {
    setTourismTransitionOpen(false)
    onContinue()
  }, [onContinue])

  const requestContinue = useCallback(() => {
    if (!continueReady || tourismTransitionOpen) return
    if (tourismPrototype && !isFinalRound) {
      setTourismTransitionOpen(true)
      return
    }
    onContinue()
  }, [continueReady, isFinalRound, onContinue, tourismPrototype, tourismTransitionOpen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      if (answerSettling || hintSheetOpen || imageViewerOpen || tourismTransitionOpen) return
      if (isEditableTarget(event.target)) return

      if (answered) {
        if (event.key === 'Enter' && continueReady && !isInteractiveTarget(event.target)) {
          event.preventDefault()
          requestContinue()
        }
        return
      }

      if (/^[1-4]$/.test(event.key)) {
        const optionIndex = Number(event.key)
        if (optionIndex <= city.options.length) {
          event.preventDefault()
          submitAnswer(optionIndex)
        }
        return
      }

      if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && allowImageNav) {
        event.preventDefault()
        onNavigateImage(event.key === 'ArrowRight' ? 1 : -1)
        return
      }

      if (event.key.toLowerCase() === 'h' && allowHints && state.hintIndex < maxHints) {
        event.preventDefault()
        triggerHint()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [allowHints, allowImageNav, answered, answerSettling, city.options.length, continueReady, hintSheetOpen, imageViewerOpen, maxHints, onNavigateImage, requestContinue, state.hintIndex, submitAnswer, tourismTransitionOpen, triggerHint])

  const openHintSheet = () => {
    hintReturnFocusRef.current = hintViewRef.current
    setHintSheetOpen(true)
  }

  const closeImageViewer = () => {
    setImageViewerOpen(false)
    window.requestAnimationFrame(() => imageViewerTriggerRef.current?.focus())
  }

  const discoverFetimon = (id: FetimonId) => {
    const feedback = onDiscoverFetimon(id)
    if (feedback?.freeHint) setFetimonGiftState({ roundIndex: state.roundIndex, feedback })
    return feedback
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
        <div><p className={styles.kicker}>{thematicRoute
          ? `Rota ${thematicRoute.label} · ${isChallenge ? 'Desafio' : 'Clássico'}`
          : isChallenge ? 'Modo Desafio' : 'Modo Clássico'}</p>
        <p className={styles.routeLabel}><span data-testid="quiz-round-label">Parada {state.roundIndex + 1} de {state.cityOrder.length}</span></p></div>
      </div>
      <ProgressTimer
        label="Parada"
        round={state.roundIndex + 1}
        total={state.cityOrder.length}
        time={formatCountdown(state.roundRemainingMs)}
        secondaryLabel={showTotalTimer ? 'Tempo total' : undefined}
        secondaryTime={showTotalTimer ? formatCountdown(state.totalRemainingMs ?? 0) : undefined}
      />
    </header>

    <div className={styles.board} data-testid="quiz-board">
      <ClueFrame
        className={styles.photoFrame}
        caption={<span className={styles.photoCaption}>
          <span>{allowImageNav ? `Foto real · pista ${clueIndex + 1} de ${maxImages}` : 'Foto real · pista única'}</span>
          <span className={styles.photoMeta}>
            {answered
              ? <a data-testid="quiz-image-credit" href={attribution.sourceUrl} rel="noreferrer" target="_blank">Fonte: {sourceNameFor(attribution.sourceUrl)} · {attribution.licenseName}</a>
              : <span data-testid="quiz-image-credit">Fonte: {sourceNameFor(attribution.sourceUrl)} · {attribution.licenseName}</span>}
            {answered ? <a
              className={styles.learnMoreLink}
              data-testid="quiz-learn-more"
              href={cityLearnMoreUrl(city.name)}
              rel="noreferrer"
              target="_blank"
            >Saiba mais</a> : null}
          </span>
        </span>}
        controls={allowImageNav ? city.imageIds.slice(0, maxImages).map((imageId, index) => <button
          aria-label={`Mostrar pista ${index + 1}`}
          aria-keyshortcuts={index === 0 ? 'ArrowLeft' : index === 1 ? 'ArrowRight' : undefined}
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
          placement={fetimonPlacement}
          interactionLocked={interactionLocked}
          onDiscoverFetimon={discoverFetimon}
          onAfterKeyboardDiscover={() => imageViewerTriggerRef.current?.focus()}
        />
        {/* Expand first in paint order; curiosity sits bottom-right and must not cover the control. */}
        <button
          className={styles.expandImageButton}
          data-testid="quiz-expand-image"
          onClick={() => setImageViewerOpen(true)}
          ref={imageViewerTriggerRef}
          type="button"
        >
          Ampliar imagem
        </button>
        {feedbackState && !answerSettling ? <div className={styles.photoCuriosity} data-testid="quiz-photo-note">
          <CuriositySpeech className={styles.photoCuriositySpeech} mascotSide="end" tone={feedbackKind ?? 'note'}>
            <span data-note={city.curiosity}>{city.curiosity}</span>
          </CuriositySpeech>
        </div> : null}
      </ClueFrame>

      <section
        className={styles.decisionCard}
        aria-label="Decisão da parada"
        data-testid="quiz-decision-card"
        data-settling={answered && answerSettling ? 'true' : undefined}
        ref={decisionCardRef}
        style={answered && decisionHeight
          ? {
            // Preserve the pre-answer footprint, then grow within the board when
            // the richer tourism reveal needs room.
            minHeight: decisionHeight,
            overflow: answerSettling ? 'hidden' : undefined,
          }
          : undefined}
      >
        <div
          className={styles.questionBlock}
          data-revealed={answered ? 'true' : undefined}
          data-kind={feedbackKind ?? undefined}
          data-testid={answered ? 'quiz-feedback' : undefined}
          role={answered ? 'status' : undefined}
          aria-live={answered ? 'polite' : undefined}
          aria-atomic={answered ? 'true' : undefined}
          ref={feedbackRef}
        >
          <div className={styles.questionMeta} data-testid="quiz-round-meta">
            <p
              className={styles.questionLabel}
              data-testid={answered && feedbackTitle ? 'quiz-feedback-title' : undefined}
            >{answered && feedbackTitle ? feedbackTitle : 'Escolha uma cidade'}</p>
            <strong className={styles.scoreBadge}>{roundPoints} pontos</strong>
          </div>
          <h1 className={styles.question} id="quiz-title" data-testid="quiz-question">
            {answered ? city.name : city.question}
          </h1>
          {answered && feedbackBody ? <p className={styles.feedbackBody} data-testid="quiz-feedback-body">{feedbackBody}</p> : null}
        </div>

        {!allowHints ? <p className={styles.modeNote} data-testid="quiz-mode-note"><strong>Sem dicas</strong><span>{allowImageNav ? 'Sem dicas nesta rota' : 'Uma pista · bônus por tempo restante'}</span></p> : <div className={styles.hintRow} data-testid="quiz-hint-row">
          <p className={styles.hintSummary}>{visibleHint
            ? freeHintFromFetimon && state.roundPenalty === 0
              ? 'Dica do Fetimon · grátis'
              : freeHintFromFetimon
                ? `Dica ${state.hintIndex} · inclui dica grátis do Fetimon · −${state.roundPenalty} pontos`
                : `Dica ${state.hintIndex} usada · −${state.roundPenalty} pontos`
            : 'Cada dica custa 25 pontos.'}</p>
          <div className={styles.hintActions}>
            {visibleHint ? <button className={`${styles.hintButton} ${styles.viewHintButton}`} onClick={openHintSheet} ref={hintViewRef}>{freeHintFromFetimon && state.roundPenalty === 0 ? 'Dica do Fetimon · grátis' : `Dica ${state.hintIndex} · −${state.roundPenalty} pontos`}</button> : null}
            <button aria-keyshortcuts="H" className={styles.hintButton} onClick={triggerHint} disabled={answered || state.hintIndex >= maxHints} data-testid="quiz-hint-button" ref={hintActionRef}>{state.hintIndex >= maxHints ? 'Dicas usadas' : visibleHint ? 'Usar próxima dica' : 'Usar dica'}</button>
          </div>
        </div>}

        {hintSheetOpen && visibleHint && !answered ? <>
          <div className={styles.hintScrim} aria-hidden="true" />
          <aside className={styles.hintSheet} role="dialog" aria-modal="true" aria-labelledby="hint-sheet-title">
            <div className={styles.hintSheetHandle} aria-hidden="true" />
            <span>{fetimonGiftFeedback
              ? `Presente de ${fetimonGiftFeedback.fetimonName} · dica grátis`
              : freeHintFromFetimon && state.roundPenalty === 0 ? 'Dica do Fetimon · grátis' : freeHintFromFetimon ? `Dica ${state.hintIndex} · inclui grátis · −${state.roundPenalty}` : `Dica ${state.hintIndex} · −${state.roundPenalty} pontos`}</span>
            <h2 id="hint-sheet-title">Dica da parada</h2>
            <p>{visibleHint}</p>
            {fetimonGiftFeedback ? <div className={styles.hintGiftMeta} data-testid="fetimon-gift-context">
              <strong>{fetimonGiftFeedback.discovery === 'new' ? 'Novo na coleção' : 'Reencontro na coleção'}</strong>
              <span>{fetimonGiftFeedback.discovery === 'new'
                ? `Coleção FETIN · ${fetimonGiftFeedback.foundCount}/${fetimonGiftFeedback.totalCount}`
                : 'A dica foi liberada sem custo.'}</span>
              {fetimonGiftFeedback.unlockedSecrets.map((secret) => <span key={secret.id}>Segredo descoberto · {secret.title}</span>)}
            </div> : null}
            <div><button ref={hintCloseRef} type="button" onClick={closeHintSheet}>Fechar dica</button>{state.hintIndex < maxHints ? <button type="button" onClick={triggerHint}>Usar próxima · −25</button> : null}</div>
          </aside>
        </> : null}

        {answered && !answerSettling && !tourismPrototype ? <aside
            aria-labelledby="quiz-tourism-title"
            className={styles.tourismReveal}
            data-testid="quiz-tourism-card"
          >
            <div className={styles.tourismIntro}>
              <span>Por que colocar na rota</span>
              <h2 id="quiz-tourism-title">{city.reasonToVisit}</h2>
            </div>
            <div className={styles.tourismMeta}>
              <div className={styles.tourismStay}>
                <span>Tempo ideal</span>
                <strong>{idealStayLabel(city.idealStay)}</strong>
              </div>
              <div className={styles.profileTags} aria-label="Perfil da viagem">
                {city.travelProfiles.map((profile) => <span key={profile}>{profile}</span>)}
              </div>
            </div>
            <div className={styles.tourismExperiences}>
              <h3>O que fazer por lá</h3>
              <ul aria-label={`Experiências em ${city.name}`}>
                {city.experiences.map((experience) => <li key={experience}>{experience}</li>)}
              </ul>
            </div>
            {onTravelIntentChange ? <TravelIntentControls
              cityName={city.name}
              compact
              value={travelIntent[city.id] ?? null}
              onChange={(intent) => onTravelIntentChange(city.id, intent)}
            /> : null}
            <div className={styles.planningLink}>
              <a className={styles.officialPlanningLink} href={cityPlanningUrl(city.id)} rel="noreferrer" target="_blank">
                {PLANNING_LINK_LABEL} <span aria-hidden="true">↗</span>
              </a>
              <small>{PLANNING_ACCESS_WARNING}</small>
            </div>
          </aside> : null}

        <div className={styles.options} aria-label="Alternativas de cidade" data-testid="quiz-options">
          {city.options.map((option, index) => {
            const optionIndex = index + 1
            const optionState = answered && optionIndex === city.correctOptionIndex ? 'correct' : answered && optionIndex === selectedOptionIndex ? 'wrong' : 'idle'
            return <AnswerOption aria-keyshortcuts={String(optionIndex)} key={option} index={optionIndex} state={optionState} disabled={answered} onClick={() => submitAnswer(optionIndex)}>{option}</AnswerOption>
          })}
        </div>

        {answered && !answerSettling && (rareLine || rareLineSecrets.length > 0) ? <aside className={styles.roundNotes}>
          {rareLine ? <p className={styles.rareLine} data-testid="quiz-rare-line">
            <strong>Fala da estrada</strong>
            <span>{rareLine}</span>
          </p> : null}
          {rareLineSecrets.length > 0 ? <p className={styles.secretUnlock} data-testid="quiz-secret-unlock" role="status">
            <strong>{rareLineSecrets.length === 1 ? 'Segredo' : `${rareLineSecrets.length} segredos`}</strong>
            <span>{rareLineSecrets.map((secret) => secret.title).join(' · ')}</span>
          </p> : null}
        </aside> : null}

        {answered && !answerSettling ? <div className={styles.continuation} data-testid="quiz-continuation" ref={continuationRef}>
          <ActionButton aria-keyshortcuts={continueReady ? 'Enter' : undefined} onClick={requestContinue} disabled={!continueReady || tourismTransitionOpen} data-testid="quiz-continue">
            {continueReady ? (isFinalRound ? 'Ver resultado' : 'Próxima parada') : 'Próxima parada em instantes'}
          </ActionButton>
          {!continueReady ? <p className={styles.continueStatus} role="status" data-testid="quiz-continue-status">Resposta registrada. A próxima parada será liberada em instantes.</p> : null}
        </div> : !answered ? <p className={styles.neutralStatus} role="status" data-testid="quiz-neutral-status">Escolha uma cidade para responder.</p> : null}
      </section>

    </div>

    {!hintSheetOpen && !imageViewerOpen && !tourismTransitionOpen && (!answered || (!answerSettling && continueReady)) ? <p
      aria-label="Atalhos de teclado"
      className={styles.shortcutDock}
      data-testid="quiz-shortcut-legend"
    >
      <span>Atalhos</span>
      {answered
        ? <span><kbd>Enter</kbd> {isFinalRound ? 'ver resultado' : 'próxima parada'}</span>
        : <>
          <span><kbd>1–4</kbd> responder</span>
          {allowImageNav ? <span><kbd>← →</kbd> trocar foto</span> : null}
          {allowHints ? <span><kbd>H</kbd> dica</span> : null}
        </>}
    </p> : null}

    {imageViewerOpen ? <ImageViewer
      media={media}
      credit={imageCredit}
      revealSource={answered}
      placement={fetimonPlacement}
      interactionLocked={interactionLocked}
      onDiscoverFetimon={discoverFetimon}
      onClose={closeImageViewer}
    /> : null}

    {tourismTransitionOpen && tourismPrototype && LazyQuizTourismPrototype
      ? <Suspense fallback={<div className={styles.tourismTransitionFallback} role="status">Preparando o caminho…</div>}>
        <LazyQuizTourismPrototype
          city={city}
          currentStop={state.roundIndex + 1}
          totalStops={state.cityOrder.length}
          savedToNotebook={feedbackKind === 'correct'}
          onComplete={finishTourismTransition}
        />
      </Suspense>
      : null}
  </section>
}

function idealStayLabel(value: ContentCity['idealStay']): string {
  if (value === 'bate-volta') return 'Bate-volta'
  if (value === 'um-dia') return 'Um dia'
  return 'Fim de semana'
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
  const attribution = attributionBundle[id]
  if (!attribution) throw new Error(`Missing image attribution: ${id}`)
  return attribution
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && Boolean(target.closest('button, a[href], [role="button"], [role="link"]'))
}

function objectPositionFor(city: ContentCity): string {
  return city.id === 'maria-da-fe' ? '56% 44%' : '50% 50%'
}
