import { MASCOT_POSES } from '../brand/mascote'
import { BRAND_NAVBAR_LOCKUP } from '../brand/assets'
import { citySealInitials } from './passport-seal'

export const CITY_SHARE_CARD_WIDTH = 1080
export const CITY_SHARE_CARD_HEIGHT = 1350
export const CITY_SHARE_CARD_FILE_NAME = 'minasguess-carimbo.png'

const CARD_COLORS = {
  forest: '#24382f',
  cream: 'oklch(0.986 0.004 96)',
  brass: '#dda729',
  ink: '#24382f',
} as const

export type CityShareCardModel = Readonly<{
  brand: 'MinasGuess'
  eyebrow: 'Carimbo conquistado'
  cityName: string
  seal: string
  curiosity: string
  tagline: string
}>

export function buildCityShareCardModel(city: Readonly<{ name: string; curiosity: string }>): CityShareCardModel {
  return {
    brand: 'MinasGuess',
    eyebrow: 'Carimbo conquistado',
    cityName: city.name,
    seal: citySealInitials(city.name),
    curiosity: city.curiosity,
    tagline: 'Você reconhece Minas só de olhar?',
  }
}

export async function renderCityShareCardFile(
  city: Readonly<{ name: string; curiosity: string }>,
): Promise<File | null> {
  if (!canPaintShareCard()) return null

  try {
    const model = buildCityShareCardModel(city)
    const blob = await withTimeout(paintCityShareCard(model), 2_500)
    if (blob.size < 32) return null
    return new File([blob], CITY_SHARE_CARD_FILE_NAME, { type: 'image/png' })
  } catch {
    return null
  }
}

function canPaintShareCard(): boolean {
  if (typeof document === 'undefined') return false
  const probe = document.createElement('canvas')
  return Boolean(probe.getContext('2d')) && typeof probe.toBlob === 'function'
}

async function paintCityShareCard(model: CityShareCardModel): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = CITY_SHARE_CARD_WIDTH
  canvas.height = CITY_SHARE_CARD_HEIGHT
  const context = canvas.getContext('2d')
  if (!context) throw new Error('city share card canvas unavailable')

  await Promise.all([
    document.fonts?.ready.catch(() => undefined),
    document.fonts?.load('96px "Londrina Solid"').catch(() => undefined),
    document.fonts?.load('32px Inter').catch(() => undefined),
  ])

  const [brand, mascot] = await Promise.all([
    loadImage(BRAND_NAVBAR_LOCKUP.png),
    loadImage(MASCOT_POSES.festa.png),
  ])

  context.fillStyle = CARD_COLORS.forest
  context.fillRect(0, 0, CITY_SHARE_CARD_WIDTH, CITY_SHARE_CARD_HEIGHT)

  const plate = { x: 72, y: 72, w: CITY_SHARE_CARD_WIDTH - 144, h: CITY_SHARE_CARD_HEIGHT - 144 }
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
  drawContainedImage(context, brand, CITY_SHARE_CARD_WIDTH / 2, 102, 450, 135)

  context.fillStyle = CARD_COLORS.brass
  context.font = '800 28px Inter, system-ui, sans-serif'
  context.letterSpacing = '0.12em'
  context.fillText(model.eyebrow.toUpperCase(), CITY_SHARE_CARD_WIDTH / 2, 262)
  context.letterSpacing = '0px'

  const seal = { x: CITY_SHARE_CARD_WIDTH / 2, y: 420, r: 88 }
  context.beginPath()
  context.arc(seal.x, seal.y, seal.r, 0, Math.PI * 2)
  context.fillStyle = CARD_COLORS.brass
  context.fill()
  context.lineWidth = 7
  context.strokeStyle = CARD_COLORS.ink
  context.stroke()
  context.fillStyle = CARD_COLORS.ink
  context.font = '800 54px Inter, system-ui, sans-serif'
  context.textBaseline = 'middle'
  context.fillText(model.seal, seal.x, seal.y + 2)

  context.textBaseline = 'alphabetic'
  context.font = '400 88px "Londrina Solid", system-ui, sans-serif'
  fillWrappedText(context, model.cityName, CITY_SHARE_CARD_WIDTH / 2, 580, plate.w - 100, 92, 2)

  context.fillStyle = CARD_COLORS.forest
  context.font = '650 30px Inter, system-ui, sans-serif'
  fillWrappedText(context, model.curiosity, CITY_SHARE_CARD_WIDTH / 2, 790, plate.w - 120, 40, 3)

  const mascotMax = 280
  const mascotScale = Math.min(mascotMax / mascot.width, mascotMax / mascot.height)
  const mascotW = mascot.width * mascotScale
  const mascotH = mascot.height * mascotScale
  context.drawImage(mascot, (CITY_SHARE_CARD_WIDTH - mascotW) / 2, 920, mascotW, mascotH)

  context.fillStyle = CARD_COLORS.forest
  context.font = '700 28px Inter, system-ui, sans-serif'
  fillWrappedText(context, model.tagline, CITY_SHARE_CARD_WIDTH / 2, 1240, plate.w - 80, 36, 2)

  return canvasToBlob(canvas)
}

function fillWrappedText(
  context: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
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
  const visible = lines.slice(0, maxLines)
  if (lines.length > maxLines) {
    let last = visible[visible.length - 1] ?? ''
    while (last.length > 1 && context.measureText(`${last}…`).width > maxWidth) last = last.slice(0, -1)
    visible[visible.length - 1] = `${last}…`
  }
  visible.forEach((line, index) => {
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
    image.onerror = () => reject(new Error(`city share card image failed: ${src}`))
    image.src = src
  })
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('city share card blob failed'))
    }, 'image/png')
  })
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error('city share card timeout')), ms)
    promise.then((value) => {
      window.clearTimeout(timer)
      resolve(value)
    }, (error: unknown) => {
      window.clearTimeout(timer)
      reject(error)
    })
  })
}
