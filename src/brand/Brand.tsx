import styles from './Brand.module.css'

export function BrandWordmark({ className }: Readonly<{ className?: string }>) {
  return <span aria-hidden="true" className={`${styles.wordmark} ${className ?? ''}`} data-testid="brand-wordmark">
    <span>Minas</span><span className={styles.guess}>Guess</span>
  </span>
}

export function BrandMonogram({ className }: Readonly<{ className?: string }>) {
  return <img aria-hidden="true" alt="" className={`${styles.monogram} ${className ?? ''}`} src="/brand/minasguess-monogram.svg" />
}

const NAVBAR_LOCKUP = {
  png: '/brand/minasguess-navbar.png',
  webp: '/brand/minasguess-navbar.webp',
  width: 1599,
  height: 482,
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
