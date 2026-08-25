import { MASCOT_POSES, type MascotPose } from '../brand/mascote'
import { BRAND_NAVBAR_LOCKUP } from '../brand/assets'
import type { GameResult, RoundOutcome } from '../game-core'
import { selectResultMascot } from './result-mascot'
import { selectResultTitle } from './result-title'

export const SHARE_CARD_WIDTH = 1080
export const SHARE_CARD_HEIGHT = 1350
export const SHARE_CARD_FILE_NAME = 'minasguess-resultado.png'

const CARD_COLORS = {
  forest: '#24382f',
  cream: 'oklch(0.986 0.004 96)',
  brass: '#dda729',
  ink: '#24382f',
  hit: 'oklch(0.475 0.078 158)',
  miss: 'oklch(0.555 0.115 39)',
  empty: 'oklch(0.88 0.010 96)',
} as const

export type ShareRouteMark = 'hit' | 'miss' | 'empty'

export type ResultShareCardModel = Readonly<{
  brand: 'MinasGuess'
  modeLabel: 'Clássico' | 'Desafio'
  hits: number
  total: number
  score: number
  title: string
  route: readonly ShareRouteMark[]
  mascotPose: MascotPose
  tagline: string
  timeout: boolean
}>

export function buildResultShareCardModel(result: GameResult): ResultShareCardModel {
  const total = result.cityOrder.length
  return {
    brand: 'MinasGuess',
    modeLabel: result.mode === 'challenge' ? 'Desafio' : 'Clássico',
    hits: result.hits,
    total,
    score: result.score,
    title: selectResultTitle(result).label,
    route: Array.from({ length: total }, (_, index) => routeMark(result.history[index] ?? null)),
    mascotPose: selectResultMascot(result),
    tagline: 'Você reconhece Minas só de olhar?',
    timeout: result.status === 'timeout',
  }
}

export async function renderResultShareCardFile(result: GameResult): Promise<File | null> {
  if (!canPaintShareCard()) return null

  try {
    const model = buildResultShareCardModel(result)
    const blob = await withTimeout(paintShareCard(model), 2_500)
    if (blob.size < 32) return null
    return new File([blob], SHARE_CARD_FILE_NAME, { type: 'image/png' })
  } catch {
    return null
  }
}

function routeMark(outcome: RoundOutcome): ShareRouteMark {
  if (outcome === true) return 'hit'
  if (outcome === false) return 'miss'
  return 'empty'
}

function canPaintShareCard(): boolean {
  if (typeof document === 'undefined') return false
  const probe = document.createElement('canvas')
  return Boolean(probe.getContext('2d')) && typeof probe.toBlob === 'function'
}

