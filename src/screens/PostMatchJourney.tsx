import { useCallback, useEffect, useRef, useState, type CSSProperties, type Dispatch, type KeyboardEvent, type MutableRefObject, type PointerEvent, type SetStateAction } from 'react'
import type { JourneyModel } from './post-match-journey-data'
import { buildJourneyCurves, cubicPoint, journeyPostCenter, JOURNEY_POST_LAYOUTS, JOURNEY_WORLD, type JourneyCurve, type JourneyPoint } from './post-match-journey-geometry'
import { buildJourneyCameraTransitions, cameraPoseAt, cameraPoseBetween, easeInOut, routeCameraZoom, type JourneyCameraPose } from './post-match-journey-motion'
import { advanceJourneySpeed, boostJourneySpeed, createJourneySpeedState, type JourneySpeedState } from './post-match-journey-playback'
import { focusZoomForViewport, useJourneyCamera } from './post-match-camera'
import { POST_MATCH_TIMING, autoScrollDuration } from './post-match-journey-timing'
import { ArrowIcon, StarburstIcon, SunIcon } from './PostMatchJourneyDecorations'
import { JourneyPostContent } from './PostMatchJourneyPost'
import styles from './PostMatchJourney.module.css'

type JourneyStage = 'preparing' | 'revealing' | 'overview'
type JourneyInteractionPhase = 'preparing' | 'focused' | 'traveling' | 'scrolling' | 'finishing'
type JourneyAttentionState = 'idle' | 'pulsing' | 'settling'

type RevealController = Readonly<{
  reset(): void
  clear(): void
  revealAt(point: JourneyPoint, radius: number): void
  revealCity(point: JourneyPoint): void
  revealAllAt(progress: number): void
}>

type ElementRef<T extends HTMLElement> = Readonly<{ current: T | null }>

type JourneyInteractionRuntime = Readonly<{
  phaseRef: MutableRefObject<JourneyInteractionPhase>
  advanceResolverRef: MutableRefObject<((value: boolean) => void) | null>
  speedStateRef: MutableRefObject<JourneySpeedState>
  setPhase: Dispatch<SetStateAction<JourneyInteractionPhase>>
  setBoosted: Dispatch<SetStateAction<boolean>>
}>

type RouteProgressRefs = Readonly<{
  segments: MutableRefObject<Array<SVGPathElement | null>>
  knots: MutableRefObject<Array<SVGCircleElement | null>>
}>

