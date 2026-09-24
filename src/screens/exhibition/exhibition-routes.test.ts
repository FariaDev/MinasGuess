import { describe, expect, it } from 'vitest'
import { exhibitionSurfaceFromLocation } from './exhibition-routes'

describe('exhibitionSurfaceFromLocation', () => {
  it('keeps the TV loop on its dedicated query', () => {
    expect(exhibitionSurfaceFromLocation('?screen=exhibition')).toBe('exhibition')
    expect(exhibitionSurfaceFromLocation('?screen=exhibition', '/colecao')).toBe('exhibition')
  })

  it('opens the unlocked album from query or path', () => {
    expect(exhibitionSurfaceFromLocation('?screen=collection-unlocked')).toBe('collection-unlocked')
    expect(exhibitionSurfaceFromLocation('', '/colecao')).toBe('collection-unlocked')
    expect(exhibitionSurfaceFromLocation('', '/colecao/')).toBe('collection-unlocked')
    expect(exhibitionSurfaceFromLocation('', '/collection-unlocked')).toBe('collection-unlocked')
  })

  it('leaves the real Collection and Home alone', () => {
    expect(exhibitionSurfaceFromLocation('?screen=collection')).toBeNull()
    expect(exhibitionSurfaceFromLocation('?screen=collection', '/colecao')).toBeNull()
    expect(exhibitionSurfaceFromLocation('', '/')).toBeNull()
    expect(exhibitionSurfaceFromLocation('?screen=modes')).toBeNull()
  })
})