async function paintShareCard(model: ResultShareCardModel): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = SHARE_CARD_WIDTH
  canvas.height = SHARE_CARD_HEIGHT
  const context = canvas.getContext('2d')
  if (!context) throw new Error('share card canvas unavailable')

  await Promise.all([
    document.fonts?.ready.catch(() => undefined),
    document.fonts?.load('96px "Londrina Solid"').catch(() => undefined),
    document.fonts?.load('32px Inter').catch(() => undefined),
  ])

  const [brand, mascot] = await Promise.all([
    loadImage(BRAND_NAVBAR_LOCKUP.png),
    loadImage(MASCOT_POSES[model.mascotPose].png),
  ])

  context.fillStyle = CARD_COLORS.forest
  context.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT)

  const plate = { x: 72, y: 72, w: SHARE_CARD_WIDTH - 144, h: SHARE_CARD_HEIGHT - 144 }
  context.save()
  context.shadowColor = 'oklch(0.22 0.04 165 / 0.35)'
  context.shadowOffsetX = 18
  context.shadowOffsetY = 18
  context.shadowBlur = 0
  context.fillStyle = CARD_COLORS.cream
  roundRect(context, plate.x, plate.y, plate.w, plate.h, 28)
  context.fill()
  context.restore()
  context.lineWidth = 8
  context.strokeStyle = CARD_COLORS.ink
  roundRect(context, plate.x, plate.y, plate.w, plate.h, 28)
  context.stroke()

  context.textAlign = 'center'
  context.textBaseline = 'alphabetic'
  drawContainedImage(context, brand, SHARE_CARD_WIDTH / 2, 102, 450, 135)

  context.fillStyle = CARD_COLORS.miss
  context.font = '800 28px Inter, system-ui, sans-serif'
  context.letterSpacing = '0.12em'
  context.fillText(model.modeLabel.toUpperCase(), SHARE_CARD_WIDTH / 2, 258)
  context.letterSpacing = '0px'

  const mascotMax = 420
  const mascotScale = Math.min(mascotMax / mascot.width, mascotMax / mascot.height)
  const mascotW = mascot.width * mascotScale
  const mascotH = mascot.height * mascotScale
  context.drawImage(mascot, (SHARE_CARD_WIDTH - mascotW) / 2, 290, mascotW, mascotH)

  context.fillStyle = CARD_COLORS.ink
  context.font = '400 168px "Londrina Solid", system-ui, sans-serif'
  context.fillText(`${model.hits}/${model.total}`, SHARE_CARD_WIDTH / 2, 860)

  context.font = '800 36px Inter, system-ui, sans-serif'
  context.fillStyle = CARD_COLORS.forest
  context.fillText(`${model.score} pontos`, SHARE_CARD_WIDTH / 2, 920)

  context.fillStyle = CARD_COLORS.ink
  context.font = '400 52px "Londrina Solid", system-ui, sans-serif'
  fillWrappedText(context, model.title, SHARE_CARD_WIDTH / 2, 990, plate.w - 80, 58)

  const square = 64
  const gap = 16
  const routeWidth = model.route.length * square + (model.route.length - 1) * gap
  let routeX = (SHARE_CARD_WIDTH - routeWidth) / 2
  const routeY = 1105
  for (const mark of model.route) {
    context.fillStyle = mark === 'hit' ? CARD_COLORS.hit : mark === 'miss' ? CARD_COLORS.miss : CARD_COLORS.empty
    context.strokeStyle = CARD_COLORS.ink
    context.lineWidth = 5
    roundRect(context, routeX, routeY, square, square, 10)
    context.fill()
    context.stroke()
    routeX += square + gap
  }

  context.fillStyle = CARD_COLORS.forest
  context.font = '700 30px Inter, system-ui, sans-serif'
  const footer = model.timeout ? 'Tempo esgotado · Você reconhece Minas só de olhar?' : model.tagline
  fillWrappedText(context, footer, SHARE_CARD_WIDTH / 2, 1220, plate.w - 80, 38)

  return canvasToBlob(canvas)
}

function fillWrappedText(
  context: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(' ')
  const lines: string[] = []
  let current = ''
  for (const word of words) {
    const next = current ? `${current} ${word}` : word
    if (context.measureText(next).width > maxWidth && current) {
      lines.push(current)
      current = word
    } else {
      current = next
    }
  }
  if (current) lines.push(current)
  lines.forEach((line, index) => {
    context.fillText(line, centerX, startY + index * lineHeight)
  })
}

function drawContainedImage(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  centerX: number,
  top: number,
  maxWidth: number,
  maxHeight: number,
) {
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height)
  const width = image.width * scale
  const height = image.height * scale
  context.drawImage(image, centerX - width / 2, top, width, height)
}

function roundRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath()
  if (typeof context.roundRect === 'function') {
    context.roundRect(x, y, width, height, radius)
    return
  }
  context.rect(x, y, width, height)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error(`share card image failed: ${src}`))
    image.src = src
  })
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('share card blob failed'))
    }, 'image/png')
  })
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('share card timeout')), ms)
    promise.then((value) => {
      window.clearTimeout(timer)
      resolve(value)
    }, (error: unknown) => {
      window.clearTimeout(timer)
      reject(error)
    })
  })
}
