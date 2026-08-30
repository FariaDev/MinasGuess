import { describe, expect, it } from 'vitest'
import manifestJson from '../content/generated/content-manifest.json'
import type { ContentManifest } from '../content/schema'
import { buildRoundPlans } from './round-plan'
import { rulesForMode } from './rules'
import { decodeMatchPlan } from './match-plan'

const content = manifestJson as ContentManifest
const rules = rulesForMode('classic')
const cityOrder = content.cities.slice(0, rules.cityCount).map((city) => city.id)
const plan = {
  mode: 'classic' as const,
  rules,
  cityOrder,
  roundPlans: buildRoundPlans(content, cityOrder, rules, { next: () => 0.5 }, { matchesPlayed: 0, cities: {} }),
}

describe('decodeMatchPlan', () => {
  it('accepts a complete plan produced by game core', () => {
    expect(decodeMatchPlan(plan, content)).toEqual(plan)
  })

  it.each([
    ['invalid rules', { ...plan, rules: { ...rules, cityCount: 0 } }],
    ['missing city', { ...plan, cityOrder: [...cityOrder.slice(0, -1), 'cidade-inexistente'] }],
    ['duplicate city', { ...plan, cityOrder: cityOrder.map((city, index) => index === 1 ? cityOrder[0]! : city) }],
    ['missing round', { ...plan, roundPlans: plan.roundPlans.slice(1) }],
    ['invalid option', { ...plan, roundPlans: plan.roundPlans.map((round, index) => index === 0 ? { ...round, options: ['x', 'y', 'z', 'w'] } : round) }],
  ])('rejects %s', (_label, candidate) => {
    expect(decodeMatchPlan(candidate, content)).toBeNull()
  })

  it('requires a thematic plan to follow its persisted pool', () => {
    const cityPool = [...cityOrder, content.cities[rules.cityCount]!.id]
    expect(decodeMatchPlan({ ...plan, cityPool }, content)?.cityPool).toEqual(cityPool)
    expect(decodeMatchPlan({ ...plan, cityPool: [...cityPool].reverse() }, content)).toBeNull()
  })
})
