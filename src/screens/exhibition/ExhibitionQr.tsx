import { useEffect, useState } from 'react'
import QRCode from 'qrcode'
import styles from './ExhibitionQr.module.css'

/** Public game entry point for visitors scanning the exhibition display. */
export const EXHIBITION_GAME_URL = 'https://minasguess.com.br'

export function ExhibitionQr() {
  const [svg, setSvg] = useState('')

  useEffect(() => {
    let active = true
    QRCode.toString(EXHIBITION_GAME_URL, {
      type: 'svg',
      errorCorrectionLevel: 'H',
      margin: 3,
      width: 360,
      color: { dark: '#24382F', light: '#FFFFFF' },
    }).then(result => {
      if (active) setSvg(result)
    }).catch(() => {
      // The readable link below remains available if the SVG renderer fails.
    })
    return () => { active = false }
  }, [])

  return <aside className={styles.card} aria-label="Acesse o jogo pelo celular">
    <div className={styles.code}>
      {svg
        ? <div className={styles.svg} role="img" aria-label="QR code para abrir o MinasGuess no celular" dangerouslySetInnerHTML={{ __html: svg }} />
        : <span className={styles.loading} role="status">Preparando QR code…</span>}
    </div>
    <div className={styles.copy}>
      <strong>Jogue no seu celular</strong>
      <span>Aponte a câmera para o código</span>
      <a href={EXHIBITION_GAME_URL} target="_blank" rel="noreferrer">minasguess.com.br</a>
    </div>
  </aside>
}
