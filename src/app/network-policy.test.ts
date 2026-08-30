import { describe, expect, it } from 'vitest'
import { probeAvif, resolveNetworkPolicy } from './network-policy'

describe('resolveNetworkPolicy', () => {
  it('uses the normal progressive policy when the API is absent', () => {
    expect(resolveNetworkPolicy()).toMatchObject({
      tier: 'normal',
      imageWidthCap: null,
      allowIntentPreload: true,
    })
  })

  it.each(['slow-2g', '2g', '3g'])('constrains image work on %s', (effectiveType) => {
    expect(resolveNetworkPolicy({ effectiveType })).toMatchObject({
      tier: 'constrained',
      imageWidthCap: 480,
      allowIntentPreload: false,
    })
  })

  it('honours data saver even when the reported network is fast', () => {
    expect(resolveNetworkPolicy({ saveData: true, effectiveType: '4g' }).tier).toBe('constrained')
  })

  it('keeps unknown and fast connection labels on the normal fallback', () => {
    expect(resolveNetworkPolicy({ effectiveType: '4g' }).tier).toBe('normal')
    expect(resolveNetworkPolicy({ effectiveType: 'wifi' }).tier).toBe('normal')
  })
})

describe('probeAvif', () => {
  it.each([
    ['loads', true],
    ['fails', false],
  ] as const)('reports format support when the probe %s', async (_label, supported) => {
    const image = { width: supported ? 1 : 0, height: supported ? 1 : 0, src: '', onload: null, onerror: null } as unknown as HTMLImageElement
    const result = probeAvif(() => image)
    if (supported) image.onload?.(new Event('load'))
    else image.onerror?.(new Event('error'))
    await expect(result).resolves.toBe(supported)
  })
})