const CURVES = buildJourneyCurves()
const CAMERA_TRANSITIONS = buildJourneyCameraTransitions()
const MAX_REVEAL_BITMAP_DIMENSION = 2_048
const REVEAL_BRUSH_SIZE = 256
const JOURNEY_ATTENTION_DELAY_MS = 1_500
const JOURNEY_ATTENTION_CYCLE_MS = 840
export function PostMatchJourney({ model, onContinue, overviewHoldMs = POST_MATCH_TIMING.overviewMs }: Readonly<{
  model: JourneyModel
  onContinue: () => void
  overviewHoldMs?: number
}>) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const viewportRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const routeSegmentsRef = useRef<Array<SVGPathElement | null>>([])
  const routeKnotsRef = useRef<Array<SVGCircleElement | null>>([])
  const missedListRef = useRef<HTMLUListElement>(null)
  const revealRef = useRef<RevealController | null>(null)
  const finishedRef = useRef(false)
  const camera = useJourneyCamera(viewportRef, worldRef, JOURNEY_WORLD)
  const [stage, setStage] = useState<JourneyStage>('preparing')
  const [visiblePosts, setVisiblePosts] = useState(0)
  const [status, setStatus] = useState('O mural está se preparando…')
  const [interactionPhase, setInteractionPhase] = useState<JourneyInteractionPhase>('preparing')
  const [isBoosted, setIsBoosted] = useState(false)
  const [attentionState, setAttentionState] = useState<JourneyAttentionState>('idle')
  const runTokenRef = useRef(0)
  const frameIdsRef = useRef(new Set<number>())
  const frameResolversRef = useRef(new Set<() => void>())
  const timerResolversRef = useRef(new Map<number, () => void>())
  const interactionPhaseRef = useRef<JourneyInteractionPhase>('preparing')
  const advanceResolverRef = useRef<((value: boolean) => void) | null>(null)
  const speedStateRef = useRef<JourneySpeedState>(createJourneySpeedState())
  const attentionStartedAtRef = useRef(0)
  const attentionSettleTimerRef = useRef<number | null>(null)

  useEffect(() => {
    titleRef.current?.focus()
  }, [])

  useEffect(() => {
    if (interactionPhase !== 'focused') return undefined

    const timerId = window.setTimeout(() => {
      attentionStartedAtRef.current = performance.now()
      setAttentionState('pulsing')
    }, JOURNEY_ATTENTION_DELAY_MS)
    return () => window.clearTimeout(timerId)
  }, [interactionPhase])

  useEffect(() => () => {
    if (attentionSettleTimerRef.current !== null) window.clearTimeout(attentionSettleTimerRef.current)
  }, [])

  const settleAttention = useCallback(() => {
    if (attentionState !== 'pulsing') return
    const elapsedMs = Math.max(0, performance.now() - attentionStartedAtRef.current)
    const cyclePositionMs = elapsedMs % JOURNEY_ATTENTION_CYCLE_MS
    const remainingMs = cyclePositionMs < 16 ? 0 : JOURNEY_ATTENTION_CYCLE_MS - cyclePositionMs
    if (attentionSettleTimerRef.current !== null) window.clearTimeout(attentionSettleTimerRef.current)
    attentionSettleTimerRef.current = window.setTimeout(() => {
      attentionSettleTimerRef.current = null
      setAttentionState('idle')
    }, remainingMs)
    setAttentionState('settling')
  }, [attentionState])

  const cancelAnimation = useCallback(() => {
    runTokenRef.current += 1
    for (const frameId of frameIdsRef.current) window.cancelAnimationFrame(frameId)
    frameIdsRef.current.clear()
    for (const resolve of frameResolversRef.current) resolve()
    frameResolversRef.current.clear()
    for (const [timerId, resolve] of timerResolversRef.current) {
      window.clearTimeout(timerId)
      resolve()
    }
    timerResolversRef.current.clear()
    const resolveAdvance = advanceResolverRef.current
    advanceResolverRef.current = null
    resolveAdvance?.(false)
    camera.cancel()
  }, [camera])

  const finishToResult = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    interactionPhaseRef.current = 'finishing'
    setInteractionPhase('finishing')
    setIsBoosted(false)
    cancelAnimation()
    setVisiblePosts(model.posts.length)
    setStage('overview')
    setStatus('Abrindo o resultado…')
    onContinue()
  }, [cancelAnimation, model.posts.length, onContinue])

  const activateJourneyInteraction = useCallback(() => {
    if (finishedRef.current) return
    if (interactionPhaseRef.current === 'focused') {
      const resolveAdvance = advanceResolverRef.current
      if (!resolveAdvance) return
      settleAttention()
      advanceResolverRef.current = null
      resolveAdvance(true)
      return
    }
    const activePhase = interactionPhaseRef.current
    if (activePhase !== 'traveling' && activePhase !== 'scrolling') return
    const boostedSpeed = boostJourneySpeed(speedStateRef.current)
    if (boostedSpeed === speedStateRef.current) return
    speedStateRef.current = boostedSpeed
    setIsBoosted(true)
    setStatus(activePhase === 'scrolling'
      ? 'Lista de cidades acelerada…'
      : 'Percurso acelerado · seguindo o fio…')
  }, [settleAttention])

  const handleJourneyPointerDown = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (event.defaultPrevented || event.button !== 0) return
    const target = event.target instanceof Element ? event.target : null
    if (target?.closest('[data-journey-control]')) return
    activateJourneyInteraction()
  }, [activateJourneyInteraction])

  const handleJourneyKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    if (event.repeat || (event.key !== 'Enter' && event.key !== ' ')) return
    event.preventDefault()
    activateJourneyInteraction()
  }, [activateJourneyInteraction])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    const reveal = createRevealController(canvas)
    revealRef.current = reveal
    reveal.reset()
    resetRouteProgress({ segments: routeSegmentsRef, knots: routeKnotsRef })
    const mediaQuery = typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null
    const token = runTokenRef.current + 1
    runTokenRef.current = token
    const isCurrent = () => runTokenRef.current === token
    let reducedMotionTimer: number | undefined

    if (mediaQuery?.matches) {
      reducedMotionTimer = window.setTimeout(finishToResult, 0)
    } else {
      void playPresentation({
        isCurrent,
        reveal,
        camera,
        missedListRef,
        finishToResult,
        routeProgress: { segments: routeSegmentsRef, knots: routeKnotsRef },
        setStage,
        setStatus,
        setVisiblePosts,
        frameIdsRef,
        frameResolversRef,
        timerResolversRef,
        overviewHoldMs,
        interaction: {
          phaseRef: interactionPhaseRef,
          advanceResolverRef,
          speedStateRef,
          setPhase: setInteractionPhase,
          setBoosted: setIsBoosted,
        },
      })
    }

    const handleMotionChange = (event: MediaQueryListEvent) => {
      if (event.matches) finishToResult()
    }
    mediaQuery?.addEventListener('change', handleMotionChange)
    return () => {
      mediaQuery?.removeEventListener('change', handleMotionChange)
      if (reducedMotionTimer !== undefined) window.clearTimeout(reducedMotionTimer)
      cancelAnimation()
      reveal.clear()
      revealRef.current = null
    }
  }, [camera, cancelAnimation, finishToResult, overviewHoldMs])

  const interactionHint = interactionPhase === 'focused'
    || interactionPhase === 'traveling'
    || interactionPhase === 'scrolling'
    ? 'Toque no mural para continuar'
    : ''

  return <section className={styles.screen} data-testid="post-match-journey" data-journey-stage={stage} aria-labelledby="journey-title">
    <header className={styles.topbar}>
      <div>
        <p className={styles.eyebrow}>diário de viagem · sul de minas</p>
        <h1 id="journey-title" ref={titleRef} tabIndex={-1}>O caminho continua</h1>
      </div>
      <span className={styles.chapterLabel} aria-hidden="true">caderno de chegada</span>
    </header>

    <div
      className={styles.viewport}
      ref={viewportRef}
      role="region"
      aria-label="Mural cinematográfico do percurso atual. Toque ou pressione Enter para interagir."
      aria-describedby="journey-status"
      tabIndex={0}
      data-testid="journey-viewport"
      data-journey-interaction={interactionPhase}
      data-journey-speed={isBoosted ? 'boosted' : 'normal'}
      onPointerDown={handleJourneyPointerDown}
      onKeyDown={handleJourneyKeyDown}
    >
      <div
        className={styles.world}
        data-testid="journey-world"
        ref={worldRef}
        style={{ '--journey-world-width': `${JOURNEY_WORLD.width}px`, '--journey-world-height': `${JOURNEY_WORLD.height}px` } as CSSProperties}
      >
        <div className={styles.paperLayer} aria-hidden="true" />
        <canvas className={styles.backgroundReveal} ref={canvasRef} aria-hidden="true" />
        <svg className={styles.threadLayer} viewBox={`0 0 ${JOURNEY_WORLD.width} ${JOURNEY_WORLD.height}`} aria-hidden="true">
          <g className={styles.threadGroup}>
            {CURVES.map((curve, index) => <g key={`${curve.a.x}-${curve.b.x}`}>
              <path
                className={styles.routeSegment}
                d={curve.d}
                pathLength={1}
                ref={(element) => { routeSegmentsRef.current[index] = element }}
                style={{ strokeDashoffset: 1 }}
              />
              <circle
                className={styles.routeKnot}
                cx={curve.b.x}
                cy={curve.b.y}
                r={8}
                ref={(element) => { routeKnotsRef.current[index] = element }}
                style={{ opacity: 0 }}
              />
            </g>)}
          </g>
        </svg>
        <div className={styles.postLayer}>
          {model.posts.map((post, index) => {
            const layout = JOURNEY_POST_LAYOUTS[index] ?? JOURNEY_POST_LAYOUTS[0]!
            const isVisible = index < visiblePosts
            // Keep every revealed post mounted for the final mural, but only
            // materialise media for the current post and one post ahead.
            const shouldMountContent = index <= visiblePosts
            const postStyle = {
              left: `${layout.anchor.x - layout.width / 2}px`,
              top: `${layout.anchor.y}px`,
              '--post-angle': `${layout.angle}deg`,
              '--post-width': `${layout.width}px`,
              '--post-height': `${layout.height}px`,
            } as CSSProperties
            return <article
              className={`${styles.post} ${isVisible ? styles.postVisible : ''}`}
              key={post.id}
              style={postStyle}
              data-post-id={post.id}
              data-post-kind={post.kind}
              data-testid={`journey-post-${post.id}`}
              aria-labelledby={`journey-post-title-${post.id}`}
              aria-hidden={isVisible ? undefined : true}
            >
              <span className={styles.pin} aria-hidden="true" />
              <div className={styles.postMeta}><span>{String(post.order).padStart(2, '0')}</span><span>caderno {post.order}</span></div>
              <span className={styles.postStamp}><ArrowIcon /></span>
              <h2 id={`journey-post-title-${post.id}`}>{post.title}</h2>
              {shouldMountContent
                ? <JourneyPostContent post={post} missedListRef={post.kind === 'missed-cities' ? missedListRef : undefined} />
                : <div className={styles.postBody} aria-hidden="true" />}
              <span className={styles.postTape} aria-hidden="true" />
            </article>
          })}
        </div>
        <div className={styles.doodles} aria-hidden="true">
          <span className={`${styles.scribble} ${styles.scribbleOne}`}>seguir o fio →</span>
          <span className={`${styles.scribble} ${styles.scribbleTwo}`}>lugares que ficam</span>
          <span className={styles.compass}><StarburstIcon /></span>
          <span className={styles.stamp}>EXPLORE<br /><small>sem pressa</small></span>
          <span className={`${styles.paperScrap} ${styles.scrapOne}`}>anotar<br />depois</span>
          <span className={`${styles.paperScrap} ${styles.scrapTwo}`}><SunIcon /></span>
        </div>
      </div>
    </div>

    <footer className={styles.footer}>
      <span
        className={styles.interactionHint}
        aria-hidden="true"
        data-testid="journey-interaction-hint"
        data-attention={attentionState}
      >{interactionHint}</span>
      <span id="journey-status" className={styles.statusLive} aria-live="polite" data-testid="journey-status">{status}</span>
      <button className={styles.skipButton} type="button" data-testid="journey-skip" data-journey-control onClick={finishToResult}>Pular animação</button>
    </footer>
  </section>
}

