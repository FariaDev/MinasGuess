import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ClueMedia } from '../content/asset-loader'
import { ClueScene } from './ClueScene'

const media: ClueMedia = {
  assetId: 'cidade-1',
  alt: 'Praça mineira',
  dominantColor: '#52635b',
  fallback: '/cidade-1.jpg',
  width: 960,
  height: 750,
  sources: [
    { type: 'image/avif', src: '/cidade-1-480.avif', width: 480 },
    { type: 'image/webp', src: '/cidade-1-480.webp', width: 480 },
  ],
}

afterEach(cleanup)

describe('ClueScene image recovery', () => {
  it('keeps the player progress intact and retries only the failed photograph', async () => {
    const onImageLoad = vi.fn()
    render(<ClueScene
      media={media}
      sizes="100vw"
      placement={null}
      onDiscoverFetimon={() => undefined}
      onImageLoad={onImageLoad}
    />)

    const firstImage = screen.getByAltText('Praça mineira')
    fireEvent.error(firstImage)
    expect(screen.getByRole('alert')).toHaveTextContent('A fotografia não chegou.')

    fireEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }))
    const retriedImage = screen.getByAltText('Praça mineira')
    expect(retriedImage).not.toBe(firstImage)
    fireEvent.load(retriedImage)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    await waitFor(() => expect(onImageLoad).toHaveBeenCalledWith('cidade-1'))
  })
})
