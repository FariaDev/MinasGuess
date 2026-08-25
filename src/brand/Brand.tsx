import styles from './Brand.module.css'
import { BRAND_NAVBAR_LOCKUP } from './assets'

export function BrandWordmark({ className }: Readonly<{ className?: string }>) {
  return <span aria-hidden="true" className={`${styles.wordmark} ${className ?? ''}`} data-testid="brand-wordmark">
    <span>Minas</span><span className={styles.guess}>Guess</span>
  </span>
}

export function BrandMonogram({ className }: Readonly<{ className?: string }>) {
  return <img aria-hidden="true" alt="" className={`${styles.monogram} ${className ?? ''}`} data-testid="brand-monogram" src="/brand/minasguess-monogram.svg" />
}

export function BrandNavbarMark() {
  return <span aria-hidden="true" className={styles.navbarMark} data-testid="brand-navbar-mark">
    <picture className={styles.navbarLockupWrap}>
      <source srcSet={BRAND_NAVBAR_LOCKUP.webp} type="image/webp" />
      <img
        alt=""
        className={styles.navbarLockup}
        data-testid="brand-wordmark"
        decoding="async"
        draggable={false}
        height={BRAND_NAVBAR_LOCKUP.height}
        src={BRAND_NAVBAR_LOCKUP.png}
        width={BRAND_NAVBAR_LOCKUP.width}
      />
    </picture>
  </span>
}