/**
 * Bakes the soft erase brush once: a radial alpha profile on an offscreen
 * canvas. The per-frame erase becomes one scaled `drawImage` under
 * `destination-out` instead of allocating a `createRadialGradient` and filling
 * a path on every frame.
 */
function createRevealBrush(): HTMLCanvasElement | null {
  const brush = document.createElement('canvas')
  brush.width = REVEAL_BRUSH_SIZE
  brush.height = REVEAL_BRUSH_SIZE
  const context = brush.getContext('2d')
  if (!context) return null
  const radius = REVEAL_BRUSH_SIZE / 2
  const gradient = context.createRadialGradient(radius, radius, 0, radius, radius, radius)
  gradient.addColorStop(0, 'rgba(0, 0, 0, 1)')
  gradient.addColorStop(0.56, 'rgba(0, 0, 0, 0.82)')
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
  context.fillStyle = gradient
  context.fillRect(0, 0, REVEAL_BRUSH_SIZE, REVEAL_BRUSH_SIZE)
  return brush
}

function createRevealController(canvas: HTMLCanvasElement): RevealController {
  const width = JOURNEY_WORLD.width
  const height = JOURNEY_WORLD.height
  const bitmapScale = Math.min(1, MAX_REVEAL_BITMAP_DIMENSION / Math.max(width, height))
  canvas.width = Math.max(1, Math.round(width * bitmapScale))
  canvas.height = Math.max(1, Math.round(height * bitmapScale))
  let context: CanvasRenderingContext2D | null = null
  try { context = canvas.getContext('2d') } catch { context = null }
  if (!context) return { reset: () => undefined, clear: () => undefined, revealAt: () => undefined, revealCity: () => undefined, revealAllAt: () => undefined }
  context.scale(bitmapScale, bitmapScale)

  let brush: HTMLCanvasElement | null = null
  try { brush = createRevealBrush() } catch { brush = null }
  let lastPoint: JourneyPoint | null = null
  const clear = () => {
    context?.clearRect(0, 0, width, height)
    lastPoint = null
  }
  const reset = () => {
    context?.save()
    if (context) {
      context.globalCompositeOperation = 'source-over'
      context.globalAlpha = 1
      context.fillStyle = '#e9dfc7'
      context.fillRect(0, 0, width, height)
    }
    context?.restore()
    lastPoint = null
  }
  const eraseSpot = (point: JourneyPoint, radius: number, intensity = 1) => {
    if (!context) return
    if (brush) {
      context.globalAlpha = Math.min(1, intensity)
      context.drawImage(brush, point.x - radius, point.y - radius, radius * 2, radius * 2)
      return
    }
    const gradient = context.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius)
    gradient.addColorStop(0, `rgba(0, 0, 0, ${Math.min(1, intensity)})`)
    gradient.addColorStop(0.56, `rgba(0, 0, 0, ${Math.min(1, intensity * 0.82)})`)
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
    context.fillStyle = gradient
    context.beginPath()
    context.arc(point.x, point.y, radius, 0, Math.PI * 2)
    context.fill()
  }
  const revealAt = (point: JourneyPoint, radius: number) => {
    context?.save()
    if (context) {
      context.globalCompositeOperation = 'destination-out'
      if (lastPoint) {
        context.globalAlpha = 0.2
        context.strokeStyle = '#000'
        context.lineWidth = radius * 0.7
        context.lineCap = 'round'
        context.beginPath()
        context.moveTo(lastPoint.x, lastPoint.y)
        context.lineTo(point.x, point.y)
        context.stroke()
      }
      context.globalAlpha = 1
      eraseSpot(point, radius, 0.96)
    }
    context?.restore()
    lastPoint = point
  }
  const revealCity = (point: JourneyPoint) => {
    context?.save()
    if (context) {
      context.globalCompositeOperation = 'destination-out'
      eraseSpot(point, 300, 1)
      eraseSpot({ x: point.x + 22, y: point.y - 16 }, 190, 0.7)
    }
    context?.restore()
    lastPoint = point
  }
  const revealAllAt = (progress: number) => {
    if (!context) return
    const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - ((-2 * progress + 2) ** 3) / 2
    context.save()
    context.globalCompositeOperation = 'destination-out'
    eraseSpot({ x: width / 2, y: height / 2 }, Math.max(90, Math.hypot(width, height) * eased), 1)
    context.restore()
    // O pincel tem alpha zero no raio externo, então o disco só apaga de fato o
    // canvas inteiro muito depois de alcançar o canto; só o clear final garante
    // o estado totalmente transparente.
    if (progress >= 1) clear()
  }
  return { reset, clear, revealAt, revealCity, revealAllAt }
}

