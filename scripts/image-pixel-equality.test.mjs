import assert from 'node:assert/strict'
import { test } from 'node:test'
import sharp from 'sharp'
import { imagesHaveEqualPixels } from './image-pixel-equality.mjs'

const pixels = Buffer.from([
  221, 167, 41, 255,
  36, 56, 47, 255,
  239, 230, 208, 255,
  255, 255, 255, 255,
])

async function encode(input, compressionLevel) {
  return sharp(input, { raw: { width: 2, height: 2, channels: 4 } })
    .png({ compressionLevel })
    .toBuffer()
}

test('accepts equal pixels even when PNG compression differs', async () => {
  const [compact, fast] = await Promise.all([encode(pixels, 9), encode(pixels, 1)])

  assert.equal(compact.equals(fast), false)
  assert.equal(await imagesHaveEqualPixels(compact, fast), true)
})

test('rejects a real pixel change', async () => {
  const changed = Buffer.from(pixels)
  changed[0] -= 1

  assert.equal(await imagesHaveEqualPixels(await encode(pixels, 9), await encode(changed, 9)), false)
})
