import type { GameResult, RoundOutcome } from '../game-core'
import { selectResultTitle } from './result-title'

export type ResultSharePayload = Readonly<{
  native: ShareData
  clipboardText: string
}>

export type ResultShareCapabilities = Readonly<{
  share?: (data: ShareData) => Promise<void>
  canShare?: (data: ShareData) => boolean
  copy?: (text: string) => Promise<void>
}>

export type ResultShareOutcome =
  | 'shared'
  | 'copied'
  | 'cancelled'
  | 'manual'

export function buildResultSharePayload(
  result: GameResult,
  homeUrl: string,
): ResultSharePayload {
  const modeLabel = result.mode === 'challenge' ? 'Desafio' : 'Clássico'
  const totalRounds = result.cityOrder.length
  const route = Array.from(
    { length: totalRounds },
    (_, index) => outcomeMarker(result.history[index] ?? null),
  ).join('')
  const performanceTitle = selectResultTitle(result).label
  const text = [
    `MinasGuess — ${modeLabel}`,
    `${result.hits}/${totalRounds} cidades · ${result.score} pontos`,
    `Título: ${performanceTitle}`,
    route,
    ...(result.status === 'timeout' ? ['Tempo esgotado'] : []),
    'Você reconhece Minas só de olhar?',
  ].join('\n')
  const url = publicHomeUrl(homeUrl)

  return {
    native: {
      title: `MinasGuess — ${modeLabel}`,
      text,
      url,
    },
    clipboardText: `${text}\n\n${url}`,
  }
}

export async function deliverResultShare(
  payload: ResultSharePayload,
  capabilities: ResultShareCapabilities,
  file?: File | null,
): Promise<ResultShareOutcome> {
  const fileShare = file ? withShareFile(payload.native, file) : null
  if (fileShare && canUseNativeShare(fileShare, capabilities)) {
    try {
      await capabilities.share(fileShare)
      return 'shared'
    } catch (error) {
      if (isAbortError(error)) return 'cancelled'
    }
  }

  if (canUseNativeShare(payload.native, capabilities)) {
    try {
      await capabilities.share(payload.native)
      return 'shared'
    } catch (error) {
      if (isAbortError(error)) return 'cancelled'
    }
  }

  if (capabilities.copy) {
    try {
      await capabilities.copy(payload.clipboardText)
      return 'copied'
    } catch {
      // The UI exposes payload.clipboardText for manual selection.
    }
  }

  return 'manual'
}

function outcomeMarker(outcome: RoundOutcome): string {
  if (outcome === true) return '🟩'
  if (outcome === false) return '🟥'
  return '⬜'
}

function withShareFile(native: ShareData, file: File): ShareData {
  // A separate `url` makes WhatsApp/macOS attach the site OG image next to
  // the card. Keep the Home link only in the caption.
  const url = typeof native.url === 'string' ? native.url : ''
  const text = [native.text, url]
    .filter((part): part is string => typeof part === 'string' && part.length > 0)
    .join('\n\n')
  return {
    title: native.title,
    text,
    files: [file],
  }
}

function publicHomeUrl(homeUrl: string): string {
  const url = new URL(homeUrl)
  url.search = ''
  url.hash = ''
  return url.toString()
}

function canUseNativeShare(
  data: ShareData,
  capabilities: ResultShareCapabilities,
): capabilities is ResultShareCapabilities & Required<Pick<ResultShareCapabilities, 'share'>> {
  if (!capabilities.share) return false
  if (!capabilities.canShare) return true

  try {
    return capabilities.canShare(data)
  } catch {
    return false
  }
}

function isAbortError(error: unknown): boolean {
  return typeof error === 'object'
    && error !== null
    && 'name' in error
    && error.name === 'AbortError'
}