async function playPresentation({
  isCurrent,
  reveal,
  camera,
  missedListRef,
  finishToResult,
  routeProgress,
  setStage,
  setStatus,
  setVisiblePosts,
  frameIdsRef,
  frameResolversRef,
  timerResolversRef,
  overviewHoldMs,
  interaction,
}: Readonly<{
  isCurrent: () => boolean
  reveal: RevealController
  camera: ReturnType<typeof useJourneyCamera>
  missedListRef: ElementRef<HTMLUListElement>
  finishToResult: () => void
  routeProgress: RouteProgressRefs
  setStage: Dispatch<SetStateAction<JourneyStage>>
  setStatus: Dispatch<SetStateAction<string>>
  setVisiblePosts: Dispatch<SetStateAction<number>>
  frameIdsRef: MutableRefObject<Set<number>>
  frameResolversRef: MutableRefObject<Set<() => void>>
  timerResolversRef: MutableRefObject<Map<number, () => void>>
  overviewHoldMs: number
  interaction: JourneyInteractionRuntime
}>) {
  setStage('revealing')
  setVisiblePosts(1)
  reveal.reset()
  camera.focus(focusPoint(0), focusZoomForPost(0, camera), 0)
  setJourneyInteractionPhase(interaction, 'focused')
  setStatus('Primeiro post em foco · toque no mural para continuar.')
  if (!(await waitForJourneyAdvance(isCurrent, interaction.advanceResolverRef))) return

  for (let index = 0; index < CURVES.length; index += 1) {
    if (!isCurrent()) return
    const curve = CURVES[index]!
    const transition = CAMERA_TRANSITIONS[index]!
    const startZoom = camera.getState().zoom
    const endZoom = focusZoomForPost(index + 1, camera)
    const travelZoom = routeCameraZoom(startZoom, endZoom)
    interaction.speedStateRef.current = createJourneySpeedState()
    interaction.setBoosted(false)
    setJourneyInteractionPhase(interaction, 'traveling')
    setStatus('Voltando ao fio da viagem · toque para acelerar.')
    if (!(await animateCameraMove(
      (progress) => cameraPoseBetween(transition.departure.from, transition.departure.to, progress, startZoom, travelZoom),
      POST_MATCH_TIMING.routeDepartureMs,
      camera,
      frameIdsRef,
      frameResolversRef,
      isCurrent,
      interaction.speedStateRef,
    ))) return
    if (interaction.speedStateRef.current.targetRate === 1) setStatus('Acompanhando o fio · toque para acelerar.')
    if (!(await animateCurve(index, curve, travelZoom, camera, reveal, routeProgress, frameIdsRef, frameResolversRef, isCurrent, interaction.speedStateRef))) return
    const nextIndex = index + 1
    setVisiblePosts(nextIndex + 1)
    reveal.revealCity(curve.b)
    setStatus('Focando o próximo post…')
    if (!(await animateCameraMove(
      (progress) => cameraPoseBetween(transition.arrival.from, transition.arrival.to, progress, travelZoom, endZoom),
      POST_MATCH_TIMING.routeArrivalMs,
      camera,
      frameIdsRef,
      frameResolversRef,
      isCurrent,
      interaction.speedStateRef,
    ))) return
    interaction.setBoosted(false)
    setJourneyInteractionPhase(interaction, 'focused')
    setStatus(nextIndex === JOURNEY_POST_LAYOUTS.length - 1
      ? 'Último post em foco · toque para concluir a jornada.'
      : 'Post em foco · toque no mural para continuar.')
    if (!(await waitForJourneyAdvance(isCurrent, interaction.advanceResolverRef))) return
  }

  interaction.speedStateRef.current = createJourneySpeedState()
  interaction.setBoosted(false)
  setJourneyInteractionPhase(interaction, 'scrolling')
  setStatus('Revendo as cidades da viagem · toque no mural para acelerar.')
  if (!(await animateMissedList(missedListRef, isCurrent, frameIdsRef, frameResolversRef, interaction.speedStateRef))) return
  setJourneyInteractionPhase(interaction, 'finishing')
  if (!(await waitForPresentation(POST_MATCH_TIMING.fifthAfterScrollMs, isCurrent, timerResolversRef))) return
  setStatus('Mural completo · ajustando o enquadramento…')
  setStage('overview')
  camera.fit(POST_MATCH_TIMING.overviewFitMs)
  if (!(await animateRevealAll(reveal, frameIdsRef, frameResolversRef, isCurrent))) return
  if (!isCurrent()) return
  setStatus('Mural completo · abrindo o resultado…')
  if (!(await waitForPresentation(overviewHoldMs, isCurrent, timerResolversRef))) return
  if (isCurrent()) finishToResult()
}

