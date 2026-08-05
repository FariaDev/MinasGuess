/** Decorative pão-de-queijo mascot poses (from Downloads/mascote/sem fundo). */
export const MASCOT_POSES = {
  festa: {
    webp: '/brand/mascote/festa.webp',
    png: '/brand/mascote/festa.png',
    width: 480,
    height: 420,
  },
  bussola: {
    webp: '/brand/mascote/bussola.webp',
    png: '/brand/mascote/bussola.png',
    width: 480,
    height: 438,
  },
  cafe: {
    webp: '/brand/mascote/cafe.webp',
    png: '/brand/mascote/cafe.png',
    width: 450,
    height: 480,
  },
  foco: {
    webp: '/brand/mascote/foco.webp',
    png: '/brand/mascote/foco.png',
    width: 456,
    height: 480,
  },
  onda: {
    webp: '/brand/mascote/onda.webp',
    png: '/brand/mascote/onda.png',
    width: 474,
    height: 480,
  },
  triste: {
    webp: '/brand/mascote/triste.webp',
    png: '/brand/mascote/triste.png',
    width: 465,
    height: 480,
  },
  corrida: {
    webp: '/brand/mascote/corrida.webp',
    png: '/brand/mascote/corrida.png',
    width: 480,
    height: 443,
  },
  /** Peeking from the right edge — curiosity teller only. */
  canto: {
    webp: '/brand/mascote/canto.webp',
    png: '/brand/mascote/canto.png',
    width: 362,
    height: 480,
  },
} as const

export type MascotPose = keyof typeof MASCOT_POSES
