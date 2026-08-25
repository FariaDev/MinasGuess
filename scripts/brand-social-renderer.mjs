import sharp from 'sharp'

export async function renderBrandSocial(legacyTemplate, lockup) {
  const headerBackground = await sharp({
    create: {
      width: 500,
      height: 128,
      channels: 4,
      background: '#efe6d0',
    },
  }).png().toBuffer()

  const currentLockup = await sharp(lockup)
    .resize({ width: 370, height: 112, fit: 'inside', withoutEnlargement: true })
    .png()
    .toBuffer()

  return sharp(legacyTemplate)
    .composite([
      { input: headerBackground, left: 48, top: 35 },
      { input: currentLockup, left: 60, top: 44 },
    ])
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer()
}