async function animateCurve(
  index: number,
  curve: JourneyCurve,
  travelZoom: number,
  camera: ReturnType<typeof useJourneyCamera>,
  reveal: RevealController,
  routeProgress: RouteProgressRefs,
  frameIdsRef: MutableRefObject<Set<number>>,
  frameResolversRef: MutableRefObject<Set<() => void>>,
  isCurrent: () => boolean,
  speedStateRef: MutableRefObject<JourneySpeedState>,
): Promise<boolean> {
  const duration = POST_MATCH_TIMING.routeRevealMs + index * POST_MATCH_TIMING.routeRevealStepMs
  let elapsedMs = 0
  let previousFrameAt = performance.now()
  return new Promise((resolve) => {
    let settled = false
    let frameId: number | null = null
    let cancel: () => void = () => undefined
    const finish = (value: boolean) => {
      if (settled) return
      settled = true
      frameResolversRef.current.delete(cancel)
      resolve(value)
    }
    cancel = () => finish(false)
    frameResolversRef.current.add(cancel)
    const tick = (now: number) => {
      if (frameId !== null) frameIdsRef.current.delete(frameId)
      if (!isCurrent()) { finish(false); return }
      const speedStep = advanceJourneySpeed(speedStateRef.current, now - previousFrameAt)
      speedStateRef.current = speedStep.state
      elapsedMs += speedStep.scaledDeltaMs
      previousFrameAt = now
      const progress = Math.min(1, elapsedMs / duration)
      const eased = easeInOut(progress)
      const point = cubicPoint(curve, eased)
      const cameraPose = cameraPoseAt(curve, progress, travelZoom, travelZoom)
      updateRouteProgress(routeProgress, index, eased)
      reveal.revealAt(point, 108)
      camera.follow(cameraPose.center, cameraPose.zoom)
      if (progress < 1) {
        const nextFrame = window.requestAnimationFrame(tick)
        frameId = nextFrame
        frameIdsRef.current.add(nextFrame)
      } else finish(true)
    }
    frameId = window.requestAnimationFrame(tick)
    frameIdsRef.current.add(frameId)
  })
}

