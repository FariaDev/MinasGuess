import { runInNewContext } from 'node:vm'
import { describe, expect, it } from 'vitest'
import { createHomeImagePreloadScript, inlineStylesheetLinks } from '../../build/home-html-optimizations'

const srcSet = '/content/images/pocos-de-caldas-1/480.avif 480w, /content/images/pocos-de-caldas-1/720.avif 720w'

describe('Home initial HTML optimizations', () => {
  it('preloads the generated first clue at high priority on normal Home connections', () => {
    const script = createHomeImagePreloadScript(srcSet)
    const appended: Array<Record<string, unknown>> = []
    const context = {
      URLSearchParams,
      location: { search: '?screen=home' },
      navigator: { connection: { effectiveType: '4g', saveData: false } },
      document: {
        createElement: () => ({ setAttribute(name: string, value: string) { (this as Record<string, unknown>)[name] = value } }),
        head: { appendChild: (link: Record<string, unknown>) => appended.push(link) },
      },
    }

    runInNewContext(script, context)

    expect(appended).toHaveLength(1)
    expect(appended[0]).toMatchObject({
      rel: 'preload',
      as: 'image',
      type: 'image/avif',
      fetchpriority: 'high',
      imagesrcset: srcSet,
      imagesizes: '(max-width: 48rem) 90vw, 54vw',
    })
  })

  it('does not preload on constrained connections or non-Home screens', () => {
    const script = createHomeImagePreloadScript(srcSet)
    for (const [search, connection] of [
      ['?screen=home', { effectiveType: '3g', saveData: false }],
      ['?screen=quiz', { effectiveType: '4g', saveData: false }],
      ['', { effectiveType: '4g', saveData: true }],
    ] as const) {
      const appended: unknown[] = []
      runInNewContext(script, {
        URLSearchParams,
        location: { search },
        navigator: { connection },
        document: { createElement: () => ({}), head: { appendChild: (link: unknown) => appended.push(link) } },
      })
      expect(appended).toHaveLength(0)
    }
  })

  it('inlines the initial stylesheet asset and leaves unrelated links alone', () => {
    const html = '<link rel="stylesheet" href="/assets/app.css"><link rel="icon" href="/brand/icon.svg">'
    const result = inlineStylesheetLinks(html, {
      'assets/app.css': { type: 'asset', source: '.app { color: green }' },
    })

    expect(result).toBe('<style>.app { color: green }</style><link rel="icon" href="/brand/icon.svg">')
  })

  it('fails clearly if the built stylesheet is missing from the bundle', () => {
    expect(() => inlineStylesheetLinks('<link rel="stylesheet" href="/assets/missing.css">', {}))
      .toThrow('Cannot inline initial stylesheet: missing CSS asset for /assets/missing.css')
  })
})
