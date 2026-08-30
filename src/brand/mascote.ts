/** Decorative pão-de-queijo mascot poses (from Downloads/mascote/sem fundo). */
export const MASCOT_POSES = {
  festa: {
    webp: '/brand/mascote/festa.webp',
    webpSmall: '/brand/mascote/festa-256.webp',
    png: '/brand/mascote/festa.png',
    pngSmall: '/brand/mascote/festa-256.png',
    width: 480,
    height: 420,
  },
  bussola: {
    webp: '/brand/mascote/bussola.webp',
    webpSmall: '/brand/mascote/bussola-256.webp',
    png: '/brand/mascote/bussola.png',
    pngSmall: '/brand/mascote/bussola-256.png',
    width: 480,
    height: 438,
  },
  cafe: {
    webp: '/brand/mascote/cafe.webp',
    webpSmall: '/brand/mascote/cafe-256.webp',
    png: '/brand/mascote/cafe.png',
    pngSmall: '/brand/mascote/cafe-256.png',
    width: 450,
    height: 480,
  },
  foco: {
    webp: '/brand/mascote/foco.webp',
    webpSmall: '/brand/mascote/foco-256.webp',
    png: '/brand/mascote/foco.png',
    pngSmall: '/brand/mascote/foco-256.png',
    width: 456,
    height: 480,
  },
  onda: {
    webp: '/brand/mascote/onda.webp',
    webpSmall: '/brand/mascote/onda-256.webp',
    png: '/brand/mascote/onda.png',
    pngSmall: '/brand/mascote/onda-256.png',
    width: 474,
    height: 480,
  },
  triste: {
    webp: '/brand/mascote/triste.webp',
    webpSmall: '/brand/mascote/triste-256.webp',
    png: '/brand/mascote/triste.png',
    pngSmall: '/brand/mascote/triste-256.png',
    width: 465,
    height: 480,
  },
  corrida: {
    webp: '/brand/mascote/corrida.webp',
    webpSmall: '/brand/mascote/corrida-256.webp',
    png: '/brand/mascote/corrida.png',
    pngSmall: '/brand/mascote/corrida-256.png',
    width: 480,
    height: 443,
  },
  /** Peeking from the right edge — curiosity teller only. */
  canto: {
    webp: '/brand/mascote/canto.webp',
    webpSmall: '/brand/mascote/canto-256.webp',
    png: '/brand/mascote/canto.png',
    pngSmall: '/brand/mascote/canto-256.png',
    width: 362,
    height: 480,
  },
} as const

export type MascotPose = keyof typeof MASCOT_POSES