function resetRouteProgress(routeProgress: RouteProgressRefs): void {
  for (const segment of routeProgress.segments.current) {
    if (segment) segment.style.strokeDashoffset = '1'
  }
  for (const knot of routeProgress.knots.current) {
    if (knot) knot.style.opacity = '0'
  }
}

function updateRouteProgress(routeProgress: RouteProgressRefs, index: number, progress: number): void {
  const segment = routeProgress.segments.current[index]
  if (segment) segment.style.strokeDashoffset = String(1 - progress)
  const knot = routeProgress.knots.current[index]
  if (knot) knot.style.opacity = progress >= 1 ? '1' : '0'
}

function animateCameraMove(
  poseAt: (progress: number) => JourneyCameraPose,
  duration: number,
  camera: ReturnType<typeof useJourneyCamera>,
  frameIdsRef: MutableRefObject<Set<number>>,
  frameResolversRef: MutableRefObject<Set<() => void>>,
  isCurrent: () => boolean,
  speedStateRef: MutableRefObject<JourneySpeedState>,
): Promise<boolean> {
  let elapsedMs = 0
  let previousFrameAt = performance.now()
  return new Promise((resolve) => {
    let settled = false
    let frameId: number | null = null
    let cancel: () => void = () => undefined
    const finish = (value: boolean) => {
      if (settled) return
      settled = true
      frameResolversRef.current.delete(cancel)
      resolve(value)
    }
    cancel = () => finish(false)
    frameResolversRef.current.add(cancel)
    const tick = (now: number) => {
      if (frameId !== null) frameIdsRef.current.delete(frameId)
      if (!isCurrent()) { finish(false); return }
      const speedStep = advanceJourneySpeed(speedStateRef.current, now - previousFrameAt)
      speedStateRef.current = speedStep.state
      elapsedMs += speedStep.scaledDeltaMs
      previousFrameAt = now
      const progress = Math.min(1, elapsedMs / duration)
      const pose = poseAt(progress)
      camera.follow(pose.center, pose.zoom)
      if (progress < 1) {
        const nextFrame = window.requestAnimationFrame(tick)
        frameId = nextFrame
        frameIdsRef.current.add(nextFrame)
      } else finish(true)
    }
    frameId = window.requestAnimationFrame(tick)
    frameIdsRef.current.add(frameId)
  })
}

