import sharp from 'sharp'

const LEGACY_BACKGROUND = [239, 230, 208]
const SITE_BACKGROUND = { r: 243, g: 242, b: 231 }

async function alignTemplateBackground(legacyTemplate) {
  const { data, info } = await sharp(legacyTemplate)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  for (let offset = 0; offset < data.length; offset += info.channels) {
    if (
      data[offset] === LEGACY_BACKGROUND[0]
      && data[offset + 1] === LEGACY_BACKGROUND[1]
      && data[offset + 2] === LEGACY_BACKGROUND[2]
    ) {
      data[offset] = SITE_BACKGROUND.r
      data[offset + 1] = SITE_BACKGROUND.g
      data[offset + 2] = SITE_BACKGROUND.b
    }
  }

  return sharp(data, { raw: info }).png().toBuffer()
}

export async function renderBrandSocial(legacyTemplate, lockup) {
  const headerBackground = await sharp({
    create: {
      width: 500,
      height: 128,
      channels: 4,
      background: SITE_BACKGROUND,
    },
  }).png().toBuffer()

  const currentLockup = await sharp(lockup)
    .resize({ width: 370, height: 112, fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer()

  return sharp(await alignTemplateBackground(legacyTemplate))
    .composite([
      { input: headerBackground, left: 48, top: 35 },
      { input: currentLockup, left: 60, top: 44 },
    ])
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer()
}
