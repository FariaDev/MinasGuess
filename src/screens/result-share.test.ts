import { describe, expect, it, vi } from 'vitest'
import type { GameResult, GameMode } from '../game-core'
import { rulesForMode } from '../game-core/rules'
import {
  buildResultSharePayload,
  deliverResultShare,
  type ResultSharePayload,
} from './result-share'

describe('result share payload', () => {
  it.each([
    ['classic', 'Clássico'],
    ['challenge', 'Desafio'],
  ] as const)('builds the spoiler-free %s text', (mode, label) => {
    const result = fixtureResult({
      mode,
      score: 475,
      hits: 5,
      history: [true, true, false, true, true, null],
    })

    const payload = buildResultSharePayload(
      result,
      'https://minasguess.example/jogar/?preview=result#review',
    )
    const expectedText = [
      `MinasGuess — ${label}`,
      '5/6 cidades · 475 pontos',
      'Título: Lenda do Sul de Minas',
      '🟩🟩🟥🟩🟩⬜',
      'Você reconhece Minas só de olhar?',
    ].join('\n')

    expect(payload.native).toEqual({
      title: `MinasGuess — ${label}`,
      text: expectedText,
      url: 'https://minasguess.example/jogar/',
    })
    expect(payload.clipboardText).toBe(`${expectedText}\n\nhttps://minasguess.example/jogar/`)
  })

  it('pads unplayed rounds and adds the timeout line before the final invitation', () => {
    const payload = buildResultSharePayload(
      fixtureResult({
        status: 'timeout',
        score: 100,
        hits: 1,
        history: [true, false],
      }),
      'https://minasguess.example/',
    )

    expect(payload.native.text).toBe([
      'MinasGuess — Clássico',
      '1/6 cidades · 100 pontos',
      'Título: Tempo esgotado no caminho',
      '🟩🟥⬜⬜⬜⬜',
      'Tempo esgotado',
      'Você reconhece Minas só de olhar?',
    ].join('\n'))
  })

  it('does not expose city names, answers, rankings, dates, or technical URL state', () => {
    const result = fixtureResult({
      cityOrder: ['ouro-preto', 'tiradentes', 'diamantina', 'mariana', 'congonhas', 'sabará'],
      history: [true, false, null, true, false, true],
    })
    const serialized = JSON.stringify(buildResultSharePayload(
      result,
      'https://minasguess.example/base/?attempt=secret#result',
    ))

    for (const spoiler of [...result.cityOrder, 'ranking', 'attempt=secret', '#result']) {
      expect(serialized.toLocaleLowerCase()).not.toContain(spoiler.toLocaleLowerCase())
    }
  })
})

describe('result share delivery', () => {
  it('uses compatible native sharing first', async () => {
    const payload = fixturePayload()
    const share = vi.fn(async () => undefined)
    const canShare = vi.fn(() => true)
    const copy = vi.fn(async () => undefined)

    await expect(deliverResultShare(payload, { share, canShare, copy })).resolves.toBe('shared')
    expect(canShare).toHaveBeenCalledWith(payload.native)
    expect(share).toHaveBeenCalledWith(payload.native)
    expect(copy).not.toHaveBeenCalled()
  })

  it('treats AbortError as a voluntary cancellation without fallback', async () => {
    const copy = vi.fn(async () => undefined)
    const abortError = Object.assign(new Error('cancelled'), { name: 'AbortError' })

    await expect(deliverResultShare(fixturePayload(), {
      share: vi.fn(async () => { throw abortError }),
      copy,
    })).resolves.toBe('cancelled')
    expect(copy).not.toHaveBeenCalled()
  })

  it('falls back from a native failure to the clipboard', async () => {
    const payload = fixturePayload()
    const copy = vi.fn(async () => undefined)

    await expect(deliverResultShare(payload, {
      share: vi.fn(async () => { throw new Error('share failed') }),
      copy,
    })).resolves.toBe('copied')
    expect(copy).toHaveBeenCalledWith(payload.clipboardText)
  })

  it.each([
    ['missing Web Share', {}],
    ['incompatible payload', { share: vi.fn(async () => undefined), canShare: vi.fn(() => false) }],
    ['failed compatibility check', { share: vi.fn(async () => undefined), canShare: vi.fn(() => { throw new Error('blocked') }) }],
  ] as const)('copies when native sharing is %s', async (_scenario, nativeCapabilities) => {
    const payload = fixturePayload()
    const copy = vi.fn(async () => undefined)

    await expect(deliverResultShare(payload, { ...nativeCapabilities, copy })).resolves.toBe('copied')
    expect(copy).toHaveBeenCalledWith(payload.clipboardText)
    if ('share' in nativeCapabilities) expect(nativeCapabilities.share).not.toHaveBeenCalled()
  })

  it('returns manual when clipboard delivery is unavailable or fails', async () => {
    const payload = fixturePayload()

    await expect(deliverResultShare(payload, {})).resolves.toBe('manual')
    await expect(deliverResultShare(payload, {
      copy: vi.fn(async () => { throw new Error('clipboard blocked') }),
    })).resolves.toBe('manual')
  })

  it('prefers a spoiler-free image file when the browser can share files', async () => {
    const payload = fixturePayload()
    const file = new File([new Uint8Array([137, 80, 78, 71])], 'minasguess-resultado.png', { type: 'image/png' })
    const share = vi.fn(async () => undefined)
    const canShare = vi.fn((data: ShareData) => Array.isArray(data.files) && data.files.length === 1)

    await expect(deliverResultShare(payload, { share, canShare }, file)).resolves.toBe('shared')
    expect(share).toHaveBeenCalledOnce()
    expect(share).toHaveBeenCalledWith({
      title: payload.native.title,
      text: `${payload.native.text}\n\n${payload.native.url}`,
      files: [file],
    })
  })
})

function fixtureResult(overrides: Partial<GameResult> = {}): GameResult {
  const cityOrder = ['city-1', 'city-2', 'city-3', 'city-4', 'city-5', 'city-6']
  const mode = (overrides.mode ?? 'classic') as GameMode
  return {
    mode,
    rules: overrides.rules ?? rulesForMode(mode),
    status: 'completed',
    cityOrder,
    score: 300,
    hits: 3,
    elapsedMs: 20_000,
    remainingMs: null,
    speedBonus: 0,
    history: [true, true, true, false, false, false],
    ...overrides,
  }
}

function fixturePayload(): ResultSharePayload {
  return buildResultSharePayload(fixtureResult(), 'https://minasguess.example/')
}
