import { existsSync, readFileSync, readdirSync } from 'node:fs'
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
    const globalStyles = readFileSync(resolve(sourceRoot, 'styles', 'global.css'), 'utf8')
    const publishedFonts = readdirSync(resolve(process.cwd(), 'public', 'fonts'))
    expect(tokens).toContain('--font-body: "DM Sans"')
    expect(tokens).toContain('--font-display: "Teachers"')
    expect(tokens).toContain('--color-green-950')
    expect(tokens).toContain('--color-cream')
    expect(tokens).toContain('--color-gold-strong')
    expect(globalStyles).toContain('format("woff2")')
    expect(globalStyles).not.toContain('.ttf')
    expect(publishedFonts.filter((file) => file.endsWith('.woff2'))).toHaveLength(5)
    expect(publishedFonts.some((file) => file.endsWith('.ttf'))).toBe(false)
  })

  it('keeps game core free from UI and browser ownership', () => {
    const coreFiles = sourceFiles(resolve(sourceRoot, 'game-core'))
    expect(coreFiles.length).toBeGreaterThan(0)

    for (const file of coreFiles) {
      const core = readFileSync(file, 'utf8')
      expect(core, file).not.toMatch(/from\s+['"](?:react|\.\.\/(?:app|screens|persistence|audio))(?:\/|['"])/)
      expect(core, file).not.toMatch(/\b(?:window|document|localStorage|Audio)\b/)
    }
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

  it('keeps authored TypeScript and CSS modules below 1,000 lines', () => {
    const oversized = authoredFiles(sourceRoot).flatMap((file) => {
      const lineCount = readFileSync(file, 'utf8').split(/\r?\n/).length
      return lineCount > 1_000 ? [`${file}: ${lineCount} lines`] : []
    })
    expect(oversized).toEqual([])
  })
})

function sourceFiles(directory: string): readonly string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts') ? [path] : []
  })
}

function authoredFiles(directory: string): readonly string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === 'generated') return []
    const path = resolve(directory, entry.name)
    if (entry.isDirectory()) return authoredFiles(path)
    return entry.isFile() && /\.(?:ts|tsx|css)$/.test(entry.name) ? [path] : []
  })
}