function animateMissedList(
  listRef: ElementRef<HTMLUListElement>,
  isCurrent: () => boolean,
  frameIdsRef: MutableRefObject<Set<number>>,
  frameResolversRef: MutableRefObject<Set<() => void>>,
  speedStateRef: MutableRefObject<JourneySpeedState>,
): Promise<boolean> {
  const list = listRef.current
  if (!isCurrent()) return Promise.resolve(false)
  if (!list) return Promise.resolve(true)
  list.scrollTop = 0
  const overflow = Math.max(0, list.scrollHeight - list.clientHeight)
  const duration = autoScrollDuration(overflow)
  if (overflow <= 0 || duration <= 0) return Promise.resolve(isCurrent())

  let elapsedMs = 0
  let previousFrameAt = performance.now()
  return new Promise((resolve) => {
    let settled = false
    let frameId: number | null = null
    let cancel: () => void = () => undefined
    const finish = (value: boolean) => {
      if (settled) return
      settled = true
      frameResolversRef.current.delete(cancel)
      resolve(value)
    }
    cancel = () => finish(false)
    frameResolversRef.current.add(cancel)
    const tick = (now: number) => {
      if (frameId !== null) frameIdsRef.current.delete(frameId)
      if (!isCurrent()) { finish(false); return }
      const speedStep = advanceJourneySpeed(speedStateRef.current, now - previousFrameAt)
      speedStateRef.current = speedStep.state
      elapsedMs += speedStep.scaledDeltaMs
      previousFrameAt = now
      const progress = Math.min(1, elapsedMs / duration)
      const eased = 1 - (1 - progress) ** 3
      list.scrollTop = overflow * eased
      if (progress < 1) {
        const nextFrame = window.requestAnimationFrame(tick)
        frameId = nextFrame
        frameIdsRef.current.add(nextFrame)
      } else {
        list.scrollTop = overflow
        finish(true)
      }
    }
    frameId = window.requestAnimationFrame(tick)
    frameIdsRef.current.add(frameId)
  })
}

