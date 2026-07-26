import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const sourceRoot = resolve(process.cwd(), 'src')

describe('web architecture foundation', () => {
  it('keeps the planned architectural seams present', () => {
    for (const directory of ['app', 'game-core', 'content', 'persistence', 'audio', 'design-system', 'screens', 'styles', 'test']) {
      expect(existsSync(resolve(sourceRoot, directory))).toBe(true)
    }
  })

  it('declares MinasGuess font and visual tokens', () => {
    const tokens = readFileSync(resolve(sourceRoot, 'design-system', 'tokens.css'), 'utf8')
    expect(tokens).toContain('--font-body: "DM Sans"')
    expect(tokens).toContain('--font-display: "Teachers"')
    expect(tokens).toContain('--color-green-950')
    expect(tokens).toContain('--color-cream')
    expect(tokens).toContain('--color-gold-strong')
  })

  it('keeps game core free from UI and browser ownership', () => {
    const core = readFileSync(resolve(sourceRoot, 'game-core', 'index.ts'), 'utf8')
    expect(core).not.toMatch(/react|window|document|localStorage|audio/i)
  })

  it('keeps the web repository independent from the frozen Construct archive', () => {
    const repositoryRoot = process.cwd()
    for (const script of ['content-pipeline.ts', 'content-check.mjs', 'audio-sync.mjs']) {
      const contents = readFileSync(resolve(repositoryRoot, 'scripts', script), 'utf8')
      expect(contents).not.toMatch(/\.\.[/\\].*construct|resolve\([^)]*['"]construct['"]/i)
    }
    expect(existsSync(resolve(repositoryRoot, 'source', 'files', 'classic_rounds.json'))).toBe(true)
    expect(existsSync(resolve(repositoryRoot, 'source', 'assets', 'city_images', 'sources.json'))).toBe(true)
  })

  it('checks release metadata in the Cloudflare client output', () => {
    const releaseBuild = readFileSync(resolve(process.cwd(), 'scripts', 'release-build.mjs'), 'utf8')
    expect(releaseBuild).toContain("resolve(root, 'dist', 'client', 'index.html')")
  })
})
