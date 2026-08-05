/** Deterministic 0–99 bucket for stable “random” UI rolls (rare lines, Fetimons). */
export function stableBucket(seed: string): number {
  let hash = 0
  for (let index = 0; index < seed.length; index += 1) {
    hash = Math.imul(hash, 31) + seed.charCodeAt(index) | 0
  }
  return Math.abs(hash) % 100
}