async function animateRevealAll(reveal: RevealController, frameIdsRef: MutableRefObject<Set<number>>, frameResolversRef: MutableRefObject<Set<() => void>>, isCurrent: () => boolean): Promise<boolean> {
  const started = performance.now()
  return new Promise((resolve) => {
    let settled = false
    let frameId: number | null = null
    let cancel: () => void = () => undefined
    const finish = (value: boolean) => {
      if (settled) return
      settled = true
      frameResolversRef.current.delete(cancel)
      resolve(value)
    }
    cancel = () => finish(false)
    frameResolversRef.current.add(cancel)
    const tick = (now: number) => {
      if (frameId !== null) frameIdsRef.current.delete(frameId)
      if (!isCurrent()) { finish(false); return }
      const progress = Math.min(1, (now - started) / POST_MATCH_TIMING.backgroundRevealMs)
      reveal.revealAllAt(progress)
      if (progress < 1) {
        const nextFrame = window.requestAnimationFrame(tick)
        frameId = nextFrame
        frameIdsRef.current.add(nextFrame)
      } else finish(true)
    }
    frameId = window.requestAnimationFrame(tick)
    frameIdsRef.current.add(frameId)
  })
}

function waitForPresentation(
  milliseconds: number,
  isCurrent: () => boolean,
  timerResolversRef: MutableRefObject<Map<number, () => void>>,
): Promise<boolean> {
  return new Promise((resolve) => {
    const timerId = window.setTimeout(() => {
      timerResolversRef.current.delete(timerId)
      resolve(isCurrent())
    }, milliseconds)
    timerResolversRef.current.set(timerId, () => resolve(false))
  })
}

function setJourneyInteractionPhase(interaction: JourneyInteractionRuntime, phase: JourneyInteractionPhase): void {
  interaction.phaseRef.current = phase
  interaction.setPhase(phase)
}

function waitForJourneyAdvance(
  isCurrent: () => boolean,
  advanceResolverRef: MutableRefObject<((value: boolean) => void) | null>,
): Promise<boolean> {
  if (!isCurrent()) return Promise.resolve(false)
  return new Promise((resolve) => {
    let settled = false
    const finish = (value: boolean) => {
      if (settled) return
      settled = true
      if (advanceResolverRef.current === finish) advanceResolverRef.current = null
      resolve(value && isCurrent())
    }
    advanceResolverRef.current?.(false)
    advanceResolverRef.current = finish
  })
}

function focusPoint(index: number): JourneyPoint {
  const layout = JOURNEY_POST_LAYOUTS[index] ?? JOURNEY_POST_LAYOUTS[0]!
  return journeyPostCenter(layout)
}

function focusZoomForPost(index: number, camera: ReturnType<typeof useJourneyCamera>): number {
  const layout = JOURNEY_POST_LAYOUTS[index] ?? JOURNEY_POST_LAYOUTS[0]!
  return focusZoomForViewport(camera.getViewportSize(), layout)
}
