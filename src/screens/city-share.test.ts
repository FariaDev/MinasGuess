import { describe, expect, it, vi } from 'vitest'
import { buildCitySharePayload, deliverCityShare } from './city-share'

describe('city share payload', () => {
  it('names this discovered city and keeps the Home link clean', () => {
    const payload = buildCitySharePayload(
      {
        name: 'Varginha',
        curiosity: 'Varginha vai além do ET e guarda uma estação e um parque das águas.',
      },
      'https://minasguess.example/jogar/?screen=collection#caderno',
    )

    const expectedText = [
      'MinasGuess — Carimbo conquistado',
      'Varginha',
      'Varginha vai além do ET e guarda uma estação e um parque das águas.',
      'Você reconhece Minas só de olhar?',
    ].join('\n')

    expect(payload.native).toEqual({
      title: 'MinasGuess — Varginha',
      text: expectedText,
      url: 'https://minasguess.example/jogar/',
    })
    expect(payload.clipboardText).toBe(`${expectedText}\n\nhttps://minasguess.example/jogar/`)
  })

  it('does not leak another city name or technical URL state', () => {
    const payload = buildCitySharePayload(
      { name: 'Varginha', curiosity: 'Varginha vai além do ET.' },
      'https://minasguess.example/?preview=collection#stamp',
    )
    const serialized = JSON.stringify(payload)

    expect(serialized).toContain('Varginha')
    expect(serialized.toLocaleLowerCase()).not.toContain('itajubá')
    expect(serialized).not.toContain('preview=collection')
    expect(serialized).not.toContain('#stamp')
  })
})

describe('city share delivery', () => {
  it('shares a card file without a separate url field', async () => {
    const payload = buildCitySharePayload(
      { name: 'Varginha', curiosity: 'Varginha vai além do ET.' },
      'https://minasguess.example/',
    )
    const file = new File([new Uint8Array([137, 80, 78, 71])], 'minasguess-carimbo.png', { type: 'image/png' })
    const share = vi.fn(async () => undefined)
    const canShare = vi.fn((data: ShareData) => Array.isArray(data.files) && data.files.length === 1)

    await expect(deliverCityShare(payload, { share, canShare }, file)).resolves.toBe('shared')
    expect(share).toHaveBeenCalledWith({
      title: payload.native.title,
      text: `${payload.native.text}\n\n${payload.native.url}`,
      files: [file],
    })
  })
})
