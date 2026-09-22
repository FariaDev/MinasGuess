import { brandAsset } from './assets'

/** Decorative pão-de-queijo mascot poses (from Downloads/mascote/sem fundo). */
export const MASCOT_POSES = {
  festa: {
    webp: brandAsset('/brand/mascote/festa.webp'),
    webpSmall: brandAsset('/brand/mascote/festa-256.webp'),
    png: brandAsset('/brand/mascote/festa.png'),
    pngSmall: brandAsset('/brand/mascote/festa-256.png'),
    width: 480,
    height: 420,
  },
  bussola: {
    webp: brandAsset('/brand/mascote/bussola.webp'),
    webpSmall: brandAsset('/brand/mascote/bussola-256.webp'),
    png: brandAsset('/brand/mascote/bussola.png'),
    pngSmall: brandAsset('/brand/mascote/bussola-256.png'),
    width: 480,
    height: 438,
  },
  cafe: {
    webp: brandAsset('/brand/mascote/cafe.webp'),
    webpSmall: brandAsset('/brand/mascote/cafe-256.webp'),
    png: brandAsset('/brand/mascote/cafe.png'),
    pngSmall: brandAsset('/brand/mascote/cafe-256.png'),
    width: 450,
    height: 480,
  },
  foco: {
    webp: brandAsset('/brand/mascote/foco.webp'),
    webpSmall: brandAsset('/brand/mascote/foco-256.webp'),
    png: brandAsset('/brand/mascote/foco.png'),
    pngSmall: brandAsset('/brand/mascote/foco-256.png'),
    width: 456,
    height: 480,
  },
  onda: {
    webp: brandAsset('/brand/mascote/onda.webp'),
    webpSmall: brandAsset('/brand/mascote/onda-256.webp'),
    png: brandAsset('/brand/mascote/onda.png'),
    pngSmall: brandAsset('/brand/mascote/onda-256.png'),
    width: 474,
    height: 480,
  },
  triste: {
    webp: brandAsset('/brand/mascote/triste.webp'),
    webpSmall: brandAsset('/brand/mascote/triste-256.webp'),
    png: brandAsset('/brand/mascote/triste.png'),
    pngSmall: brandAsset('/brand/mascote/triste-256.png'),
    width: 465,
    height: 480,
  },
  corrida: {
    webp: brandAsset('/brand/mascote/corrida.webp'),
    webpSmall: brandAsset('/brand/mascote/corrida-256.webp'),
    png: brandAsset('/brand/mascote/corrida.png'),
    pngSmall: brandAsset('/brand/mascote/corrida-256.png'),
    width: 480,
    height: 443,
  },
  /** Peeking from the right edge — curiosity teller only. */
  canto: {
    webp: brandAsset('/brand/mascote/canto.webp'),
    webpSmall: brandAsset('/brand/mascote/canto-256.webp'),
    png: brandAsset('/brand/mascote/canto.png'),
    pngSmall: brandAsset('/brand/mascote/canto-256.png'),
    width: 362,
    height: 480,
  },
} as const

export type MascotPose = keyof typeof MASCOT_POSES
