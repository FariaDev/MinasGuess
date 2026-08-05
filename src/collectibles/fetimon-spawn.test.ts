import { describe, expect, it } from 'vitest'
import { FETIMON_IDS } from './catalog'
import {
  FETIMON_SPAWN_CHANCE_PERCENT,
  resolveFetimonSpawn,
} from './fetimon-spawn'

describe('resolveFetimonSpawn', () => {
  it('returns null when disabled', () => {
    expect(resolveFetimonSpawn({
      enabled: false,
      cityId: 'varginha',
      roundIndex: 0,
      imageId: 'varginha-2',
    })).toBeNull()
  })

  it('is stable for the same city/round/image seed', () => {
    const input = {
      enabled: true,
      cityId: 'itajuba',
      roundIndex: 2,
      imageId: 'itajuba-1',
    } as const
    expect(resolveFetimonSpawn(input)).toEqual(resolveFetimonSpawn(input))
  })

  it('places mascot inside safe margins when it spawns', () => {
    let found = false
    for (let roundIndex = 0; roundIndex < 40; roundIndex += 1) {
      const placement = resolveFetimonSpawn({
        enabled: true,
        cityId: 'pouso-alegre',
        roundIndex,
        imageId: 'pouso-alegre-1',
      })
      if (!placement) continue
      found = true
      expect(FETIMON_IDS).toContain(placement.fetimonId)
      expect(placement.leftPercent).toBeGreaterThanOrEqual(8)
      expect(placement.leftPercent).toBeLessThanOrEqual(82)
      expect(placement.topPercent).toBeGreaterThanOrEqual(12)
      expect(placement.topPercent).toBeLessThanOrEqual(72)
      expect(placement.widthPercent).toBeGreaterThan(0)
      expect(placement.artScalePercent).toBeGreaterThan(0)
      break
    }
    expect(found).toBe(true)
  })

  it('spawns on roughly the configured fraction of seeds', () => {
    let hits = 0
    const total = 200
    for (let index = 0; index < total; index += 1) {
      const placement = resolveFetimonSpawn({
        enabled: true,
        cityId: `city-${index % 30}`,
        roundIndex: index % 6,
        imageId: `city-${index % 30}-${(index % 2) + 1}`,
      })
      if (placement) hits += 1
    }
    const rate = hits / total
    expect(rate).toBeGreaterThan(FETIMON_SPAWN_CHANCE_PERCENT / 100 - 0.12)
    expect(rate).toBeLessThan(FETIMON_SPAWN_CHANCE_PERCENT / 100 + 0.12)
  })
})
