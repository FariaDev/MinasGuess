import styles from './Brand.module.css'

export function BrandWordmark({ className }: Readonly<{ className?: string }>) {
  return <span aria-hidden="true" className={`${styles.wordmark} ${className ?? ''}`} data-testid="brand-wordmark">
    <span>Minas</span><span className={styles.guess}>Guess</span>
  </span>
}

export function BrandMonogram({ className }: Readonly<{ className?: string }>) {
  return <img aria-hidden="true" alt="" className={`${styles.monogram} ${className ?? ''}`} data-testid="brand-monogram" src="/brand/minasguess-monogram.svg" />
}

const NAVBAR_LOCKUP = {
  png: '/brand/minasguess-navbar-512.png',
  webp: '/brand/minasguess-navbar-512.webp',
  width: 512,
  height: 154,
} as const

export function BrandNavbarMark() {
  return <span aria-hidden="true" className={styles.navbarMark} data-testid="brand-navbar-mark">
    <picture className={styles.navbarLockupWrap}>
      <source srcSet={NAVBAR_LOCKUP.webp} type="image/webp" />
      <img
        alt=""
        className={styles.navbarLockup}
        data-testid="brand-wordmark"
        decoding="async"
        draggable={false}
        height={NAVBAR_LOCKUP.height}
        src={NAVBAR_LOCKUP.png}
        width={NAVBAR_LOCKUP.width}
      />
    </picture>
  </span>
}
