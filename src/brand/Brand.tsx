import styles from './Brand.module.css'

export function BrandWordmark({ className }: Readonly<{ className?: string }>) {
  return <span aria-hidden="true" className={`${styles.wordmark} ${className ?? ''}`} data-testid="brand-wordmark">
    <span>Minas</span><span className={styles.guess}>Guess</span>
  </span>
}

export function BrandMonogram({ className }: Readonly<{ className?: string }>) {
  return <img aria-hidden="true" alt="" className={`${styles.monogram} ${className ?? ''}`} src="/brand/minasguess-monogram.svg" />
}

export function BrandNavbarMark() {
  return <span aria-hidden="true" className={styles.navbarMark} data-testid="brand-navbar-mark">
    <BrandWordmark />
  </span>
}
