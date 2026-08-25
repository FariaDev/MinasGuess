import sharp from 'sharp'

export async function imagesHaveEqualPixels(left, right) {
  const [leftImage, rightImage] = await Promise.all([
    sharp(left).raw().toBuffer({ resolveWithObject: true }),
    sharp(right).raw().toBuffer({ resolveWithObject: true }),
  ])

  return leftImage.info.width === rightImage.info.width
    && leftImage.info.height === rightImage.info.height
    && leftImage.info.channels === rightImage.info.channels
    && leftImage.data.equals(rightImage.data)
}
