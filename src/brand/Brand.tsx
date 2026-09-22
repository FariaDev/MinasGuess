import styles from './Brand.module.css'
import { BRAND_NAVBAR_LOCKUP, brandAsset } from './assets'
import { useNetworkPolicy } from '../app/network-policy'

export function BrandWordmark({ className }: Readonly<{ className?: string }>) {
  return <span aria-hidden="true" className={`${styles.wordmark} ${className ?? ''}`} data-testid="brand-wordmark">
    <span>Minas</span><span className={styles.guess}>Guess</span>
  </span>
}

export function BrandMonogram({ className }: Readonly<{ className?: string }>) {
  return <img aria-hidden="true" alt="" className={`${styles.monogram} ${className ?? ''}`} data-testid="brand-monogram" src={brandAsset('/brand/minasguess-monogram.svg')} />
}

export function BrandNavbarMark() {
  const policy = useNetworkPolicy()
  const webpSources = policy.tier === 'constrained'
    ? `${BRAND_NAVBAR_LOCKUP.webpSmall} 256w`
    : `${BRAND_NAVBAR_LOCKUP.webpSmall} 256w, ${BRAND_NAVBAR_LOCKUP.webp} 512w`
  const pngSources = policy.tier === 'constrained'
    ? `${BRAND_NAVBAR_LOCKUP.pngSmall} 256w`
    : `${BRAND_NAVBAR_LOCKUP.pngSmall} 256w, ${BRAND_NAVBAR_LOCKUP.png} 512w`
  return <span aria-hidden="true" className={styles.navbarMark} data-testid="brand-navbar-mark">
    <picture className={styles.navbarLockupWrap}>
      <source srcSet={webpSources} sizes="(max-width: 48rem) 9rem, 11rem" type="image/webp" />
      <img
        alt=""
        className={styles.navbarLockup}
        data-testid="brand-wordmark"
        decoding="async"
        draggable={false}
        height={BRAND_NAVBAR_LOCKUP.height}
        src={BRAND_NAVBAR_LOCKUP.png}
        srcSet={pngSources}
        sizes="(max-width: 48rem) 9rem, 11rem"
        width={BRAND_NAVBAR_LOCKUP.width}
      />
    </picture>
  </span>
}

export function BrandButton({ className, label = 'Ir para Home do MinasGuess', onClick }: Readonly<{ className?: string; label?: string; onClick: () => void }>) {
  return <button aria-label={label} className={className} onClick={onClick} type="button">
    <BrandNavbarMark />
  </button>
}
